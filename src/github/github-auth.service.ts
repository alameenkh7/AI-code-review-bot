import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { createPrivateKey, sign } from 'crypto';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class GithubAuthService {
  private readonly logger = new Logger(GithubAuthService.name);
  private readonly appId: string;
  private readonly privateKey: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.appId = this.configService.get<string>('GITHUB_APP_ID');
    this.privateKey = this.configService.get<string>('GITHUB_PRIVATE_KEY');
  }

  /**
   * Generate a JWT for GitHub App authentication
   */
  private generateJWT(): string {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iat: now - 60, // Issued at time (60 seconds in the past to account for clock drift)
      exp: now + 600, // JWT expiration time (10 minutes)
      iss: this.appId,
    };

    const privateKey = createPrivateKey(this.privateKey);
    const token = sign(JSON.stringify(payload), privateKey, {
      algorithm: 'RS256',
    });

    return token;
  }

  /**
   * Get an installation access token for making API requests
   */
  async getInstallationToken(installationId: string): Promise<string> {
    try {
      const jwt = this.generateJWT();

      const response = await firstValueFrom(
        this.httpService.post(
          `https://api.github.com/app/installations/${installationId}/access_tokens`,
          {},
          {
            headers: {
              Authorization: `Bearer ${jwt}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          },
        ),
      );

      return response.data.token;
    } catch (error) {
      this.logger.error(
        `Failed to get installation token: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    const secret = this.configService.get<string>('GITHUB_WEBHOOK_SECRET');
    const crypto = require('crypto');

    const hmac = crypto.createHmac('sha256', secret);
    const digest = 'sha256=' + hmac.update(payload).digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(digest),
    );
  }
}
