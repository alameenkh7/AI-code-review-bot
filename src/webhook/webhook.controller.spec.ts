import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { BadRequestException } from '@nestjs/common';
import { WebhookController } from './webhook.controller';
import { GithubAuthService } from '../github/github-auth.service';
import { RepositoryService, PullRequestService } from '../services';

describe('WebhookController', () => {
  let controller: WebhookController;
  let githubAuthService: GithubAuthService;
  let repositoryService: RepositoryService;
  let pullRequestService: PullRequestService;
  let mockQueue: any;

  beforeEach(async () => {
    mockQueue = {
      add: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [WebhookController],
      providers: [
        {
          provide: getQueueToken('pr-review'),
          useValue: mockQueue,
        },
        {
          provide: GithubAuthService,
          useValue: {
            verifyWebhookSignature: jest.fn(),
          },
        },
        {
          provide: RepositoryService,
          useValue: {
            createOrUpdate: jest.fn(),
          },
        },
        {
          provide: PullRequestService,
          useValue: {
            createOrUpdate: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<WebhookController>(WebhookController);
    githubAuthService = module.get<GithubAuthService>(GithubAuthService);
    repositoryService = module.get<RepositoryService>(RepositoryService);
    pullRequestService = module.get<PullRequestService>(PullRequestService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('handleGithubWebhook', () => {
    const validPayload = {
      action: 'opened',
      pull_request: {
        number: 42,
        title: 'Test PR',
        state: 'open',
        user: { login: 'testuser' },
        base: {
          repo: {
            id: 123,
            name: 'test-repo',
            full_name: 'owner/test-repo',
          },
        },
      },
      installation: { id: 456 },
      repository: {
        id: 123,
        name: 'test-repo',
        full_name: 'owner/test-repo',
      },
    };

    it('should reject invalid signature', async () => {
      jest
        .spyOn(githubAuthService, 'verifyWebhookSignature')
        .mockReturnValue(false);

      await expect(
        controller.handleGithubWebhook(
          'sha256=invalid',
          'pull_request',
          validPayload,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should ignore non-pull_request events', async () => {
      jest
        .spyOn(githubAuthService, 'verifyWebhookSignature')
        .mockReturnValue(true);

      const result = await controller.handleGithubWebhook(
        'sha256=valid',
        'push',
        validPayload,
      );

      expect(result).toEqual({ message: 'Event ignored' });
      expect(mockQueue.add).not.toHaveBeenCalled();
    });

    it('should ignore non-opened/synchronize actions', async () => {
      jest
        .spyOn(githubAuthService, 'verifyWebhookSignature')
        .mockReturnValue(true);

      const closedPayload = { ...validPayload, action: 'closed' };

      const result = await controller.handleGithubWebhook(
        'sha256=valid',
        'pull_request',
        closedPayload,
      );

      expect(result).toEqual({ message: 'Action ignored' });
      expect(mockQueue.add).not.toHaveBeenCalled();
    });

    it('should process valid pull_request opened event', async () => {
      jest
        .spyOn(githubAuthService, 'verifyWebhookSignature')
        .mockReturnValue(true);
      jest
        .spyOn(repositoryService, 'createOrUpdate')
        .mockResolvedValue({ id: 'repo-id' } as any);
      jest
        .spyOn(pullRequestService, 'createOrUpdate')
        .mockResolvedValue({ id: 'pr-id' } as any);

      const result = await controller.handleGithubWebhook(
        'sha256=valid',
        'pull_request',
        validPayload,
      );

      expect(result).toEqual({ message: 'Webhook processed successfully' });
      expect(repositoryService.createOrUpdate).toHaveBeenCalled();
      expect(pullRequestService.createOrUpdate).toHaveBeenCalled();
      expect(mockQueue.add).toHaveBeenCalledWith(
        'analyze-pr',
        expect.objectContaining({
          pullRequestId: 'pr-id',
          owner: 'owner',
          repo: 'test-repo',
          prNumber: 42,
        }),
        expect.any(Object),
      );
    });
  });
});
