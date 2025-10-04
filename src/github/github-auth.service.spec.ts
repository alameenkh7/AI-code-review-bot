import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { GithubAuthService } from './github-auth.service';

describe('GithubAuthService', () => {
  let service: GithubAuthService;
  let configService: ConfigService;

  const mockPrivateKey = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7VJTUt9Us8cKj
MzEfYyjiWA4R4/M2bS1+fWIcPm15j7A8kVRgmIswMO9NxIyAVmDEcZqELGsqZBt4
-----END PRIVATE KEY-----`;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GithubAuthService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'GITHUB_APP_ID') return '123456';
              if (key === 'GITHUB_PRIVATE_KEY') return mockPrivateKey;
              if (key === 'GITHUB_WEBHOOK_SECRET') return 'test-secret';
              return null;
            }),
          },
        },
        {
          provide: HttpService,
          useValue: {
            post: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<GithubAuthService>(GithubAuthService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('verifyWebhookSignature', () => {
    it('should verify valid signature', () => {
      const payload = JSON.stringify({ test: 'data' });
      const crypto = require('crypto');
      const hmac = crypto.createHmac('sha256', 'test-secret');
      const signature = 'sha256=' + hmac.update(payload).digest('hex');

      const result = service.verifyWebhookSignature(payload, signature);
      expect(result).toBe(true);
    });

    it('should reject invalid signature', () => {
      const payload = JSON.stringify({ test: 'data' });
      const invalidSignature = 'sha256=invalid';

      expect(() => {
        service.verifyWebhookSignature(payload, invalidSignature);
      }).toThrow();
    });
  });
});
