import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { CommentSeverity } from '../entities';

export interface CodeReviewComment {
  filePath: string;
  lineNumber: number;
  comment: string;
  severity: CommentSeverity;
}

export interface AIAnalysisResult {
  comments: CodeReviewComment[];
  tokenUsage: number;
  durationMs: number;
  model: string;
}

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly openai: OpenAI;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
    });
    this.model = this.configService.get<string>('OPENAI_MODEL') || 'gpt-4-turbo';
  }

  /**
   * Analyze code changes and generate review comments
   */
  async analyzeCode(
    fileName: string,
    patch: string,
  ): Promise<CodeReviewComment[]> {
    const startTime = Date.now();

    try {
      const prompt = this.buildPrompt(fileName, patch);

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are an expert code reviewer. Analyze the provided code changes and provide concise, actionable feedback.
            Focus on:
            - Potential bugs and runtime errors
            - Security vulnerabilities
            - Performance issues
            - Code quality and best practices
            - Type safety issues

            For each issue found, provide:
            1. Line number (from the diff)
            2. Severity (info/warning/critical)
            3. A concise comment (max 300 chars) with improvement suggestion

            Respond ONLY in valid JSON format as an array of objects:
            [{"line": number, "severity": "info|warning|critical", "comment": "your comment"}]

            If no issues found, return an empty array: []`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      });

      const durationMs = Date.now() - startTime;
      const content = response.choices[0]?.message?.content || '[]';

      // Parse the AI response
      const comments = this.parseAIResponse(fileName, content);

      this.logger.log(
        `AI analysis completed for ${fileName}: ${comments.length} comments in ${durationMs}ms`,
      );

      return comments;
    } catch (error) {
      this.logger.error(
        `AI analysis failed for ${fileName}: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  /**
   * Build the prompt for code analysis
   */
  private buildPrompt(fileName: string, patch: string): string {
    return `File: ${fileName}

Code changes (unified diff format):
${patch}

Analyze the above code changes and provide review comments in JSON format.`;
  }

  /**
   * Parse AI response into structured comments
   */
  private parseAIResponse(
    fileName: string,
    response: string,
  ): CodeReviewComment[] {
    try {
      // Clean up the response (remove markdown code blocks if present)
      let cleaned = response.trim();
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/```\n?/g, '');
      }

      const parsed = JSON.parse(cleaned);

      if (!Array.isArray(parsed)) {
        this.logger.warn('AI response is not an array, returning empty comments');
        return [];
      }

      return parsed
        .filter((item) => item.line && item.comment && item.severity)
        .map((item) => ({
          filePath: fileName,
          lineNumber: item.line,
          comment: this.truncateComment(item.comment),
          severity: this.mapSeverity(item.severity),
        }));
    } catch (error) {
      this.logger.error(
        `Failed to parse AI response: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  /**
   * Truncate comment to max 300 characters
   */
  private truncateComment(comment: string): string {
    if (comment.length <= 300) {
      return comment;
    }
    return comment.substring(0, 297) + '...';
  }

  /**
   * Map severity string to enum
   */
  private mapSeverity(severity: string): CommentSeverity {
    const normalized = severity.toLowerCase();
    switch (normalized) {
      case 'critical':
        return CommentSeverity.CRITICAL;
      case 'warning':
        return CommentSeverity.WARNING;
      default:
        return CommentSeverity.INFO;
    }
  }

  /**
   * Get token usage estimate
   */
  estimateTokens(text: string): number {
    // Rough estimate: ~4 characters per token
    return Math.ceil(text.length / 4);
  }
}
