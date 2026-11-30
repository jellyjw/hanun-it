import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSummaryPrompt } from './prompts';

export class ArticleSummarizer {
  private genAI: GoogleGenerativeAI;
  private modelName = 'gemini-3.5-flash';

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Gemini API key is required');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  private preprocessContent(content: string): string {
    let processed = content.replace(/```[\s\S]*?```/g, '[코드 블록]');
    processed = processed.replace(/<[^>]+>/g, ' ');
    processed = processed.replace(/\s+/g, ' ').trim();
    const words = processed.split(' ');
    if (words.length > 4000) {
      processed = words.slice(0, 4000).join(' ') + '...';
    }
    return processed;
  }

  async summarizeArticle(content: string, title: string): Promise<string> {
    try {
      const processedContent = this.preprocessContent(content);

      if (processedContent.length < 100) {
        console.warn(`[Summarizer] Content too short to summarize: "${title}"`);
        return '';
      }

      const prompt = getSummaryPrompt(processedContent, title);

      const model = this.genAI.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.3,
        },
        systemInstruction:
          '당신은 기술 아티클을 명확하고 간결하게 요약하는 전문가입니다. 항상 3-4문장으로 핵심만 요약합니다.',
      });

      const result = await model.generateContent(prompt);
      const summary = result.response.text().trim();

      if (summary.length < 50) {
        return '';
      }

      return summary;
    } catch (error) {
      if (error instanceof Error) {
        console.error('Gemini summarization error:', error.message);
        if (error.message.includes('429') || error.message.includes('rate')) {
          throw new Error('Rate limit exceeded. Please try again later.');
        }
      }
      return '';
    }
  }

  async summarizeArticleWithRetry(
    content: string,
    title: string,
    maxRetries: number = 3,
  ): Promise<string> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.summarizeArticle(content, title);
      } catch (error) {
        lastError = error as Error;
        if (lastError.message.includes('Rate limit')) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
        } else {
          break;
        }
      }
    }

    console.error('All retry attempts failed');
    return '';
  }
}
