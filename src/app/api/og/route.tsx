import { ImageResponse } from '@vercel/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

// 같은 (title, source, category) 조합이면 결과 이미지가 같으므로 CDN에 7일 캐시한다.
// 기사 제목이 바뀌면 OG URL의 쿼리도 바뀌어 새 이미지가 만들어지고,
// 캐시가 만료된 뒤에는 stale-while-revalidate 동안 이전 이미지를 주면서 새로 만든다.
const OG_CACHE_CONTROL = 'public, s-maxage=604800, stale-while-revalidate=86400';

// 쿼리로 아무리 긴 문자열이 와도 이미지 레이아웃(Satori)이 감당할 만큼만 그린다.
// 제목은 카드에서 3줄 이상 보이지 않으므로 100자를 넘겨도 화면 결과는 같다.
const MAX_TITLE_LENGTH = 100;
const MAX_SOURCE_LENGTH = 40;
const MAX_CATEGORY_LENGTH = 30;

function clamp(value: string | null, maxLength: number, fallback = ''): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function renderOgImage(title: string, source: string, category: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4c1d95 100%)',
          padding: '60px',
          fontFamily: 'sans-serif',
        }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', gap: '12px' }}>
            {category && (
              <span
                style={{
                  background: 'rgba(167, 139, 250, 0.3)',
                  color: '#c4b5fd',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  fontSize: '20px',
                  border: '1px solid rgba(167, 139, 250, 0.4)',
                }}>
                {category}
              </span>
            )}
            {source && (
              <span
                style={{
                  background: 'rgba(99, 102, 241, 0.3)',
                  color: '#a5b4fc',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  fontSize: '20px',
                  border: '1px solid rgba(99, 102, 241, 0.4)',
                }}>
                {source}
              </span>
            )}
          </div>
          <h1
            style={{
              fontSize: title.length > 40 ? '48px' : '56px',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.3,
              margin: 0,
              wordBreak: 'keep-all',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
            }}>
            {title}
          </h1>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
            <span
              style={{
                fontSize: '36px',
                fontWeight: 800,
                color: '#a78bfa',
              }}>
              한눈IT
            </span>
            <span
              style={{
                fontSize: '18px',
                color: '#94a3b8',
              }}>
              국내, 해외의 IT 최신 아티클을 한눈에
            </span>
          </div>
          <span
            style={{
              fontSize: '16px',
              color: '#64748b',
            }}>
            hanun-it.com
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const title = clamp(searchParams.get('title'), MAX_TITLE_LENGTH, '한눈IT');
  const source = clamp(searchParams.get('source'), MAX_SOURCE_LENGTH);
  const category = clamp(searchParams.get('category'), MAX_CATEGORY_LENGTH);

  try {
    // ImageResponse는 렌더 오류를 스트림 안에서 내므로, 여기서 다 만들어(arrayBuffer) 본 뒤 응답한다.
    const body = await renderOgImage(title, source, category).arrayBuffer();
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': OG_CACHE_CONTROL,
      },
    });
  } catch (error) {
    console.error('OG 이미지 생성 실패:', error);
    // 실패 응답에는 캐시를 하지 않는다(일시 장애 이미지가 CDN에 오래 남지 않도록).
    return new Response('Failed to generate OG image', {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
