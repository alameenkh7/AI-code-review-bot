import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { GithubAuthService } from './github-auth.service';

export interface PullRequestFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
}

export interface ReviewCommentInput {
  path: string;
  line: number;
  body: string;
}

@Injectable()
export class GithubService {
  private readonly logger = new Logger(GithubService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly authService: GithubAuthService,
  ) {}

  /**
   * Fetch files changed in a pull request
   */
  async getPullRequestFiles(
    installationId: string,
    owner: string,
    repo: string,
    prNumber: number,
  ): Promise<PullRequestFile[]> {
    try {
      const token = await this.authService.getInstallationToken(installationId);

      const response = await firstValueFrom(
        this.httpService.get(
          `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/files`,
          {
            headers: {
              Authorization: `token ${token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          },
        ),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to fetch PR files: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Post review comments on a pull request
   */
  async createReviewComment(
    installationId: string,
    owner: string,
    repo: string,
    prNumber: number,
    comments: ReviewCommentInput[],
  ): Promise<void> {
    try {
      const token = await this.authService.getInstallationToken(installationId);

      // Get the latest commit SHA from the PR
      const prResponse = await firstValueFrom(
        this.httpService.get(
          `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
          {
            headers: {
              Authorization: `token ${token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          },
        ),
      );

      const commitId = prResponse.data.head.sha;

      // Create review with comments
      await firstValueFrom(
        this.httpService.post(
          `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/reviews`,
          {
            commit_id: commitId,
            event: 'COMMENT',
            comments: comments.map((c) => ({
              path: c.path,
              line: c.line,
              body: c.body,
            })),
          },
          {
            headers: {
              Authorization: `token ${token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          },
        ),
      );

      this.logger.log(
        `Posted ${comments.length} review comments on PR #${prNumber}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to create review comment: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Create an issue in a repository
   */
  async createIssue(
    installationId: string,
    owner: string,
    repo: string,
    issue: { title: string; body: string },
  ): Promise<void> {
    try {
      const token = await this.authService.getInstallationToken(installationId);

      await firstValueFrom(
        this.httpService.post(
          `https://api.github.com/repos/${owner}/${repo}/issues`,
          {
            title: issue.title,
            body: issue.body,
          },
          {
            headers: {
              Authorization: `token ${token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          },
        ),
      );

      this.logger.log(`Created welcome issue in ${owner}/${repo}`);
    } catch (error) {
      this.logger.error(
        `Failed to create issue: ${error.message}`,
        error.stack,
      );
      // Don't throw - welcome message is not critical
    }
  }
}
