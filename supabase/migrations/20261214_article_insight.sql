-- 한눈 해설: AI 요약과 함께 만드는 키워드·난이도·추천 대상
-- 형식: {"keywords": ["..."], "level": "입문|중급|고급", "audience": "..."}
ALTER TABLE articles ADD COLUMN IF NOT EXISTS insight jsonb;

COMMENT ON COLUMN articles.insight IS '한눈 해설(Gemini): keywords[], level(입문/중급/고급), audience';
