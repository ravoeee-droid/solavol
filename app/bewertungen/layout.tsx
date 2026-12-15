import type { Metadata } from 'next';
import './reviews.css';

export const metadata: Metadata = {
  title: 'Ihre Erfahrung mit SOLAVOL',
  description: 'Bewerten Sie Ihr Solarprojekt oder geben Sie SOLAVOL direkt Rückmeldung.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function ReviewsLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="review-page">
      <div className="review-shell">
        <a className="review-brand" href="https://solavol.de" aria-label="Zur SOLAVOL-Website">
          <span aria-hidden="true">☀</span> SOLAVOL
        </a>
        {children}
        <footer className="review-footer">
          <span>SOLAVOL GmbH · Ortenberg</span>
          <a href="https://solavol.de/impressum.html">Impressum</a>
          <a href="https://solavol.de/datenschutzerklaerung.html">Datenschutz</a>
        </footer>
      </div>
    </main>
  );
}
