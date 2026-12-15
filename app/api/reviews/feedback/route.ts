import { NextResponse } from 'next/server';
import { reviewScore, uuidPattern } from '../../../../lib/reviews';
import { reviewsDatabase, reviewsTable } from '../../../../lib/reviews-server';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = body?.token;
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const score = reviewScore(body?.score);
  if (typeof token !== 'string' || !uuidPattern.test(token) || message.length < 5 || message.length > 3000 ||
      (body?.score != null && score === null) || typeof body?.callback !== 'boolean') {
    return NextResponse.json({ error: 'invalid_feedback' }, { status: 400 });
  }

  const database = reviewsDatabase();
  if (!database) return NextResponse.json({ error: 'feedback_unavailable' }, { status: 503 });

  const now = new Date();
  const cutoff = now.getTime() - 90 * 24 * 60 * 60 * 1000;
  const { data: invitation, error: lookupError } = await database.from(reviewsTable)
    .select('status, created_at, scheduled_for, feedback_message, feedback_score, feedback_callback')
    .eq('id', token).maybeSingle();
  if (lookupError) return NextResponse.json({ error: 'feedback_unavailable' }, { status: 503 });
  const starts = Date.parse(invitation?.scheduled_for ?? invitation?.created_at ?? '');
  if (invitation?.status !== 'accepted' || !starts || starts < cutoff || starts > now.getTime()) {
    return NextResponse.json({ error: 'invitation_unavailable' }, { status: 404 });
  }

  // A repeated request with the same message can acknowledge a lost response.
  if (invitation.feedback_message !== null) {
    const same = invitation.feedback_message === message && invitation.feedback_score === score &&
      invitation.feedback_callback === body.callback;
    return NextResponse.json(same ? { ok: true } : { error: 'feedback_already_received' }, { status: same ? 200 : 409 });
  }

  const { data, error } = await database.from(reviewsTable).update({
    feedback_message: message,
    feedback_score: score,
    feedback_callback: body.callback,
    feedback_at: now.toISOString(),
  }).eq('id', token).eq('status', 'accepted').is('feedback_at', null).select('id').maybeSingle();

  if (error) return NextResponse.json({ error: 'feedback_unavailable' }, { status: 503 });
  if (!data) return NextResponse.json({ error: 'feedback_already_received' }, { status: 409 });
  return NextResponse.json({ ok: true });
}
