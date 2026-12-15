import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { publicReviewPath } from './reviews';

export const reviewsTable = 'solavol_review_invitations';

export function reviewsDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) : null;
}

export async function reviewAccess(request: Request) {
  const allowed = (process.env.SOLAVOL_REVIEW_ADMIN_EMAILS ?? '').split(',')
    .map((email) => email.trim().toLowerCase()).filter(Boolean);
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  const database = reviewsDatabase();
  if (!token) return { error: 'Bitte zuerst anmelden.', status: 401 } as const;
  if (!database || !allowed.length) return { error: 'Der Bewertungsbereich ist noch nicht verbunden.', status: 503 } as const;

  const { data, error } = await database.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (error || !data.user?.email_confirmed_at || !email || !allowed.includes(email)) {
    return { error: 'Dieses Konto ist für Bewertungsanfragen nicht freigegeben.', status: 403 } as const;
  }
  return { database } as const;
}

export function reviewEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.SOLAVOL_REVIEW_FROM_EMAIL;
  const base = process.env.SOLAVOL_REVIEW_PUBLIC_URL;
  if (!apiKey || !from || !base) return null;

  try {
    const url = new URL(publicReviewPath, base);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return { apiKey, from, url };
  } catch {
    return null;
  }
}

export const listColumns = 'id, customer_name, customer_email, project_reference, created_at, scheduled_for, status, feedback_score, feedback_message, feedback_callback, feedback_at';
