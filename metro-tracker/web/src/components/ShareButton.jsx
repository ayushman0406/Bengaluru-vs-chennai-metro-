import { useState } from 'react';
import { CITIES, SCORE } from '../data/overview.js';

/* Shares the scoreboard: the system share sheet where there is one, otherwise
   the link goes to the clipboard and the button says so. */
export default function ShareButton({ className = 'button', label = 'Share the scoreboard' }) {
  const [state, setState] = useState('idle');

  const share = async () => {
    const url = window.location.href.split('#')[0];
    const text = `${CITIES.BLR.name} ${SCORE.blr}, ${CITIES.MAA.name} ${SCORE.maa}: the metro race, scored on ${SCORE.rounds} measures.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setState('copied');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setState('failed');
    }
    window.setTimeout(() => setState('idle'), 2400);
  };

  return (
    <button type="button" onClick={share} className={className} aria-live="polite">
      {state === 'copied' ? 'Link copied' : state === 'failed' ? 'Copy failed' : label}
    </button>
  );
}
