'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { ExternalLink, Eye, Cpu, Sparkles } from 'lucide-react';
import CommentSection from '@/components/comments/CommentSection';
import { Article } from '@/types/articles';
import { Button } from '@/components/ui/button';
import { ArticleSkeleton } from '@/components/skeleton/ArticleSkeleton';
import LikeButton from '@/components/articles/LikeButton';
import ShareButton from '@/components/articles/ShareButton';
import ArticleInsightPanel from '@/components/articles/ArticleInsightPanel';
import { useLikeStatus } from '@/hooks/useLikeStatus';
import { useGetArticle } from '@/hooks/useGetArticle';
import { Header } from '@/components/header/Header';
import { useToast } from '@/hooks/use-toast';
import BackButton from '@/components/ui/BackButton';
import ScrollNavigation from '@/components/ui/ScrollNavigation';
import { NewsletterBanner } from '@/components/newsletter/NewsletterBanner';
import { useAuth } from '@/hooks/useAuth';
import { Separator } from '@/components/ui/separator';
import { hasOriginalSummary, SECONDHAND_SUMMARY_SOURCE_NAMES } from '@/utils/articleQuality';

interface ArticleDetailClientProps {
  articleId: string;
  initialArticle: Article | null;
  /** 서버에서 그린 '함께 읽으면 좋은 글' */
  relatedArticles?: ReactNode;
}

export default function ArticleDetailClient({ articleId, initialArticle, relatedArticles }: ArticleDetailClientProps) {
  const { isAdmin } = useAuth();
  const { toast } = useToast();

  const { data, isLoading, error, refetch } = useGetArticle(
    articleId,
    initialArticle
      ? {
          success: true,
          article: initialArticle,
          // 서버 page.tsx가 it_news 테이블 기사에 category 'it-news'를 붙여 보낸다.
          type: (initialArticle.category as string) === 'it-news' ? 'it-news' : 'article',
        }
      : undefined,
  );

  const incrementViewMutation = useMutation({
    mutationFn: async (id: string): Promise<{ view_count?: number }> => {
      const response = await fetch(`/api/articles/${id}/view`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to increment view count');
      return response.json();
    },
  });

  const backfillMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/articles/backfill-content', {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to backfill content');
      return response.json();
    },
    onSuccess: (data) => {
      alert(data.message);
      refetch();
    },
    onError: (error) => {
      alert(`마이그레이션 실패: ${error.message}`);
    },
  });

  const generateSummaryMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/articles/${id}/generate-summary`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to generate summary');
      return response.json();
    },
    onSuccess: (data) => {
      if (data.regenerated) {
        toast({
          title: '요약을 만들었어요',
          description: data.summary.substring(0, 100) + '...',
          variant: 'default',
        });
      } else {
        toast({
          title: '이미 요약이 있어요',
          variant: 'default',
        });
      }
      refetch();
    },
    onError: (error) => {
      toast({
        title: '요약을 만들지 못했어요',
        description: error.message,
        variant: 'error',
      });
    },
  });

  const article = data?.article || initialArticle;
  // 페이지는 최대 7일 캐시되므로 조회수는 조회 기록 API가 돌려준 최신 값을 먼저 쓴다.
  const viewCount = incrementViewMutation.data?.view_count ?? article?.view_count;
  const articleType = data?.type === 'it-news' ? 'it_news' : 'article';

  const { data: likeStatus } = useLikeStatus({
    articleId,
    articleType,
    enabled: !!article,
  });

  const viewCountedRef = useRef(false);
  useEffect(() => {
    if (viewCountedRef.current) return;
    viewCountedRef.current = true;
    incrementViewMutation.mutate(articleId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId]);

  // AI 요약 표시는 한눈IT가 직접 만든 요약이 있는 기사에만 한다.
  // 기사 상세에는 광고를 싣지 않는다. 애드센스가 2026-12 "복제된 콘텐츠가 있는 화면에 Google 게재 광고"로
  // 반려했다: 다른 사이트 글을 AI로 요약한 화면은 정책의 "다른 출처의 콘텐츠를 재작성(rewriting)"·
  // "수동 검토 없이 자동 생성된 콘텐츠"에 해당한다. 광고는 운영자가 직접 쓴 게시판 글(/board)에만 싣는다.
  const showAiSummary = hasOriginalSummary(article);

  const handleBackfill = () => {
    if (backfillMutation.isPending) return;
    const confirmed = confirm(
      '기존 모든 아티클의 본문을 최신 내용으로 업데이트합니다. 이 작업은 시간이 걸릴 수 있습니다. 계속하시겠습니까?',
    );
    if (confirmed) {
      backfillMutation.mutate();
    }
  };

  const checkMarkdown = (text: string): boolean => {
    if (!text || typeof text !== 'string') {
      return false;
    }
    if (text.length < 2) {
      return false;
    }
    const lines = text.split('\n');
    const hasMarkdownFeatures = lines.some((line) => {
      line = line.trim();
      return (
        line.startsWith('#') ||
        line.startsWith('- ') ||
        line.startsWith('> ') ||
        /!\[.*\]\(.*\)/.test(line) ||
        /\[.*\]\(.*\)/.test(line) ||
        line.startsWith('```') ||
        /\*\*.*\*\*/.test(line) ||
        /_.*_/.test(line)
      );
    });

    return hasMarkdownFeatures;
  };

  const isImageRelative = (html: string): boolean => {
    const imageRegex = /<img[^>]+src="([^">]+)"/g;
    const matches = [...html.matchAll(imageRegex)];

    return matches.some((match) => {
      const src = match[1];
      return src.startsWith('/') || src.startsWith('./') || src.startsWith('../');
    });
  };

  const handleConvertMarkdown = async () => {
    try {
      const response = await fetch('/api/convert-markdown', {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to convert markdown');
      const result = await response.json();
      alert(result.message);
    } catch (error) {
      alert(`마크다운 변환 실패: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleRefreshRSS = async () => {
    try {
      const response = await fetch('/api/rss');
      const result = await response.json();
      if (result.success) {
        toast({
          title: `${result.articles}개의 새로운 아티클을 수집했습니다.`,
          variant: 'default',
        });
        refetch();
      }
    } catch {
      toast({
        title: 'RSS 수집 중 오류가 발생했습니다.',
        variant: 'error',
      });
    }
  };

  const handleExtractThumbnails = async () => {
    try {
      toast({
        title: '기존 아티클의 썸네일을 추출하고 있습니다...',
        variant: 'default',
      });

      const response = await fetch('/api/articles/extract-thumbnails', {
        method: 'POST',
      });
      const result = await response.json();

      if (result.success) {
        toast({
          title: `${result.processed}개 아티클 중 ${result.extracted}개의 썸네일을 추출했습니다.`,
          variant: 'default',
        });
        refetch();
      } else {
        toast({
          title: result.error || '썸네일 추출 중 오류가 발생했습니다.',
          variant: 'error',
        });
      }
    } catch {
      toast({
        title: '썸네일 추출 중 오류가 발생했습니다.',
        variant: 'error',
      });
    }
  };

  const handleRefreshITNews = async () => {
    try {
      const response = await fetch('/api/it-news/rss');
      const result = await response.json();
      if (result.success) {
        toast({
          title: `${result.articles}개의 새로운 IT 뉴스를 수집했습니다.`,
          variant: 'default',
        });
        refetch();
      }
    } catch {
      toast({
        title: 'IT 뉴스 RSS 수집 중 오류가 발생했습니다.',
        variant: 'error',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Header
          handleRefreshRSS={handleRefreshRSS}
          handleExtractThumbnails={handleExtractThumbnails}
          handleRefreshITNews={handleRefreshITNews}
        />
        <ArticleSkeleton />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-screen bg-white">
        <Header
          handleRefreshRSS={handleRefreshRSS}
          handleExtractThumbnails={handleExtractThumbnails}
          handleRefreshITNews={handleRefreshITNews}
        />
        <div className="mx-auto max-w-3xl px-4 py-20">
          <div className="text-center">
            <h1 className="mb-2 text-[22px] font-bold text-gray-900">글을 찾을 수 없어요</h1>
            <p className="mb-6 text-[15px] text-gray-600">삭제됐거나 주소가 바뀌었을 수 있어요.</p>
            <BackButton />
          </div>
        </div>
      </div>
    );
  }

  const pubDateText = article.pub_date
    ? new Date(article.pub_date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
    : '날짜 정보 없음';

  return (
    <div className="min-h-screen bg-white">
      <Header
        handleRefreshRSS={handleRefreshRSS}
        handleExtractThumbnails={handleExtractThumbnails}
        handleRefreshITNews={handleRefreshITNews}
      />
      <div className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 lg:pb-16">
        <div className="relative">
          {/* 좋아요·공유: 모바일은 화면 아래 떠 있는 막대, 데스크톱은 왼쪽 세로 막대 */}
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 lg:bottom-auto lg:left-6 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0">
            <div className="flex items-center gap-1 rounded-2xl border border-gray-200 bg-white/95 p-1.5 shadow-[0_8px_24px_rgba(2,32,71,0.12)] backdrop-blur-sm lg:flex-col">
              <LikeButton
                articleId={articleId}
                articleType={articleType}
                initialLiked={likeStatus?.liked || false}
                initialLikeCount={likeStatus?.likeCount || article.like_count || 0}
                variant="default"
              />

              <ShareButton articleId={articleId} articleTitle={article.title} variant="default" />
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <BackButton variant="secondary" size="sm" />

              {isAdmin && (
                <>
                  <Button onClick={handleBackfill} disabled={backfillMutation.isPending} variant="outline" size="sm">
                    {backfillMutation.isPending ? '업데이트 중' : '기존 본문 채우기'}
                  </Button>
                  <Button
                    onClick={() => generateSummaryMutation.mutate(articleId)}
                    disabled={generateSummaryMutation.isPending}
                    variant="outline"
                    size="sm"
                  >
                    <Cpu size={14} />
                    {generateSummaryMutation.isPending ? '요약 생성 중...' : 'AI 요약 생성'}
                  </Button>
                </>
              )}

              <Button variant="secondary" size="sm" asChild className="ml-auto">
                <a href={article.link} target="_blank" rel="noopener noreferrer">
                  원문 전체 보기
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Button>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-gray-500">
              <span className="font-semibold text-gray-700">{article.source_name}</span>
              <span>{pubDateText}</span>
              {typeof viewCount === 'number' && (
                <span className="flex items-center gap-1 tabular-nums">
                  <Eye size={14} aria-hidden="true" />
                  조회 {viewCount.toLocaleString()}
                </span>
              )}
            </div>

            <h1 className="text-[28px] font-bold leading-[1.3] tracking-tight text-gray-900 sm:text-[34px]">
              {article.title}
            </h1>
          </div>

          <div>
            {showAiSummary ? (
              // 한눈IT가 만든 AI 요약이 있는 기사: 요약 + 짧은 원문 미리보기 + 원문 링크.
              // 원문 본문은 옮겨 싣지 않는다(요약과 같은 내용이 남의 글로 한 번 더 나오면
              // 애드센스가 복제·저가치 콘텐츠로 본다).
              <>
                <section
                  className="mb-8 rounded-3xl bg-gray-50 px-5 py-5 sm:px-7 sm:py-6"
                  aria-labelledby="ai-summary-title"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50">
                      <Sparkles className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    </span>
                    <h2 id="ai-summary-title" className="text-[17px] font-bold text-gray-900">
                      한눈 해설
                    </h2>
                  </div>

                  <ArticleInsightPanel
                    insight={article.insight}
                    content={article.content}
                    readingMinutes={article.reading_minutes}
                  />

                  <ul className="space-y-1.5">
                    {(article.summary as string)
                      .split(/\.\s+/) // 마침표 + 공백으로 분리 (소숫점 제외)
                      .filter((sentence: string) => sentence.trim().length > 0)
                      .map((sentence: string, index: number) => {
                        const trimmed = sentence.trim();
                        return (
                          <li key={index} className="flex gap-2.5 text-[15px] leading-[1.65] text-gray-800">
                            <span
                              className="mt-[0.65em] h-1 w-1 shrink-0 rounded-full bg-brand-600"
                              aria-hidden="true"
                            />
                            <span>
                              {trimmed}
                              {!trimmed.endsWith('.') && '.'}
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                  <p className="mt-4 text-[12px] text-gray-400">
                    한눈IT가 원문을 AI로 요약·분석했어요. 정확한 내용은 원문에서 확인해 주세요.
                  </p>
                </section>

                {article.preview_text && <LeadPreview text={article.preview_text} sourceName={article.source_name} />}
              </>
            ) : (
              // 자체 요약이 없는 기사: 다른 사이트의 글을 통째로 옮겨 싣지 않고 일부만 보여준 뒤 원문으로 안내한다.
              // 이 화면에는 광고를 넣지 않는다(애드센스 "가치가 낮은 콘텐츠" 정책). 페이지는 noindex 처리된다.
              <>
                <AiSummaryNotice
                  reason={
                    article.source_name && SECONDHAND_SUMMARY_SOURCE_NAMES.includes(article.source_name)
                      ? 'already-summarized'
                      : 'unavailable'
                  }
                />
                {article.content ? (
                  <ContentPreview html={article.content} sourceName={article.source_name} />
                ) : (
                  article.description && (
                    <p className="mb-8 text-[17px] leading-[1.7] text-gray-800">{article.description}</p>
                  )
                )}
              </>
            )}
          </div>

          <Separator className="my-10 bg-gray-200" />

          {relatedArticles}

          <NewsletterBanner placement="article" className="mb-12" />

          <CommentSection articleId={articleId} />

          <div className="mt-10 flex items-center justify-between border-t border-gray-200 pt-6">
            <BackButton variant="ghost" />
            <a
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-[15px] font-semibold text-brand-600 hover:bg-brand-50"
            >
              원문에서 계속 읽기
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <ScrollNavigation />
    </div>
  );
}

/** AI 요약이 없는 글에도 요약 자리를 남겨 두고, 왜 없는지 한 줄로 알려 준다. */
function AiSummaryNotice({ reason }: { reason: 'already-summarized' | 'unavailable' }) {
  return (
    <section className="mb-6 rounded-3xl bg-gray-50 px-6 py-5 sm:px-8" aria-labelledby="ai-summary-title">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-200/70">
          <Sparkles className="h-4 w-4 text-gray-400" aria-hidden="true" />
        </span>
        <h2 id="ai-summary-title" className="text-[17px] font-bold text-gray-900">
          AI 요약
        </h2>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-gray-500">
        {reason === 'already-summarized'
          ? '이미 요약된 글이라 AI 요약은 제공하지 않아요. 아래 미리보기나 원문에서 내용을 확인해 주세요.'
          : '이 글은 아직 AI 요약이 없어요. 아래 미리보기나 원문에서 내용을 확인해 주세요.'}
      </p>
    </section>
  );
}

/**
 * AI 요약이 있는 글의 원문 맛보기. 요약보다 짧게(약 200자) 보여 주고 아래를 흐리게 처리해
 * 이어지는 글은 원문에서 읽도록 한다. 서버가 이 분량의 텍스트만 보내므로 페이지 소스에도 원문은 이만큼만 있다.
 */
function LeadPreview({ text, sourceName }: { text: string; sourceName?: string | null }) {
  // extractLeadText는 글을 잘랐을 때만 끝에 '…'를 붙인다.
  const truncated = text.endsWith('…');
  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-gray-200" aria-labelledby="lead-preview-title">
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-3">
        <h2 id="lead-preview-title" className="text-[14px] font-bold text-gray-700">
          본문 미리보기
        </h2>
        {sourceName && <span className="truncate text-[13px] text-gray-500">출처 {sourceName}</span>}
      </div>
      <div className="relative">
        <p className={`px-5 pt-4 text-[15px] leading-[1.7] text-gray-700 sm:px-6 ${truncated ? 'pb-8' : 'pb-4'}`}>
          {text}
        </p>
        {/* 잘린 글만 아래를 살짝 흐리게(마지막 줄 절반 정도). 짧은 글은 그대로 또렷하게 보여 준다. */}
        {truncated && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white via-white/70 to-transparent"
            aria-hidden="true"
          />
        )}
      </div>
      <p className="border-t border-gray-100 px-5 py-3 text-[13px] text-gray-500 sm:px-6">
        앞부분만 보여 드려요. 전체 글은 원문에서 읽어 주세요.
      </p>
    </section>
  );
}

/** 본문 앞부분(약 1200자)만 미리 보여준다. 원문 전체를 옮겨 싣지 않기 위해서다. 본문은 서버에서 정제된 HTML이다. */
function ContentPreview({ html, sourceName }: { html?: string | null; sourceName?: string | null }) {
  if (!html) return null;
  const cutAt = html.lastIndexOf('<', 1200);
  const previewContent = cutAt > 0 ? html.substring(0, cutAt) : html.substring(0, 1200);
  // 한두 줄짜리 짧은 본문은 흐리게 덮으면 글자가 거의 안 보이므로 그대로 보여 준다.
  const isShort =
    !/<img/i.test(previewContent) &&
    previewContent
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim().length < 300;

  // 원문에서 가져온 부분이라는 게 한눈에 보이도록 테두리 상자 안에 담고, 아래는 흐리게 잘라 '이어지는 글'임을 보여 준다.
  return (
    <section
      className="mb-8 overflow-hidden rounded-2xl border border-gray-200"
      aria-labelledby="content-preview-title"
    >
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-3">
        <h2 id="content-preview-title" className="text-[14px] font-bold text-gray-700">
          본문 미리보기
        </h2>
        {sourceName && <span className="truncate text-[13px] text-gray-500">출처 {sourceName}</span>}
      </div>
      <div className="relative">
        <div
          className="article-preview max-h-[26rem] overflow-hidden px-5 py-5 text-[16px] leading-[1.75] text-gray-700 sm:px-6 [&_h1]:mb-3 [&_h1]:text-[18px] [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:text-[17px] [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:font-semibold [&_img]:mx-auto [&_img]:mb-4 [&_img]:max-h-72 [&_img]:rounded-lg [&_img]:object-contain [&_p]:mb-3"
          dangerouslySetInnerHTML={{ __html: previewContent }}
        />
        {!isShort && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/90 to-transparent"
            aria-hidden="true"
          />
        )}
      </div>
      <p className="border-t border-gray-100 px-5 py-3 text-[13px] text-gray-500 sm:px-6">
        앞부분만 보여 드려요. 전체 글은 원문에서 읽어 주세요.
      </p>
    </section>
  );
}
