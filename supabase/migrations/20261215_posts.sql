-- 한눈IT 블로그: 운영자가 직접 쓰는 글(마크다운). 회원 글쓰기는 아직 없다.
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  cover_image text,
  tags text[] NOT NULL DEFAULT '{}',
  series text,
  author_name text NOT NULL DEFAULT '한눈IT 에디터',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posts_published_idx ON posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS posts_series_idx ON posts (series) WHERE series IS NOT NULL;
CREATE INDEX IF NOT EXISTS posts_tags_idx ON posts USING gin (tags);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- 공개된 글만 누구나 읽을 수 있다. 작성·수정·삭제는 관리자 API가 서비스 키로만 한다(쓰기 정책 없음).
DROP POLICY IF EXISTS "Published posts are viewable by everyone" ON posts;
CREATE POLICY "Published posts are viewable by everyone"
  ON posts FOR SELECT
  USING (status = 'published');
