import { NextRequest, NextResponse } from 'next/server';
import { MAX_CONTENT_LENGTH } from '@/lib/posts';
import { renderPostMarkdown } from '@/lib/posts/render';
import { requireAdminService } from '../shared';

export const dynamic = 'force-dynamic';

/** 에디터 미리보기: 공개 화면과 똑같은 변환·새니타이즈를 거친 HTML */
export async function POST(request: NextRequest) {
  const { error } = await requireAdminService();
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const content = typeof body.content === 'string' ? body.content.slice(0, MAX_CONTENT_LENGTH) : '';
  return NextResponse.json({ success: true, html: renderPostMarkdown(content) });
}
