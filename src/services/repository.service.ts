import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository as TypeOrmRepository } from 'typeorm';
import { Repository } from '../entities';

@Injectable()
export class RepositoryService {
  private readonly logger = new Logger(RepositoryService.name);

  constructor(
    @InjectRepository(Repository)
    private readonly repository: TypeOrmRepository<Repository>,
  ) {}

  async findByGithubRepoId(githubRepoId: string): Promise<Repository | null> {
    return this.repository.findOne({ where: { githubRepoId } });
  }

  async createOrUpdate(data: {
    name: string;
    githubRepoId: string;
    installationId: string;
  }): Promise<Repository> {
    const existing = await this.findByGithubRepoId(data.githubRepoId);

    if (existing) {
      // Update installation ID if changed
      if (existing.installationId !== data.installationId) {
        existing.installationId = data.installationId;
        return this.repository.save(existing);
      }
      return existing;
    }

    const repo = this.repository.create(data);
    return this.repository.save(repo);
  }

  async findAll(): Promise<Repository[]> {
    return this.repository.find({
      order: { createdAt: 'DESC' },
    });
  }
}
