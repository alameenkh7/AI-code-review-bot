import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { GithubAuthService } from './github-auth.service';
import { GithubService } from './github.service';

@Module({
  imports: [HttpModule],
  providers: [GithubAuthService, GithubService],
  exports: [GithubAuthService, GithubService],
})
export class GithubModule {}
