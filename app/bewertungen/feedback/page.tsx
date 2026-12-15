import { reviewScore, uuidPattern } from '../../../lib/reviews';
import GoogleReviewLink from '../GoogleReviewLink';
import FeedbackForm from './FeedbackForm';

export default async function FeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ einladung?: string; sterne?: string }>;
}) {
  const { einladung, sterne } = await searchParams;
  const score = reviewScore(sterne);
  const token = einladung && uuidPattern.test(einladung) ? einladung : undefined;

  return (
    <section className="review-card">
      <h1>Wie war Ihr Solarprojekt mit SOLAVOL?</h1>
      <p>Vom ersten Gespräch bis zur Inbetriebnahme. Wir freuen uns über Ihre ehrliche Rückmeldung.</p>
      <GoogleReviewLink />
      <div className="review-private">
        <h2>{score !== null && score < 4 ? 'Was können wir für Sie klären?' : 'Feedback direkt an SOLAVOL'}</h2>
        <p>{score !== null && score < 4
          ? 'Wenn bei Ihrem Projekt etwas offen geblieben ist, erzählen Sie uns bitte, was passiert ist.'
          : 'Was ist Ihnen in Erinnerung geblieben? Wir freuen uns über Ihre Anregungen.'}</p>
        <FeedbackForm token={token} score={score} />
      </div>
    </section>
  );
}
