import { previousRun } from './cron.js';
import { sourceHistory } from './lib/query.js';

/* Keeps the readings fresh on a machine that is not always awake or online. Once a minute it asks
   which sources have not been tried since the schedule last came round, so a laptop that slept
   through 03:15 reads them when it wakes. A source that could not be reached is tried again after
   15 minutes, then 30, then an hour, and so on up to every 6 hours. */

const MINUTE = 60_000;
const retryAfter = (failures) => Math.min(360, 15 * 2 ** (failures - 1)) * MINUTE;

/**
 * What to read now, or null when nothing is due.
 * @param sources [{ id, triedAt, status, failures }], failures being how many times in a row it has failed
 * @returns { trigger: 'cron' | 'catch-up' | 'retry', only: [source ids] } | null
 */
export function dueSources({ schedule, now, sources }) {
  const scheduled = previousRun(schedule, now);
  const behind = sources.filter((s) => !s.triedAt || (scheduled && Date.parse(s.triedAt) < scheduled.getTime()));
  if (behind.length) return { trigger: scheduled && now - scheduled < 2 * MINUTE ? 'cron' : 'catch-up', only: behind.map((s) => s.id) };
  const failed = sources.filter((s) => s.status === 'error' && now - Date.parse(s.triedAt) >= retryAfter(s.failures));
  return failed.length ? { trigger: 'retry', only: failed.map((s) => s.id) } : null;
}

/** check() reads whatever is due and resolves to that pass's outcome, or to null when nothing was. */
export function createRefresher({ db, schedule, scrape, now = () => new Date() }) {
  let running = false;
  return {
    async check() {
      if (running) return null;
      const due = dueSources({ schedule, now: now(), sources: sourceHistory(db) });
      if (!due) return null;
      running = true;
      try {
        return await scrape(due);
      } finally {
        running = false;
      }
    },
  };
}
