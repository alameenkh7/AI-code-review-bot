import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { CommentSeverity } from '../entities';

export interface CodeReviewComment {
  filePath: string;
  lineNumber: number;
  comment: string;
  severity: CommentSeverity;
  relevanceScore?: number; // For prioritization
}

export interface AIAnalysisResult {
  comments: CodeReviewComment[];
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  durationMs: number;
  model: string;
}

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly anthropic: Anthropic;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
  
    this.anthropic = new Anthropic({
      apiKey: apiKey,
    });
    this.model =
      this.configService.get<string>('ANTHROPIC_MODEL') ||
      'claude-3-5-sonnet-20241022';
  }

  /**
   * Analyze code changes and generate review comments
   */
  async analyzeCode(
    fileName: string,
    patch: string,
  ): Promise<AIAnalysisResult> {
    const startTime = Date.now();

    try {
      // Limit patch size to reduce token usage (max ~15000 chars = ~3750 tokens)
      const truncatedPatch = this.truncatePatch(patch, 15000);
      const prompt = this.buildPrompt(fileName, truncatedPatch);

      const response = await this.anthropic.messages.create({
        model: this.model,
        max_tokens: 2048, // Reduced from 4096 to optimize costs
        temperature: 0.2, // Reduced for more focused/deterministic output
        system: `You are an expert code reviewer. Focus ONLY on the most critical and actionable issues.

PRIORITIZE (in order):
1. Security vulnerabilities (SQL injection, XSS, auth issues, secrets exposure)
2. Critical bugs (null pointer, race conditions, logic errors)
3. Performance problems (N+1 queries, memory leaks, inefficient algorithms)
4. Code quality issues that could cause bugs

IGNORE:
- Minor style preferences
- Trivial naming suggestions
- Issues already handled by linters
- Overly pedantic comments

For each issue:
1. Line number (from the diff)
2. Severity: "critical" (security/bugs), "warning" (performance/quality), "info" (minor)
3. Concise comment (max 200 chars) with specific improvement

Respond in JSON format:
[{"line": number, "severity": "critical|warning|info", "comment": "specific issue and fix", "score": number}]

Add a "score" field (1-10) rating the importance. If no critical issues, return empty array: []`,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      const durationMs = Date.now() - startTime;

      // Extract text content from Claude's response
      const content =
        response.content[0]?.type === 'text' ? response.content[0].text : '[]';

      // Parse the AI response
      const comments = this.parseAIResponse(fileName, content);

      // Get actual token usage from API response
      const inputTokens = response.usage.input_tokens;
      const outputTokens = response.usage.output_tokens;
      const totalTokens = inputTokens + outputTokens;

      this.logger.log(
        `AI analysis for ${fileName}: ${comments.length} comments, ${totalTokens} tokens (in: ${inputTokens}, out: ${outputTokens}) in ${durationMs}ms`,
      );

      return {
        comments,
        inputTokens,
        outputTokens,
        totalTokens,
        durationMs,
        model: this.model,
      };
    } catch (error) {
      this.logger.error(
        `AI analysis failed for ${fileName}: ${error.message}`,
        error.stack,
      );
      return {
        comments: [],
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        durationMs: Date.now() - startTime,
        model: this.model,
      };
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
        this.logger.warn(
          'AI response is not an array, returning empty comments',
        );
        return [];
      }

      return parsed
        .filter((item) => item.line && item.comment && item.severity)
        .map((item) => ({
          filePath: fileName,
          lineNumber: item.line,
          comment: this.truncateComment(item.comment),
          severity: this.mapSeverity(item.severity),
          relevanceScore: this.calculateRelevanceScore(
            item.severity,
            item.score || 5,
          ),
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
   * Truncate comment to max 200 characters
   */
  private truncateComment(comment: string): string {
    if (comment.length <= 200) {
      return comment;
    }
    return comment.substring(0, 197) + '...';
  }

  /**
   * Truncate patch to limit token usage
   */
  private truncatePatch(patch: string, maxChars: number): string {
    if (patch.length <= maxChars) {
      return patch;
    }

    const truncated = patch.substring(0, maxChars);
    const lastNewline = truncated.lastIndexOf('\n');

    // Truncate at last complete line
    return lastNewline > 0
      ? truncated.substring(0, lastNewline) + '\n... (patch truncated)'
      : truncated + '\n... (patch truncated)';
  }

  /**
   * Calculate relevance score based on severity and AI score
   */
  private calculateRelevanceScore(
    severity: string,
    aiScore: number,
  ): number {
    const severityWeights = {
      critical: 10,
      warning: 5,
      info: 1,
    };

    const severityWeight = severityWeights[severity.toLowerCase()] || 1;

    // Combine severity weight with AI score (1-10)
    // Result: 1-100 scale
    return severityWeight * aiScore;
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
}
