'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageCircle, Send } from 'lucide-react';
import CommentList from '@/components/comments/CommentList';
import { CommentsResponse, CreateCommentRequest } from '@/types/comments';

interface CommentSectionProps {
  articleId: string;
}

const CommentSection = React.memo(function CommentSection({ articleId }: CommentSectionProps) {
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  // 댓글 목록 조회
  const { data: commentsData, isLoading } = useQuery<CommentsResponse>({
    queryKey: ['comments', articleId],
    queryFn: async () => {
      const response = await fetch(`/api/comments?article_id=${articleId}`);
      if (!response.ok) throw new Error('Failed to fetch comments');
      return response.json();
    },
    staleTime: 1000 * 60, // 1분
    gcTime: 1000 * 60 * 5, // 5분
  });

  // 댓글 작성 뮤테이션
  const createCommentMutation = useMutation({
    mutationFn: async (data: CreateCommentRequest) => {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create comment');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', articleId] });
      setNewComment('');
      setIsSubmitting(false);
    },
    onError: (error) => {
      console.error('댓글 작성 오류:', error);
      setIsSubmitting(false);
    },
  });

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= 255) {
      setNewComment(value);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newComment.trim() || !isAuthenticated) return;

    setIsSubmitting(true);
    createCommentMutation.mutate({
      article_id: articleId,
      content: newComment.trim(),
    });
  };

  return (
    <div>
      {/* 헤더 */}
      <div className="mb-5 flex items-center gap-2">
        <h3 className="text-[20px] font-bold text-gray-900">댓글</h3>
        <span className="text-[20px] font-bold tabular-nums text-brand-600">{commentsData?.pagination.total || 0}</span>
      </div>

      {/* 댓글 작성 폼 */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmitComment} className="mb-8">
          <div className="rounded-2xl border border-transparent bg-gray-100 p-4 transition-colors focus-within:border-brand-500 focus-within:bg-white">
            <Textarea
              value={newComment}
              onChange={handleCommentChange}
              placeholder="이 글에 대한 생각을 남겨 주세요"
              className="min-h-[120px] resize-none border-0 bg-transparent p-0 text-base placeholder:text-gray-400 focus-visible:ring-0"
              disabled={isSubmitting}
              maxLength={255}
            />
            <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
              <span className="text-sm text-gray-500">{newComment.length}/255</span>
              <Button type="submit" disabled={!newComment.trim() || isSubmitting} className="px-5">
                등록
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-8 flex flex-col items-start justify-between gap-3 rounded-2xl bg-gray-50 p-5 sm:flex-row sm:items-center">
          <p className="text-[15px] text-gray-700">로그인하면 댓글을 남길 수 있어요.</p>
          <a
            href="/auth/login"
            className="inline-flex h-10 items-center rounded-xl bg-brand-600 px-4 text-[15px] font-semibold text-white transition-colors hover:bg-brand-700"
          >
            로그인하기
          </a>
        </div>
      )}

      {/* 댓글 목록 */}
      <CommentList
        comments={commentsData?.comments || []}
        isLoading={isLoading}
        currentUserId={user?.id}
        articleId={articleId}
      />
    </div>
  );
});

export default CommentSection;
