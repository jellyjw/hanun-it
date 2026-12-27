// PGRST116: 조건에 맞는 행이 없음(.single()), 22P02: id가 uuid 형식이 아님. 둘 다 실제로 없는 기사다.
const NOT_FOUND_CODES = ['PGRST116', '22P02'];

type LookupResult = PromiseSettledResult<{ error: { code?: string; message: string } | null }>;

/** 조회 결과 중 "행이 없음"이 아닌 진짜 실패(타임아웃, DB 장애 등)가 있으면 그 메시지를, 없으면 null을 돌려준다. */
export function findLookupFailure(results: LookupResult[]): string | null {
  for (const result of results) {
    if (result.status === 'rejected') return String(result.reason);
    const { error } = result.value;
    if (error && !NOT_FOUND_CODES.includes(error.code ?? '')) return error.message || 'unknown error';
  }
  return null;
}
