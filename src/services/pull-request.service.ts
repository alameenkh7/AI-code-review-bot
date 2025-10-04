import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PullRequest, PullRequestStatus } from '../entities';

@Injectable()
export class PullRequestService {
  private readonly logger = new Logger(PullRequestService.name);

  constructor(
    @InjectRepository(PullRequest)
    private readonly pullRequestRepository: Repository<PullRequest>,
  ) {}

  async findById(id: string): Promise<PullRequest | null> {
    return this.pullRequestRepository.findOne({
      where: { id },
      relations: ['comments', 'analysisLogs'],
    });
  }

  async findByNumber(
    repositoryId: string,
    number: number,
  ): Promise<PullRequest | null> {
    return this.pullRequestRepository.findOne({
      where: { repositoryId, number },
    });
  }

  async createOrUpdate(data: {
    repositoryId: string;
    number: number;
    title: string;
    author: string;
    status: PullRequestStatus;
  }): Promise<PullRequest> {
    const existing = await this.findByNumber(data.repositoryId, data.number);

    if (existing) {
      existing.title = data.title;
      existing.status = data.status;
      return this.pullRequestRepository.save(existing);
    }

    const pr = this.pullRequestRepository.create(data);
    return this.pullRequestRepository.save(pr);
  }

  async updateStatus(id: string, status: PullRequestStatus): Promise<void> {
    await this.pullRequestRepository.update(id, { status });
  }

  async findAllByRepository(repositoryId: string): Promise<PullRequest[]> {
    return this.pullRequestRepository.find({
      where: { repositoryId },
      order: { createdAt: 'DESC' },
    });
  }
}
