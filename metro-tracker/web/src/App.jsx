import { lazy, Suspense, useEffect } from 'react';
import Nav from './components/Nav.jsx';
import MetroStage from './components/MetroStage.jsx';
import Hero from './sections/Hero.jsx';
import CentralMetroStory from './sections/CentralMetroStory.jsx';
import Cost from './sections/Cost.jsx';
import Delays from './sections/Delays.jsx';
import Corridors from './sections/Corridors.jsx';
import Sources from './sections/Sources.jsx';
import Finale from './sections/Finale.jsx';
import Chapter from './components/Chapter.jsx';
import { STAGES } from './data/stages.js';
import LineMap from './components/LineMap.jsx';
import RideHud from './components/RideHud.jsx';
import { useScrollVar } from './lib/useScrollVar.js';
import { startSmoothScroll } from './lib/smoothScroll.js';

// Recharts is the heaviest dependency and only the openings chart needs it.
const Timeline = lazy(() => import('./sections/Timeline.jsx'));

// Each chapter's four figures arrive a different way.
const ENTER = {
  cost: ['slide', 'swing', 'blur', 'skew'],
  delays: ['swing', 'skew', 'stretch', 'slide'],
  corridors: ['wipe', 'blur', 'slide', 'swing'],
  timeline: ['skew', 'stretch', 'swing', 'wipe'],
  sources: ['blur', 'slide', 'wipe', 'stretch'],
};

export default function App() {
  useScrollVar();
  useEffect(() => startSmoothScroll(), []);

  return (
    <div className="relative min-h-screen">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <MetroStage />
      <Nav />
      <LineMap />
      <RideHud />

      <main id="main" className="relative z-10">
        <Hero />
        <CentralMetroStory />
        <Chapter id="cost" stage={STAGES.cost} enter={ENTER.cost} title="converge">
          <Cost />
        </Chapter>
        <Chapter id="delays" stage={STAGES.delays} enter={ENTER.delays} title="zip">
          <Delays />
        </Chapter>
        <Chapter id="corridors" stage={STAGES.corridors} enter={ENTER.corridors} title="left">
          <Corridors />
        </Chapter>
        <Chapter id="timeline" stage={STAGES.timeline} enter={ENTER.timeline} title="right">
          <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
            <Timeline />
          </Suspense>
        </Chapter>
        <Chapter id="sources" stage={STAGES.sources} enter={ENTER.sources} title="scatter">
          <Sources />
        </Chapter>
        <Finale />
      </main>
    </div>
  );
}
