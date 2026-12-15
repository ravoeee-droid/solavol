'use client';

import { useState, type FormEvent } from 'react';
import { solavolEmail } from '../../../lib/reviews';

export default function FeedbackForm({ token, score }: { token?: string; score: number | null }) {
  const [message, setMessage] = useState('');
  const [callback, setCallback] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const mailto = `mailto:${solavolEmail}?subject=${encodeURIComponent('Feedback zu meinem SOLAVOL-Projekt')}&body=${encodeURIComponent(
    [score ? `Bewertung: ${score}/5` : '', message.trim(), callback ? 'Bitte melden Sie sich bei mir.' : ''].filter(Boolean).join('\n\n')
  )}`;

  if (status === 'sent') return <p role="status">Vielen Dank. Ihre Rückmeldung ist beim SOLAVOL-Team eingegangen.</p>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      window.location.href = mailto;
      return;
    }

    setStatus('sending');
    try {
      const response = await fetch('/api/reviews/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, score, message, callback }),
      });
      setStatus(response.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form className="review-form" onSubmit={submit}>
      {score && <p className="review-score">Ihre Einschätzung · {score} von 5 Sternen</p>}
      <label htmlFor="review-message">Ihre Rückmeldung</label>
      <textarea id="review-message" name="message" required minLength={5} maxLength={3000} rows={4} value={message} onChange={(event) => setMessage(event.target.value)} />
      <label className="review-checkbox">
        <input type="checkbox" checked={callback} onChange={(event) => setCallback(event.target.checked)} />
        Bitte kontaktieren Sie mich zu meinem Feedback.
      </label>
      {token && <p className="review-note">Ihre Nachricht und Ihre Angaben zur Einladung werden dem SOLAVOL-Team zur Bearbeitung angezeigt.</p>}
      <button className="review-secondary" disabled={status === 'sending' || message.trim().length < 5}>
        {status === 'sending' ? 'Wird gespeichert …' : token ? 'Privates Feedback senden' : 'Im E-Mail-Programm öffnen'}
      </button>
      {status === 'error' && <p role="alert">Ihre Rückmeldung konnte gerade nicht gespeichert werden. <a href={mailto}>Per E-Mail senden</a></p>}
    </form>
  );
}
