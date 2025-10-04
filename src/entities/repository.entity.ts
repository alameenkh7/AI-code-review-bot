import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { PullRequest } from './pull-request.entity';

@Entity('repositories')
export class Repository {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  githubRepoId: string;

  @Column()
  installationId: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => PullRequest, (pr) => pr.repository)
  pullRequests: PullRequest[];
}
