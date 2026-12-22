import { useEffect, useState } from 'react';
import { API_FOUND, newFigures } from '../data/live.js';
import { whileInView } from './watch.js';

const MINUTE = 60_000;

/** The day newer figures were checked, once the API has some; null until then, and always when the page has no API. */
export default function useNewFigures() {
  const [checked, setChecked] = useState(null);
  useEffect(() => {
    if (!API_FOUND) return undefined;
    const ask = async () => {
      const day = await newFigures();
      if (day) setChecked(day);
      return day;
    };
    return whileInView(ask, { every: 10 * MINUTE, atMost: MINUTE });
  }, []);
  return checked;
}
