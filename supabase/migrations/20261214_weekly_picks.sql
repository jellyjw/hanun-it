-- 이번 주 한눈 픽: 운영자가 매주 글을 골라 추천 이유를 직접 쓰는 큐레이션
-- items 형식: [{"article_id": "<articles.id>", "comment": "추천 이유"}]
CREATE TABLE IF NOT EXISTS weekly_picks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  intro text NOT NULL DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS weekly_picks_published_idx ON weekly_picks (status, published_at DESC);

ALTER TABLE weekly_picks ENABLE ROW LEVEL SECURITY;

-- 공개된 픽만 누구나 읽을 수 있다. 작성·수정은 관리자 API가 서비스 키로만 한다(쓰기 정책 없음).
DROP POLICY IF EXISTS "Published picks are viewable by everyone" ON weekly_picks;
CREATE POLICY "Published picks are viewable by everyone"
  ON weekly_picks FOR SELECT
  USING (status = 'published');
