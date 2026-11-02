import { CITIES, SCORE } from '../data/overview.js';
import { CHECKED, MEASURES_CAP } from '../data/race.js';

/* One row of the scoreboard: the city's name at the left margin, its score at
   the right, both rising from behind their own baseline on load. */
function Row({ code, score, second }) {
  return (
    <span className={`flex items-baseline justify-between gap-6 ${code === 'BLR' ? 'text-blr' : 'text-maa'}`}>
      <span className={`mask rise-on-load ${second ? 'second' : ''}`}>
        <span>{CITIES[code].name}</span>
      </span>
      <span className={`mask rise-on-load ${second ? 'second' : ''}`}>
        <span>{score}</span>
      </span>
    </span>
  );
}

/* The first screen is the scoreboard. The two cities sit at the top and the
   foot of the screen, and the train runs between them. */
export default function Hero() {
  return (
    <section id="top" aria-labelledby="race-title" className="page-x relative flex h-[100svh] min-h-[560px] flex-col pb-[4svh] pt-[calc(var(--bar)+3svh)]">
      <h1 id="race-title" className="t-display figures flex flex-1 flex-col justify-between">
        <Row code="BLR" score={SCORE.blr} />
        <span className="sr-only"> versus </span>
        <Row code="MAA" score={SCORE.maa} second />
        <span className="sr-only">: the metro race</span>
      </h1>
      <div className="fade-on-load mt-[4svh] flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <p className="t-lead max-w-[46ch]">
          {MEASURES_CAP} measures of who builds faster, keeps to time and spends less. Figures checked {CHECKED}; the train is an illustrative 3D model.
        </p>
        <a href="#rounds" className="button shrink-0">
          See the rounds
        </a>
      </div>
    </section>
  );
}
