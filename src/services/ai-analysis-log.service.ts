import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AIAnalysisLog, AnalysisStatus } from '../entities';

@Injectable()
export class AIAnalysisLogService {
  private readonly logger = new Logger(AIAnalysisLogService.name);

  constructor(
    @InjectRepository(AIAnalysisLog)
    private readonly logRepository: Repository<AIAnalysisLog>,
  ) {}

  async create(data: {
    pullRequestId: string;
    modelUsed: string;
    tokenUsage: number;
    durationMs: number;
    status: AnalysisStatus;
    errorMessage?: string;
  }): Promise<AIAnalysisLog> {
    const log = this.logRepository.create(data);
    return this.logRepository.save(log);
  }

  async findByPullRequest(pullRequestId: string): Promise<AIAnalysisLog[]> {
    return this.logRepository.find({
      where: { pullRequestId },
      order: { createdAt: 'DESC' },
    });
  }

  async getStats(): Promise<{
    totalAnalyses: number;
    successfulAnalyses: number;
    failedAnalyses: number;
    totalTokens: number;
    avgDuration: number;
  }> {
    const [logs, total] = await this.logRepository.findAndCount();

    const successful = logs.filter(
      (log) => log.status === AnalysisStatus.SUCCESS,
    ).length;
    const failed = total - successful;
    const totalTokens = logs.reduce((sum, log) => sum + log.tokenUsage, 0);
    const avgDuration =
      logs.length > 0
        ? logs.reduce((sum, log) => sum + log.durationMs, 0) / logs.length
        : 0;

    return {
      totalAnalyses: total,
      successfulAnalyses: successful,
      failedAnalyses: failed,
      totalTokens,
      avgDuration: Math.round(avgDuration),
    };
  }
}
