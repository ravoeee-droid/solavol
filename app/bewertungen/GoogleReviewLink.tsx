import { googleReviewUrl } from '../../lib/reviews';

export default function GoogleReviewLink() {
  return (
    <a className="review-primary" href={googleReviewUrl} target="_blank" rel="noopener noreferrer">
      Auf Google bewerten <span aria-hidden="true">↗</span>
    </a>
  );
}
