export const publicReviewPath = '/bewertungen';

export const googleReviewUrl =
  'https://search.google.com/local/writereview?placeid=ChIJwS_slVjTlkcRD2vn5BQEcLA';

export const solavolEmail = 'info@solavol.de';

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function reviewScore(value: unknown): number | null {
  const score = typeof value === 'string' && /^[1-5]$/.test(value) ? Number(value) : value;
  return typeof score === 'number' && Number.isInteger(score) && score >= 1 && score <= 5
    ? score
    : null;
}

export function feedbackPath(token?: string, score?: number | null) {
  const query = new URLSearchParams();
  if (token && uuidPattern.test(token)) query.set('einladung', token);
  if (score) query.set('sterne', String(score));
  return query.size ? `${publicReviewPath}/feedback?${query}` : `${publicReviewPath}/feedback`;
}
