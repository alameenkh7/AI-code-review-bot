import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { createSign } from 'crypto';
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
    this.appId = this.configService.get<string>('GITHUB_APP_ID') || '';
    // Replace literal \n with actual newlines in the private key
    const rawKey = this.configService.get<string>('GITHUB_PRIVATE_KEY') || '';
    this.privateKey = rawKey.replace(/\\n/g, '\n');

  }

  /**
   * Generate a JWT for GitHub App authentication
   */
  private generateJWT(): string {
    const now = Math.floor(Date.now() / 1000);
    const header = {
      alg: 'RS256',
      typ: 'JWT',
    };
    const payload = {
      iat: now - 60, // Issued at time (60 seconds in the past to account for clock drift)
      exp: now + 600, // JWT expiration time (10 minutes)
      iss: this.appId,
    };

    const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
    const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signatureInput = `${base64Header}.${base64Payload}`;

    const sign = createSign('RSA-SHA256');
    sign.update(signatureInput);
    sign.end();
    const signature = sign.sign(this.privateKey, 'base64url');

    return `${signatureInput}.${signature}`;
  }

  /**
   * Get an installation access token for making API requests
   */
  async getInstallationToken(installationId: string): Promise<string> {
    try {

      console.log('the installation token is', installationId)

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

      console.log('the installation token is', response.data);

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
