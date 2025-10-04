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

@Controller('webhook')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    @InjectQueue('pr-review') private readonly reviewQueue: Queue,
    private readonly githubAuthService: GithubAuthService,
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
