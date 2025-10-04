import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AIService } from './ai.service';

describe('AIService', () => {
  let service: AIService;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AIService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'OPENAI_API_KEY') return 'test-api-key';
              if (key === 'OPENAI_MODEL') return 'gpt-4-turbo';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AIService>(AIService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('estimateTokens', () => {
    it('should estimate tokens correctly', () => {
      const text = 'Hello, World!';
      const tokens = service.estimateTokens(text);
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBe(Math.ceil(text.length / 4));
    });

    it('should handle empty text', () => {
      const tokens = service.estimateTokens('');
      expect(tokens).toBe(0);
    });
  });

  describe('truncateComment', () => {
    it('should not truncate short comments', () => {
      const comment = 'Short comment';
      const result = (service as any).truncateComment(comment);
      expect(result).toBe(comment);
    });

    it('should truncate long comments', () => {
      const longComment = 'a'.repeat(400);
      const result = (service as any).truncateComment(longComment);
      expect(result.length).toBe(300);
      expect(result.endsWith('...')).toBe(true);
    });
  });

  describe('mapSeverity', () => {
    it('should map critical severity', () => {
      const result = (service as any).mapSeverity('critical');
      expect(result).toBe('critical');
    });

    it('should map warning severity', () => {
      const result = (service as any).mapSeverity('warning');
      expect(result).toBe('warning');
    });

    it('should default to info for unknown severity', () => {
      const result = (service as any).mapSeverity('unknown');
      expect(result).toBe('info');
    });
  });
});
