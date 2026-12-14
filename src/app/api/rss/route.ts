import { NextRequest, NextResponse } from 'next/server';
import { isSpamArticle } from '@/utils/articleQuality';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { RSS_SOURCES } from '@/utils/constants';
import { extractThumbnailFromUrl } from '@/lib/thumbnailExtractor';
import { processArticleContent } from '@/utils/markdown';
import { ArticleSummarizer } from '@/lib/summarizer/summarizer';
import { backfillInsights, summarizePendingArticles } from '@/lib/summarizer/pendingSummaries';
import { checkIsAdmin } from '@/lib/admin';
import { createRssParser } from '@/lib/rss/parser';

const parser = createRssParser();

/** 수집 1회당 출처별로 새로 넣는 최대 글 수 */
const MAX_NEW_ITEMS_PER_SOURCE = 5;

// RSS 아이템에서 직접 이미지 URL 추출
function extractImageFromRssItem(item: any): string | null {
  // enclosure 태그 - rss-parser는 { url, type, length } 객체로 파싱
  if (item.enclosure) {
    const enclosure = item.enclosure;
    const url = enclosure.url || enclosure.$?.url || enclosure;
    const type = enclosure.type || '';

    if (typeof url === 'string' && url.startsWith('http')) {
      if (type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)/i.test(url) || url.includes('image')) {
        return url;
      }
    }
  }

  // itunes:image 태그
  if (item['itunes:image']) {
    const itunesImage = item['itunes:image'];
    const url = itunesImage?.href || itunesImage?.$?.href || itunesImage;
    if (typeof url === 'string' && url.startsWith('http')) {
      return url;
    }
  }

  // media:content 태그
  if (item['media:content']) {
    const media = item['media:content'];
    const url = media?.$?.url || media?.url || media;
    if (typeof url === 'string' && url.startsWith('http')) {
      return url;
    }
  }

  // media:thumbnail 태그
  if (item['media:thumbnail']) {
    const thumb = item['media:thumbnail'];
    const url = thumb?.$?.url || thumb?.url || thumb;
    if (typeof url === 'string' && url.startsWith('http')) {
      return url;
    }
  }

  // content 내의 첫 번째 img 태그
  const content = item['content:encoded'] || item.content || '';
  const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1];
  }

  return null;
}

// 수집 후 AI 요약을 간격을 두고 처리하므로 실행 시간을 넉넉히 둔다(대기 시간은 Active CPU로 잡히지 않음).
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient(request);

    const isAdmin = await checkIsAdmin(supabase);

    const authHeader = request.headers.get('authorization');
    const isCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;

    if (!isAdmin && !isCron) {
      return new Response('Unauthorized', { status: 401 });
    }

    let totalArticlesProcessed = 0;
    const BATCH_SIZE = 5;

    // AI 요약 기능 활성화 여부 (환경 변수)
    const enableAI = process.env.ENABLE_AI_SUMMARIZATION !== 'false';
    const geminiKey = process.env.GEMINI_API_KEY || '';

    // Summarizer 인스턴스 생성 (활성화된 경우)
    let summarizer: ArticleSummarizer | null = null;
    if (enableAI && geminiKey) {
      try {
        summarizer = new ArticleSummarizer(geminiKey);
        console.log('✅ AI Summarization enabled');
      } catch (error) {
        console.warn('⚠️ Failed to initialize summarizer:', error);
      }
    } else {
      console.log('ℹ️ AI Summarization disabled');
    }

    // RSS 소스를 5개씩 배치로 처리
    for (let i = 0; i < RSS_SOURCES.length; i += BATCH_SIZE) {
      const batch = RSS_SOURCES.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (source) => {
          try {
            const feed = await parser.parseURL(source.url);

            // 이미 저장된 아티클은 건너뛴다. 매 실행마다 전체 피드의 페이지 크롤링(cheerio 파싱),
            // AI 요약, 본문 변환을 다시 하던 것이 이 함수 Active CPU의 대부분이었다.
            const feedLinks = feed.items.map((item: any) => item.link).filter(Boolean) as string[];
            const existingLinks = new Set<string>();
            if (feedLinks.length > 0) {
              const { data: existing, error: existingError } = await supabase
                .from('articles')
                .select('link')
                .in('link', feedLinks);
              if (existingError) {
                console.warn(`기존 아티클 조회 실패 (${source.name}):`, existingError);
              }
              existing?.forEach((row: { link: string }) => existingLinks.add(row.link));
            }
            // 한 번 수집할 때 출처마다 최신 글 MAX_NEW_ITEMS_PER_SOURCE개까지만 넣는다.
            // GeekNews처럼 하루 수십 건 올라오는 피드가 목록을 덮지 않게 하고, 수집 CPU(썸네일 크롤링)도 줄인다.
            const newItems = feed.items
              .filter((item: any) => item.link && !existingLinks.has(item.link) && !isSpamArticle(item))
              .sort(
                (a: any, b: any) =>
                  (Date.parse(b.isoDate || b.pubDate) || 0) - (Date.parse(a.isoDate || a.pubDate) || 0),
              )
              .slice(0, MAX_NEW_ITEMS_PER_SOURCE);

            // 썸네일 추출을 위한 Promise들을 수집하되, 실패해도 계속 진행
            const articlePromises = newItems.map(async (item: any) => {
              if (!item.link) return null;

              const articleContent = item['content:encoded'] || item.content || '';

              // 썸네일 추출: RSS에서 먼저 시도, 없으면 페이지 크롤링
              let thumbnailUrl: string | null = null;

              // RSS 아이템에서 직접 이미지 추출 시도
              thumbnailUrl = extractImageFromRssItem(item);

              // 2. RSS에서 못 찾으면 페이지 크롤링으로 fallback
              if (!thumbnailUrl) {
                try {
                  thumbnailUrl = await Promise.race([
                    extractThumbnailFromUrl(item.link),
                    new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)), // 3초 타임아웃
                  ]);
                } catch (error) {
                  console.warn(`썸네일 추출 실패 (${item.link}):`, error);
                }
              }

              return {
                title: item.title || '',
                description: item.contentSnippet || '',
                // 국내 아티클은 비워 두고 수집이 끝난 뒤 AI 요약 단계에서 채운다.
                summary: source.isDomestic && summarizer ? '' : item.summary || '',
                content: processArticleContent(articleContent),
                link: item.link,
                pub_date: item.pubDate ? new Date(item.pubDate) : new Date(),
                source_name: source.name,
                source_url: source.url,
                category: source.category,
                is_domestic: source.isDomestic,
                thumbnail: thumbnailUrl,
              };
            });

            const articles = await Promise.all(articlePromises);
            const validArticles = articles.filter(Boolean);

            if (validArticles.length > 0) {
              const { error } = await supabase.from('articles').upsert(validArticles, {
                onConflict: 'link',
              });
              if (error) {
                console.error(`DB 저장 실패 (${source.name}):`, error);
              } else {
                totalArticlesProcessed += validArticles.length;
                console.log(`배치 처리 완료: ${source.name} (${validArticles.length}개)`);
              }
            }
          } catch (error) {
            console.error(`RSS 피드 처리 실패 (${source.name}):`, error);
          }
        }),
      );

      // 배치 간 잠깐 대기 (서버 부하 방지)
      if (i + BATCH_SIZE < RSS_SOURCES.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    // AI 요약은 수집이 끝난 뒤 한 건씩 간격을 두고 처리한다. 기사마다 동시에 요청하면
    // 무료 티어 분당 한도에 걸려 전부 실패했다. 이번에 못 한 기사는 다음 실행이 이어서 처리한다.
    // Gemini 응답을 기다리는 시간은 Active CPU로 잡히지 않는다. 호출하는 Supabase Edge Function의
    // 실행 시간 제한(무료 150초) 안에 끝나도록 예산을 둔다.
    let aiSummary: Awaited<ReturnType<typeof summarizePendingArticles>> | null = null;
    let insightBackfill: Awaited<ReturnType<typeof backfillInsights>> | null = null;
    if (summarizer) {
      const AI_BUDGET_MS = 90_000;
      const aiStartedAt = Date.now();
      // 상세 페이지는 ISR로 하루 캐시되므로 요약이 바로 보이도록 무효화한다.
      const onSummarized = (id: string) => revalidatePath(`/articles/${id}`);
      try {
        aiSummary = await summarizePendingArticles(supabase, summarizer, {
          limit: 20,
          budgetMs: AI_BUDGET_MS,
          onSummarized,
        });
        // 새 기사를 다 처리하고 시간이 남으면, 해설이 없는 기존 요약 기사에 한눈 해설을 채운다.
        const remaining = AI_BUDGET_MS - (Date.now() - aiStartedAt);
        if (aiSummary.stoppedBy === 'done' && remaining > 10_000) {
          insightBackfill = await backfillInsights(supabase, summarizer, {
            limit: 10,
            budgetMs: remaining - 5_000,
            onSummarized,
          });
        }
      } catch (error) {
        console.error('[Summarizer] 요약 단계 실패:', error);
      }
    }

    return NextResponse.json({
      message: `총 ${totalArticlesProcessed}개의 아티클을 처리했습니다.`,
      aiSummary: aiSummary ?? (summarizer ? 'failed' : 'disabled'),
      insightBackfill,
    });
  } catch (error) {
    console.error('[API Error] /api/rss:', error);
    return NextResponse.json(
      {
        message: '서버 내부 오류가 발생했습니다.',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
