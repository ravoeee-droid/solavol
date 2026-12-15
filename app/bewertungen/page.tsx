import { feedbackPath } from '../../lib/reviews';
import GoogleReviewLink from './GoogleReviewLink';

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ einladung?: string }>;
}) {
  const { einladung } = await searchParams;
  return (
    <section className="review-card">
      <h1>Wie war Ihr Solarprojekt mit SOLAVOL?</h1>
      <p>Vom ersten Gespräch bis zur Inbetriebnahme. Wir freuen uns über Ihre ehrliche Rückmeldung.</p>
      <GoogleReviewLink />
      <div className="review-private">
        <h2>Feedback direkt an SOLAVOL</h2>
        <p>Wählen Sie bei Bedarf eine Sternezahl und sagen Sie uns, was gut lief oder wo Sie noch unsere Hilfe brauchen.</p>
        <div className="review-stars" aria-label="Sterne für Ihr privates Feedback">
          {[1, 2, 3, 4, 5].map((score) => (
            <a href={feedbackPath(einladung, score)} key={score} aria-label={`${score} ${score === 1 ? 'Stern' : 'Sterne'} – privates Feedback`}>
              <span aria-hidden="true">★</span><small>{score}</small>
            </a>
          ))}
        </div>
        <a className="review-text-link" href={feedbackPath(einladung)}>Feedback ohne Sterne schreiben</a>
      </div>
    </section>
  );
}
