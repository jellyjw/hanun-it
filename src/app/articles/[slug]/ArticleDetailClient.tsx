'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { ExternalLink, Eye, Cpu, Sparkles } from 'lucide-react';
import CommentSection from '@/components/comments/CommentSection';
import { Article } from '@/types/articles';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import InArticleAd from '@/components/ads/InArticleAd';
import { useAuth } from '@/hooks/useAuth';
import { Separator } from '@/components/ui/separator';
import { getContentPreview } from '@/utils/contentPreview';
import { hasOriginalSummary } from '@/utils/articleQuality';

interface ArticleDetailClientProps {
  articleId: string;
  initialArticle: Article | null;
}

export default function ArticleDetailClient({ articleId, initialArticle }: ArticleDetailClientProps) {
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
    mutationFn: async (id: string) => {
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
          title: '✅ 요약이 생성되었습니다!',
          description: data.summary.substring(0, 100) + '...',
          variant: 'default',
        });
      } else {
        toast({
          title: 'ℹ️ 요약이 이미 존재합니다',
          variant: 'default',
        });
      }
      refetch();
    },
    onError: (error) => {
      toast({
        title: '요약 생성 실패',
        description: error.message,
        variant: 'error',
      });
    },
  });

  const article = data?.article || initialArticle;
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

  // 광고와 AI 요약 표시는 한눈IT가 직접 만든 요약이 있는 기사에만 한다.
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
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="mb-4 text-2xl font-bold text-gray-900">아티클을 찾을 수 없습니다</h1>
            <p className="mb-4 text-gray-600">요청하신 아티클이 존재하지 않거나 삭제되었습니다.</p>
            <BackButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header
        handleRefreshRSS={handleRefreshRSS}
        handleExtractThumbnails={handleExtractThumbnails}
        handleRefreshITNews={handleRefreshITNews}
      />
      <div className="container mx-auto px-4 py-8 pb-24 lg:pb-8">
        <div className="relative mx-auto max-w-4xl">
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 transform lg:bottom-auto lg:left-6 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0">
            <div className="flex items-center gap-2 rounded-2xl border border-gray-200/50 bg-white/90 p-2 shadow-md backdrop-blur-sm transition-all duration-300 hover:bg-white hover:shadow-lg lg:flex-col">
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
            <div className="mb-4 flex items-center gap-2">
              <BackButton variant="outline" size="sm" />

              {isAdmin && (
                <>
                  <Button
                    onClick={handleBackfill}
                    disabled={backfillMutation.isPending}
                    variant="outline"
                    size="sm"
                    className="ml-4 text-xs"
                  >
                    {backfillMutation.isPending ? '업데이트 중' : '기존 본문 채우기'}
                  </Button>
                  <Button
                    onClick={() => generateSummaryMutation.mutate(articleId)}
                    disabled={generateSummaryMutation.isPending}
                    variant="outline"
                    size="sm"
                    className="ml-2 text-xs"
                  >
                    <Cpu size={14} className="mr-1" />
                    {generateSummaryMutation.isPending ? '요약 생성 중...' : 'AI 요약 생성'}
                  </Button>
                </>
              )}
            </div>

            <div className="mb-2 flex items-center gap-2">
              <span className="text-sm text-gray-500">{article.source_name}</span>
              <span className="text-sm text-gray-500">•</span>
              <span className="text-sm text-gray-500">
                {article && article.pub_date
                  ? new Date(article.pub_date).toLocaleDateString('ko-KR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '날짜 정보 없음'}
              </span>
              {typeof article.view_count === 'number' && (
                <>
                  <span className="text-sm text-gray-500">•</span>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Eye size={14} />
                    <span>{article.view_count.toLocaleString()}회</span>
                  </div>
                </>
              )}
            </div>

            <h1 className="mb-4 text-3xl font-bold text-gray-900">{article.title}</h1>

            <div className="mb-6 rounded-lg border bg-gray-50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="mb-1 text-sm text-gray-600">원문 출처</p>
                  <p className="font-medium text-gray-900">{article.source_name}</p>
                </div>
                <a
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded bg-blue-500 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-600"
                >
                  <ExternalLink size={12} />
                  원문 보기
                </a>
              </div>
            </div>
          </div>

          <div className="prose prose-lg prose-gray dark:prose-invert max-w-none">
            {showAiSummary ? (
              // 한눈IT가 만든 AI 요약이 있는 기사: 요약 + 원문 링크 + 광고.
              // 광고가 붙는 화면에는 원문 본문을 옮겨 싣지 않는다(요약과 같은 내용이 남의 글로 한 번 더 나오면
              // 애드센스가 복제·저가치 콘텐츠로 본다).
              <>
                {/* AI 요약 섹션 */}
                <div className="mb-8">
                  <div className="rounded-xl bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 p-[1px]">
                    <div className="rounded-xl bg-white p-6">
                      <div className="mb-4 flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 via-cyan-400 to-blue-500">
                          <Sparkles className="h-3.5 w-3.5 text-white" />
                        </div>
                        <h2 className="text-sm font-semibold text-gray-900">한눈 해설</h2>
                      </div>

                      <ArticleInsightPanel insight={article.insight} content={article.content} />

                      <ul className="list-disc space-y-2 pl-5">
                        {(article.summary as string)
                          .split(/\.\s+/) // 마침표 + 공백으로 분리 (소숫점 제외)
                          .filter((sentence: string) => sentence.trim().length > 0)
                          .map((sentence: string, index: number) => {
                            const trimmed = sentence.trim();
                            return (
                              <li key={index} className="text-sm leading-relaxed text-gray-700">
                                {trimmed}
                                {!trimmed.endsWith('.') && '.'}
                              </li>
                            );
                          })}
                      </ul>
                      <p className="mt-4 text-xs text-gray-400">
                        한눈IT가 원문을 AI로 요약·분석한 내용입니다. 정확한 내용은 원문에서 확인해 주세요.
                      </p>
                    </div>
                  </div>
                </div>

                <Separator className="mb-8" />

                <OriginalLinkButton href={article.link} />

                <InArticleAd />
              </>
            ) : (
              // 자체 요약이 없는 기사: 다른 사이트의 글을 통째로 옮겨 싣지 않고 일부만 보여준 뒤 원문으로 안내한다.
              // 이 화면에는 광고를 넣지 않는다(애드센스 "가치가 낮은 콘텐츠" 정책). 페이지는 noindex 처리된다.
              <>
                {article.content ? (
                  <ContentPreview html={article.content} />
                ) : (
                  article.description && <p className="mb-8 leading-relaxed text-gray-800">{article.description}</p>
                )}

                <Separator className="mb-8" />

                <OriginalLinkButton href={article.link} />
              </>
            )}
          </div>

          <CommentSection articleId={articleId} />

          <div className="mt-8 border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between">
              <BackButton variant="ghost" className="text-gray-600 hover:text-gray-800" />
              <a
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
              >
                원문에서 계속 읽기
                <ExternalLink size={16} />
              </a>
            </div>
          </div>
        </div>
      </div>

      <ScrollNavigation />
    </div>
  );
}

/** 본문 앞부분(약 1200자)만 미리 보여준다. 원문 전체를 옮겨 싣지 않기 위해서다. 본문은 서버에서 정제된 HTML이다. */
function ContentPreview({ html }: { html?: string | null }) {
  if (!html) return null;
  const cutAt = html.lastIndexOf('<', 1200);
  const previewContent = cutAt > 0 ? html.substring(0, cutAt) : html.substring(0, 1200);

  return (
    <div className="mb-8">
      <h3 className="mb-4 text-base font-semibold text-gray-900">본문 미리보기</h3>
      <div
        className="article-preview prose prose-sm max-w-none leading-relaxed [&_img]:mx-auto [&_img]:mb-4 [&_img]:max-h-96 [&_img]:rounded-lg [&_img]:object-contain"
        style={{
          display: '-webkit-box',
          WebkitLineClamp: 8,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
        dangerouslySetInnerHTML={{ __html: previewContent }}
      />
    </div>
  );
}

function OriginalLinkButton({ href }: { href: string }) {
  return (
    <div className="mb-8 flex justify-center">
      <Button size="lg" asChild>
        <a href={href} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="mr-2 h-4 w-4" />
          원문 전체 보기
        </a>
      </Button>
    </div>
  );
}
