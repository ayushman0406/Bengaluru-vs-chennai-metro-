/* A robots.txt reader following RFC 9309: rules come from the groups naming our product token
   (or from the "*" groups when none does), the longest matching pattern wins, Allow wins a tie,
   and patterns may use "*" and a trailing "$". */

const encodePattern = (pattern) => pattern.replace(/[^\x21-\x7e]+/gu, (s) => encodeURIComponent(s));
const escapeRegExp = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

export function parseRobots(text) {
  const groups = [];
  let group = null;
  let readingAgents = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (!readingAgents) {
        group = { agents: [], rules: [], crawlDelay: null };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
      readingAgents = true;
      continue;
    }
    readingAgents = false;
    if (!group) continue;
    if (key === 'allow' || key === 'disallow') {
      // An empty Disallow allows everything, so it adds no rule.
      if (value) group.rules.push({ allow: key === 'allow', pattern: encodePattern(value) });
    } else if (key === 'crawl-delay') {
      const seconds = Number(value);
      if (Number.isFinite(seconds) && seconds >= 0) group.crawlDelay = seconds;
    }
  }
  return groups;
}

function matches(pattern, path) {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  return new RegExp(`^${body.split('*').map(escapeRegExp).join('.*')}${anchored ? '$' : ''}`).test(path);
}

/** Productised user agent ("metro-tracker/1.0 (...)") → "metro-tracker". */
export const productToken = (userAgent) => String(userAgent).split(/[\s/]/)[0].toLowerCase();

/**
 * Whether `pathWithQuery` may be fetched by `token` under the parsed groups.
 * Returns { allowed, rule, crawlDelay }, where rule is the winning "Allow: …" or "Disallow: …" line.
 */
export function robotsVerdict(groups, token, pathWithQuery) {
  const t = token.toLowerCase();
  let chosen = groups.filter((g) => g.agents.includes(t));
  if (!chosen.length) chosen = groups.filter((g) => g.agents.includes('*'));
  const rules = chosen.flatMap((g) => g.rules);
  const crawlDelay = chosen.map((g) => g.crawlDelay).find((d) => d !== null) ?? null;

  let best = null;
  for (const rule of rules) {
    if (!matches(rule.pattern, pathWithQuery)) continue;
    const longer = !best || rule.pattern.length > best.pattern.length;
    const tieAllow = best && rule.pattern.length === best.pattern.length && rule.allow && !best.allow;
    if (longer || tieAllow) best = rule;
  }
  if (!best) return { allowed: true, rule: null, crawlDelay };
  return { allowed: best.allow, rule: `${best.allow ? 'Allow' : 'Disallow'}: ${best.pattern}`, crawlDelay };
}
