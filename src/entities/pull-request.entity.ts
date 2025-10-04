import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Repository } from './repository.entity';
import { ReviewComment } from './review-comment.entity';
import { AIAnalysisLog } from './ai-analysis-log.entity';

export enum PullRequestStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  MERGED = 'merged',
}

@Entity('pull_requests')
export class PullRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  repositoryId: string;

  @ManyToOne(() => Repository, (repo) => repo.pullRequests)
  @JoinColumn({ name: 'repositoryId' })
  repository: Repository;

  @Column()
  number: number;

  @Column()
  title: string;

  @Column()
  author: string;

  @Column({
    type: 'enum',
    enum: PullRequestStatus,
    default: PullRequestStatus.OPEN,
  })
  status: PullRequestStatus;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => ReviewComment, (comment) => comment.pullRequest)
  comments: ReviewComment[];

  @OneToMany(() => AIAnalysisLog, (log) => log.pullRequest)
  analysisLogs: AIAnalysisLog[];
}
