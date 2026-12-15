'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { publicReviewPath } from '../../lib/reviews';
import { supabase } from '../../lib/supabase-browser';
import './review-center.css';

type Invitation = {
  id: string;
  customer_name: string;
  customer_email: string;
  project_reference: string;
  created_at: string;
  scheduled_for: string | null;
  status: 'pending' | 'accepted' | 'cancelled';
  feedback_score: number | null;
  feedback_message: string | null;
  feedback_callback: boolean;
  feedback_at: string | null;
};

const blank = { name: '', email: '', reference: '', scheduledFor: '', confirmed: false };
const formatter = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' });

function invitationLabel(row: Invitation) {
  if (row.status === 'pending') return 'Versand unbestätigt';
  if (row.status === 'cancelled') return 'Storniert';
  if (!row.scheduled_for) return 'Vom Versanddienst angenommen';
  return Date.parse(row.scheduled_for) > Date.now() ? 'Geplant' : 'Versandtermin erreicht';
}

async function invitationsRequest<T>(options?: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Bitte zuerst anmelden.');
  const response = await fetch('/api/reviews/invitations', {
    ...options,
    headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

export default function ReviewCenter() {
  const [form, setForm] = useState(blank);
  const [rows, setRows] = useState<Invitation[]>([]);
  const [emailReady, setEmailReady] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const result = await invitationsRequest<{ rows: Invitation[]; emailReady: boolean }>();
      setRows(result.rows);
      setEmailReady(result.emailReady);
      setAccessError('');
    } catch (error) {
      setAccessError(error instanceof Error ? error.message : 'Die Anfragen konnten nicht geladen werden.');
      setEmailReady(false);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    setProblem('');
    try {
      const { row } = await invitationsRequest<{ row: Invitation }>({
        method: 'POST',
        body: JSON.stringify({
          ...form,
          scheduledFor: form.scheduledFor ? new Date(form.scheduledFor).toISOString() : null,
        }),
      });
      setNotice(row.scheduled_for ? `E-Mail eingeplant für ${formatter.format(new Date(row.scheduled_for))} Uhr (Deutschland).` : 'Der Versanddienst hat die E-Mail angenommen.');
      setForm(blank);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Die Anfrage konnte nicht verarbeitet werden.');
    } finally {
      await load();
      setBusy(false);
    }
  }

  async function cancel(row: Invitation) {
    setBusy(true);
    setNotice('');
    setProblem('');
    try {
      await invitationsRequest({ method: 'PATCH', body: JSON.stringify({ id: row.id }) });
      setNotice('Der geplante Versand wurde storniert.');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Die Anfrage konnte nicht storniert werden.');
    } finally {
      await load();
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(publicReviewPath, window.location.origin).href);
      setNotice('Kundenlink kopiert.');
      setProblem('');
    } catch {
      setProblem('Der Link konnte nicht kopiert werden. Öffnen Sie die Bewertungsseite und kopieren Sie die Adresse.');
    }
  }

  return (
    <div className="sx-two sol-review-center">
      <section className="sx-card">
        <h2>Bewertung anfragen</h2>
        <p className="sx-shortcopy">Schicken Sie nach der Projektabnahme einmalig eine Einladung an Ihren Kunden. Bei einem Versandtermin geht sie automatisch raus.</p>
        <div className="sol-review-actions">
          <a className="sx-outline" href={publicReviewPath} target="_blank" rel="noreferrer">Bewertungsseite öffnen ↗</a>
          <button className="sx-outline" type="button" onClick={copyLink}>Kundenlink kopieren</button>
        </div>
        {accessError && <p className="sx-shortcopy" role="status">{accessError} <a href="/login">Zur Anmeldung</a></p>}
        {!loading && !accessError && !emailReady && <p className="sx-shortcopy" role="status">Der E-Mail-Versand ist noch nicht verbunden.</p>}
        <form onSubmit={submit}>
          <fieldset disabled={busy || !emailReady}>
            <label className="sx-field">Projektnummer<input required maxLength={100} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></label>
            <label className="sx-field">Kundenname<input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="sx-field">E-Mail-Adresse<input required type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="sx-field">Versandtermin (optional, Gerätezeit)<input type="datetime-local" value={form.scheduledFor} onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })} /></label>
            <label className="sol-review-confirm">
              <input type="checkbox" required checked={form.confirmed} onChange={(e) => setForm({ ...form, confirmed: e.target.checked })} />
              Das Projekt ist abgeschlossen und die Kontaktaufnahme per E-Mail ist für diese Anfrage freigegeben.
            </label>
            <button className="sx-primary" disabled={!form.confirmed}>
              {busy ? 'Bitte warten …' : form.scheduledFor ? 'Bewertungsanfrage planen' : 'Bewertungsanfrage senden'}
            </button>
          </fieldset>
        </form>
        {notice && <p role="status" className="sol-review-notice">{notice}</p>}
        {problem && <p role="alert" className="sol-review-problem">{problem}</p>}
      </section>
      <section className="sx-card">
        <div className="sol-review-header">
          <h2>Anfragen und privates Feedback</h2>
          <button className="sx-outline" disabled={loading || busy} type="button" onClick={() => void load()}>Aktualisieren</button>
        </div>
        {loading && <p className="sx-shortcopy" role="status">Anfragen werden geladen …</p>}
        {!loading && !accessError && rows.length === 0 && <p className="sx-shortcopy">Es wurden noch keine Anfragen erstellt.</p>}
        {rows.length > 0 && <ul className="sol-review-history">
          {rows.map((row) => (
            <li key={row.id}>
              <strong>{row.customer_name}</strong>
              <small>{row.customer_email} · Projekt {row.project_reference}</small>
              <span>{invitationLabel(row)}{row.scheduled_for && ` · ${formatter.format(new Date(row.scheduled_for))} Uhr`}</span>
              {row.status === 'accepted' && row.scheduled_for && Date.parse(row.scheduled_for) > Date.now() &&
                <button type="button" className="sx-outline" disabled={busy} onClick={() => void cancel(row)}>Versand stornieren</button>}
              {row.feedback_message && <div className="sol-review-feedback">
                <b>{row.feedback_score ? `${row.feedback_score}/5 Sterne · Privates Feedback` : 'Privates Feedback'}</b>
                <p>{row.feedback_message}</p>
                {row.feedback_callback && <a href={`mailto:${row.customer_email}`}>Kontakt gewünscht · antworten</a>}
              </div>}
            </li>
          ))}
        </ul>}
      </section>
    </div>
  );
}
