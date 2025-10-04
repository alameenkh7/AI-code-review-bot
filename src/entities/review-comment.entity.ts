import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PullRequest } from './pull-request.entity';

export enum CommentSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

@Entity('review_comments')
export class ReviewComment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  pullRequestId: string;

  @ManyToOne(() => PullRequest, (pr) => pr.comments)
  @JoinColumn({ name: 'pullRequestId' })
  pullRequest: PullRequest;

  @Column()
  filePath: string;

  @Column()
  lineNumber: number;

  @Column('text')
  comment: string;

  @Column({
    type: 'enum',
    enum: CommentSeverity,
    default: CommentSeverity.INFO,
  })
  severity: CommentSeverity;

  @CreateDateColumn()
  createdAt: Date;
}
