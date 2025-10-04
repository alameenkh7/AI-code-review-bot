import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReviewComment, CommentSeverity } from '../entities';

@Injectable()
export class ReviewCommentService {
  private readonly logger = new Logger(ReviewCommentService.name);

  constructor(
    @InjectRepository(ReviewComment)
    private readonly commentRepository: Repository<ReviewComment>,
  ) {}

  async create(data: {
    pullRequestId: string;
    filePath: string;
    lineNumber: number;
    comment: string;
    severity: CommentSeverity;
  }): Promise<ReviewComment> {
    const comment = this.commentRepository.create(data);
    return this.commentRepository.save(comment);
  }

  async createMany(
    comments: Array<{
      pullRequestId: string;
      filePath: string;
      lineNumber: number;
      comment: string;
      severity: CommentSeverity;
    }>,
  ): Promise<ReviewComment[]> {
    const entities = this.commentRepository.create(comments);
    return this.commentRepository.save(entities);
  }

  async findByPullRequest(pullRequestId: string): Promise<ReviewComment[]> {
    return this.commentRepository.find({
      where: { pullRequestId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Check if a comment already exists for the same file and line
   * to prevent duplicate comments
   */
  async exists(
    pullRequestId: string,
    filePath: string,
    lineNumber: number,
  ): Promise<boolean> {
    const count = await this.commentRepository.count({
      where: { pullRequestId, filePath, lineNumber },
    });
    return count > 0;
  }

  /**
   * Filter out duplicate comments
   */
  async filterDuplicates(
    pullRequestId: string,
    comments: Array<{
      filePath: string;
      lineNumber: number;
      comment: string;
      severity: CommentSeverity;
    }>,
  ): Promise<
    Array<{
      filePath: string;
      lineNumber: number;
      comment: string;
      severity: CommentSeverity;
    }>
  > {
    const filtered: Array<{
      filePath: string;
      lineNumber: number;
      comment: string;
      severity: CommentSeverity;
    }> = [];

    for (const comment of comments) {
      const exists = await this.exists(
        pullRequestId,
        comment.filePath,
        comment.lineNumber,
      );

      if (!exists) {
        filtered.push(comment);
      } else {
        this.logger.debug(
          `Skipping duplicate comment for ${comment.filePath}:${comment.lineNumber}`,
        );
      }
    }

    return filtered;
  }
}
