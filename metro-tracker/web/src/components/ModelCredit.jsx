import { useEffect, useState } from 'react';
import { MODEL_EVENT, live } from '../three/live.js';

/* Caption for the 3D trains, with attribution when a downloaded model is in use. */
export default function ModelCredit({ className = '' }) {
  const [credit, setCredit] = useState(() => live.credit ?? null);

  useEffect(() => {
    const on = (e) => setCredit(e.detail);
    window.addEventListener(MODEL_EVENT, on);
    return () => window.removeEventListener(MODEL_EVENT, on);
  }, []);

  return (
    <p className={className}>
      Illustrative 3D models. Not BMRCL or CMRL trains.
      {credit?.author && (
        <>
          {' '}
          Model{credit.title ? ` "${credit.title}"` : ''} by{' '}
          {credit.url ? (
            <a href={credit.url} className="underline" target="_blank" rel="noreferrer">
              {credit.author}
            </a>
          ) : (
            credit.author
          )}
          {credit.license ? `, ${credit.license}` : ''}.
        </>
      )}
    </p>
  );
}
