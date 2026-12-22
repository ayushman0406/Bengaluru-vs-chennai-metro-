import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { OVERVIEW_PATH, config } from './config.js';
import { openDb } from './db/index.js';
import { isMain } from './lib/cli.js';
import { timestampLabel } from './lib/dates.js';
import { lastReads, overview, review } from './lib/query.js';
import { bringUpToDate } from './ready.js';
import { decide } from './seed/accept.js';
import { KEPT_FILE, readKept, seedFrom, writeSeed } from './seed/generate.js';

/* npm run review: what the sources say that the page does not, and a person's decision about each one.
   Accepting a difference writes it into overview.js; keeping the page's figure is written down with a
   reason. Nothing else changes a figure. */

const usage = (id) => [
  `  npm run review -- accept ${id}`,
  '      writes it into the page, with every figure that follows from it',
  `  npm run review -- accept ${id}=<date or figure> --source <address>`,
  '      writes what you found instead, and where you found it',
  `  npm run review -- keep ${id} --why "<reason>"`,
  '      leaves the page as it is, and does not ask again until the source changes',
  '  Several names can follow accept or keep.',
];

function effect({ network }) {
  if (!network) return null;
  const moves = [network.km && `from ${network.km[0]} to ${network.km[1]} km`, network.stations && `from ${network.stations[0] ?? 'an unknown number'} to ${network.stations[1]} stations`].filter(Boolean);
  return moves.length ? `Accepting it also takes the network ${moves.join(' and ')}.` : 'The source has not changed its network total, so accepting it leaves the total here as it is.';
}

function list(db, print) {
  const read = lastReads(db).at(-1);
  if (!read) return print('The sources have not been read yet. `npm run scrape` reads them.');
  const waiting = review(db);
  const when = `The sources were last read on ${timestampLabel(read)}.`;
  if (!waiting.length) return print(`Nothing is waiting. ${when}`);
  print(`${when} ${waiting.length === 1 ? 'One difference is' : `${waiting.length} differences are`} waiting for a decision.`);
  for (const f of waiting) for (const line of ['', f.id, `  ${f.text}`, effect(f) && `  ${effect(f)}`, `  ${f.url}`]) if (line !== null) print(line);
  for (const line of ['', 'Check each one against a second source, then:', ...usage(waiting[0].id)]) print(line);
}

// These follow from a decision but say nothing to the person who made it.
const HOUSEKEEPING = /^(?:SOURCES|NEXT_ROUND|RULES|SCRAPED_LABEL|UPDATED_LABEL)\b/;

function report(changes, print) {
  const shown = changes.filter((c) => !HOUSEKEEPING.test(c.path));
  const width = Math.max(...shown.map((c) => c.path.length));
  const short = (v) => typeof v !== 'object' && String(v).length <= 40;
  const words = (v) => (v === null ? 'not known' : v);
  for (const { path, from, to } of shown) {
    print(`  ${path.padEnd(width)}  ${(from === null || short(from)) && (to === null || short(to)) ? `${words(from)} → ${words(to)}` : 'rewritten'}`);
  }
}

/** Runs one command; `files` reads and saves the curated files. Resolves to the exit code. */
export async function run(words, { db, files, print }) {
  try {
    const { values, positionals } = parseArgs({ args: words, allowPositionals: true, options: { why: { type: 'string' }, source: { type: 'string' } } });
    const [verb, ...names] = positionals;
    if (!verb) {
      list(db, print);
      return 0;
    }
    if (verb !== 'accept' && verb !== 'keep') throw new Error(`"${verb}" is not something it can do: accept a difference, or keep the page as it is.`);
    if (!names.length) throw new Error(`Name at least one difference to ${verb}. \`npm run review\` lists them.`);

    const score = () => Object.values(overview(db).SCORE).slice(0, 2).join('–');
    const before = score();
    const next = await decide({ db, ...files.read(), [verb]: names, ...values });
    await files.save({ text: next.text, kept: next.kept });
    await bringUpToDate(db, () => seedFrom(next.text, next.kept));

    if (next.changes.length) {
      print('Written to overview.js:');
      report(next.changes, print);
      print(`The score ${score() === before ? `stays ${before}` : `moves from ${before} to ${score()}`}.`);
    } else {
      print('Written down. The page stays as it is.');
    }
    print(next.waiting.length ? `${next.waiting.length} still waiting: ${next.waiting.map((f) => f.id).join(', ')}.` : 'Nothing else is waiting.');
    return 0;
  } catch (err) {
    print(err.message);
    return 1;
  }
}

const onDisk = {
  read() {
    if (!existsSync(OVERVIEW_PATH)) throw new Error(`There is no ${OVERVIEW_PATH} to write to.`);
    return { text: readFileSync(OVERVIEW_PATH, 'utf8'), kept: readKept() };
  },
  async save({ text, kept }) {
    const seed = await seedFrom(text, kept); // throws before anything is written if the page would not load
    writeFileSync(OVERVIEW_PATH, text);
    writeFileSync(KEPT_FILE, `${JSON.stringify(kept, null, 2)}\n`);
    writeSeed(seed);
  },
};

if (isMain(import.meta.url)) {
  const db = openDb(config.dbPath);
  const { problem } = await bringUpToDate(db);
  if (problem) console.warn(problem);
  process.exitCode = await run(process.argv.slice(2), { db, files: onDisk, print: (line = '') => console.log(line) });
  db.close();
}
