import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PullRequest } from './pull-request.entity';

export enum AnalysisStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
}

@Entity('ai_analysis_logs')
export class AIAnalysisLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  pullRequestId: string;

  @ManyToOne(() => PullRequest, (pr) => pr.analysisLogs)
  @JoinColumn({ name: 'pullRequestId' })
  pullRequest: PullRequest;

  @Column()
  modelUsed: string;

  @Column({ default: 0 })
  tokenUsage: number;

  @Column({ default: 0 })
  durationMs: number;

  @Column({
    type: 'enum',
    enum: AnalysisStatus,
    default: AnalysisStatus.SUCCESS,
  })
  status: AnalysisStatus;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @CreateDateColumn()
  createdAt: Date;
}
