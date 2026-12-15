import { NextResponse } from 'next/server';
import { solavolEmail, uuidPattern } from '../../../../lib/reviews';
import { listColumns, reviewAccess, reviewEmailConfig, reviewsTable } from '../../../../lib/reviews-server';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function GET(request: Request) {
  const access = await reviewAccess(request);
  if (!access.database) return failure(access.error, access.status);

  const { data, error } = await access.database.from(reviewsTable)
    .select(listColumns).order('created_at', { ascending: false }).limit(100);
  if (error) return failure('Die Anfragen konnten nicht geladen werden.', 503);
  return NextResponse.json({ rows: data, emailReady: Boolean(reviewEmailConfig()) });
}

export async function POST(request: Request) {
  const access = await reviewAccess(request);
  if (!access.database) return failure(access.error, access.status);
  const config = reviewEmailConfig();
  if (!config) return failure('Der E-Mail-Versand ist noch nicht eingerichtet.', 503);

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const reference = typeof body?.reference === 'string' ? body.reference.trim().toLowerCase() : '';
  const scheduledFor = typeof body?.scheduledFor === 'string' ? new Date(body.scheduledFor) : null;
  const now = Date.now();
  const schedule = scheduledFor?.getTime();

  if (!name || name.length > 100 || !reference || reference.length > 100 ||
      !emailPattern.test(email) || email.length > 254 || body?.confirmed !== true ||
      (body?.scheduledFor != null && (!schedule || schedule <= now + 60_000 || schedule >= now + 30 * 86_400_000))) {
    return failure('Bitte Kundendaten, Bestätigung und gegebenenfalls einen gültigen Versandtermin angeben.', 400);
  }

  const when = scheduledFor?.toISOString() ?? null;
  const { database } = access;
  const { error: insertError } = await database.from(reviewsTable).upsert({
    project_reference: reference,
    customer_name: name,
    customer_email: email,
    scheduled_for: when,
  }, { onConflict: 'project_reference,customer_email', ignoreDuplicates: true });

  if (insertError) return failure('Die Anfrage konnte nicht gespeichert werden.', 503);
  const { data: entry, error: readError } = await database.from(reviewsTable)
    .select(listColumns).eq('project_reference', reference).eq('customer_email', email).single();

  if (readError || !entry) return failure('Die gespeicherte Anfrage konnte nicht geladen werden.', 503);
  if (entry.status === 'accepted') return NextResponse.json({ row: entry });
  if (entry.status !== 'pending' || entry.customer_name !== name || (entry.scheduled_for ? Date.parse(entry.scheduled_for) : null) !== (schedule ?? null) ||
      now - Date.parse(entry.created_at) >= 23 * 60 * 60 * 1000) {
    return failure('Für diese E-Mail und Projektnummer liegt bereits eine Anfrage vor. Bitte prüfen Sie den Verlauf.', 409);
  }

  config.url.searchParams.set('einladung', entry.id);
  const text = [
    `Guten Tag ${entry.customer_name},`,
    'vielen Dank, dass Sie sich bei Ihrem Solarprojekt für SOLAVOL entschieden haben.',
    'Wie haben Sie Ihr Projekt erlebt? Wenn Sie möchten, teilen Sie Ihre ehrliche Erfahrung auf Google oder geben Sie uns direkt Rückmeldung.',
    config.url.href,
    'Vielen Dank und sonnige Grüße\nIhr SOLAVOL-Team',
    `Für Rückfragen oder falls Sie keine weiteren Bewertungsanfragen erhalten möchten, antworten Sie gerne auf diese E-Mail.\nSOLAVOL GmbH · Eschbachstraße 7a · 77799 Ortenberg · ${solavolEmail}`,
  ].join('\n\n');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `solavol-review/${entry.id}`,
    },
    body: JSON.stringify({
      from: config.from,
      to: [entry.customer_email],
      reply_to: solavolEmail,
      subject: 'Wie war Ihr Solarprojekt mit SOLAVOL?',
      text,
      ...(when ? { scheduled_at: when } : {}),
    }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);

  if (!response?.ok) {
    return failure('Der Versanddienst hat die Anfrage noch nicht bestätigt. Prüfen Sie den Verlauf oder versuchen Sie es mit denselben Angaben erneut.', 502);
  }

  const result = await response.json().catch(() => null);
  if (typeof result?.id !== 'string' || !uuidPattern.test(result.id)) {
    return failure('Der Versanddienst hat keinen gültigen Nachweis zurückgegeben.', 502);
  }

  const { data: updated, error: updateError } = await database.from(reviewsTable)
    .update({ status: 'accepted', provider_id: result.id })
    .eq('id', entry.id).eq('status', 'pending').select(listColumns).maybeSingle();
  if (updateError || !updated) {
    const { data: saved } = await database.from(reviewsTable).select(listColumns)
      .eq('id', entry.id).eq('provider_id', result.id).maybeSingle();
    if (saved) return NextResponse.json({ row: saved });
    return failure('Die Versandbestätigung konnte nicht gespeichert werden. Bitte versuchen Sie es mit denselben Angaben erneut.', 503);
  }

  return NextResponse.json({ row: updated }, { status: 201 });
}

export async function PATCH(request: Request) {
  const access = await reviewAccess(request);
  if (!access.database) return failure(access.error, access.status);
  const config = reviewEmailConfig();
  if (!config) return failure('Der E-Mail-Versand ist noch nicht eingerichtet.', 503);
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== 'string' || !uuidPattern.test(body.id)) return failure('Ungültige Anfrage.', 400);

  const { database } = access;
  const { data: row, error } = await database.from(reviewsTable)
    .select('provider_id, scheduled_for, status').eq('id', body.id).maybeSingle();
  if (error) return failure('Die Anfrage konnte nicht geladen werden.', 503);
  if (!row || row.status !== 'accepted' || !row.provider_id || !row.scheduled_for ||
      Date.parse(row.scheduled_for) <= Date.now()) {
    return failure('Diese Anfrage kann nicht mehr storniert werden.', 409);
  }

  const response = await fetch(`https://api.resend.com/emails/${row.provider_id}/cancel`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.apiKey}` },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) return failure('Der Versanddienst hat die Stornierung nicht bestätigt.', 502);

  const { data: updated, error: updateError } = await database.from(reviewsTable)
    .update({ status: 'cancelled' }).eq('id', body.id).select(listColumns).single();
  if (updateError) return failure('Die Stornierung konnte nicht im Verlauf gespeichert werden.', 503);
  return NextResponse.json({ row: updated });
}
