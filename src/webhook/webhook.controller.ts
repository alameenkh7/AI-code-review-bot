import {
  Controller,
  Post,
  Body,
  Headers,
  Logger,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { GithubAuthService } from '../github/github-auth.service';
import { GithubService } from '../github/github.service';
import {
  RepositoryService,
  PullRequestService,
} from '../services';
import { PullRequestStatus } from '../entities';
import { ReviewJobData } from '../queue/review.processor';

interface PullRequestWebhookPayload {
  action: string;
  pull_request: {
    number: number;
    title: string;
    state: string;
    user: {
      login: string;
    };
    base: {
      repo: {
        id: number;
        name: string;
        full_name: string;
      };
    };
  };
  installation: {
    id: number;
  };
  repository: {
    id: number;
    name: string;
    full_name: string;
  };
}

interface InstallationWebhookPayload {
  action: string;
  installation: {
    id: number;
  };
  repositories?: Array<{
    id: number;
    name: string;
    full_name: string;
  }>;
}

@Controller('webhook')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    @InjectQueue('pr-review') private readonly reviewQueue: Queue,
    private readonly githubAuthService: GithubAuthService,
    private readonly githubService: GithubService,
    private readonly repositoryService: RepositoryService,
    private readonly pullRequestService: PullRequestService,
  ) {}

  @Post('github')
  @HttpCode(HttpStatus.OK)
  async handleGithubWebhook(
    @Headers('x-hub-signature-256') signature: string,
    @Headers('x-github-event') event: string,
    @Body() payload: any,
  ): Promise<{ message: string }> {
    this.logger.log(`Received GitHub webhook: ${event}`);

    // Verify webhook signature
    const rawPayload = JSON.stringify(payload);
    if (!signature || !this.githubAuthService.verifyWebhookSignature(rawPayload, signature)) {
      this.logger.warn('Invalid webhook signature');
      throw new BadRequestException('Invalid signature');
    }

    // Handle installation events
    if (event === 'installation' && payload.action === 'created') {
      try {
        await this.handleInstallation(payload as InstallationWebhookPayload);
        return { message: 'Installation successful' };
      } catch (error) {
        this.logger.error(`Failed to handle installation: ${error.message}`, error.stack);
        // Don't throw - installation can continue even if welcome message fails
        return { message: 'Installation processed' };
      }
    }

    // Only handle pull_request events
    if (event !== 'pull_request') {
      this.logger.log(`Ignoring event: ${event}`);
      return { message: 'Event ignored' };
    }

    const prPayload = payload as PullRequestWebhookPayload;
    const { action } = prPayload;

    // Only process opened and synchronize (new commits) actions
    if (!['opened', 'synchronize'].includes(action)) {
      this.logger.log(`Ignoring PR action: ${action}`);
      return { message: 'Action ignored' };
    }

    try {
      await this.processPullRequestEvent(prPayload);
      return { message: 'Webhook processed successfully' };
    } catch (error) {
      this.logger.error(`Failed to process webhook: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async processPullRequestEvent(
    payload: PullRequestWebhookPayload,
  ): Promise<void> {
    const { pull_request, installation, repository } = payload;

    // Create or update repository record
    const repo = await this.repositoryService.createOrUpdate({
      name: repository.full_name,
      githubRepoId: repository.id.toString(),
      installationId: installation.id.toString(),
    });

    // Create or update pull request record
    const pr = await this.pullRequestService.createOrUpdate({
      repositoryId: repo.id,
      number: pull_request.number,
      title: pull_request.title,
      author: pull_request.user.login,
      status: this.mapPrStatus(pull_request.state),
    });

    this.logger.log(
      `Processing PR #${pull_request.number} in ${repository.full_name}`,
    );

    // Extract owner and repo name from full_name (owner/repo)
    const [owner, repoName] = repository.full_name.split('/');

    // Add review job to queue
    const jobData: ReviewJobData = {
      pullRequestId: pr.id,
      installationId: installation.id.toString(),
      owner,
      repo: repoName,
      prNumber: pull_request.number,
    };

    await this.reviewQueue.add('analyze-pr', jobData, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
    });

    this.logger.log(
      `Queued review job for PR #${pull_request.number}`,
    );
  }

  private async handleInstallation(
    payload: InstallationWebhookPayload,
  ): Promise<void> {
    const { installation, repositories } = payload;

    this.logger.log(`App installed on ${repositories?.length || 0} repositories`);

    // Post welcome issue to the first repository
    if (repositories && repositories.length > 0) {
      const repo = repositories[0];
      const [owner, repoName] = repo.full_name.split('/');

      await this.githubService.createIssue(
        installation.id.toString(),
        owner,
        repoName,
        {
          title: '🤖 AI Code Review Bot - Successfully Installed!',
          body: `## Welcome to AI Code Review Bot by Rearway Technologies! 🎉

Thank you for installing our AI-powered code review assistant.

### ✅ What happens next?

1. **Open a pull request** (or push to an existing one)
2. **Our bot will automatically review** your code within minutes
3. **You'll receive line-by-line review comments** directly on your code with:
   - 🔴 **Critical** - Security issues, bugs
   - ⚠️ **Warning** - Performance issues, best practices
   - ℹ️ **Info** - Code quality improvements

### 🎯 What We Review

- **Security vulnerabilities** - Potential security issues and best practices
- **Performance optimizations** - Suggestions for better performance
- **Code quality** - Best practices and maintainability improvements
- **Type safety** - TypeScript and type-related issues
- **Bug detection** - Potential runtime errors and edge cases

### 🌐 Supported Languages

JavaScript, TypeScript, Python, Java, Go, and more!

### 📚 Need Help?

- **Documentation**: [https://www.rearway.com/reviewmateai-docs](https://www.rearway.com/reviewmateai-docs)
- **Support**: alameen@rearway.com
- **Issues**: Report bugs or request features on our GitHub

### 🚀 Ready to Start?

Simply create or update a pull request and watch the magic happen!

---
*Powered by Claude AI • Built with ❤️ by [Rearway Technologies](https://www.rearway.com)*`,
        },
      );

      this.logger.log(`Posted welcome issue to ${repo.full_name}`);
    }
  }

  private mapPrStatus(state: string): PullRequestStatus {
    switch (state) {
      case 'open':
        return PullRequestStatus.OPEN;
      case 'closed':
        return PullRequestStatus.CLOSED;
      default:
        return PullRequestStatus.OPEN;
    }
  }
}
