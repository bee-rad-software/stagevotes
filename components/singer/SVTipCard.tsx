import { Heart } from 'lucide-react';
import styles from './SVTipCard.module.css';

type Props = {
  tipsEnabled: boolean;
  prominent?: boolean;
  venmoUrl?: string | null;
  cashappUrl?: string | null;
  applePayUrl?: string | null;
};

export default function SVTipCard({
  tipsEnabled,
  prominent = false,
  venmoUrl,
  cashappUrl,
  applePayUrl,
}: Props) {
  if (!tipsEnabled || (!venmoUrl && !cashappUrl && !applePayUrl)) {
    return null;
  }

  return (
    <section className={prominent ? styles.prominent : "sv-tip-card"} aria-label="Tip your host">
      <Heart size={28} aria-hidden="true" />

      <div>
        <div className="sv-mobile-kicker">Love the show?</div>
        <h2>Tip your host</h2>
        <p>Support the person keeping the music going tonight.</p>
      </div>

      <div className={prominent ? styles.links : "sv-tip-row"}>
        {venmoUrl && (
          <a href={venmoUrl} className={prominent ? undefined : styles.standardLink} target="_blank" rel="noopener noreferrer">
            Venmo
          </a>
        )}

        {cashappUrl && (
          <a href={cashappUrl} className={prominent ? undefined : styles.standardLink} target="_blank" rel="noopener noreferrer">
            Cash App
          </a>
        )}

        {applePayUrl && (
          <a href={applePayUrl} className={prominent ? undefined : styles.standardLink} target="_blank" rel="noopener noreferrer">
            Apple Pay
          </a>
        )}
      </div>
    </section>
  );
}