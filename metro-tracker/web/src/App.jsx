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
import NextStation from './components/NextStation.jsx';
import LineMap from './components/LineMap.jsx';
import RideHud from './components/RideHud.jsx';
import { useScrollVar } from './lib/useScrollVar.js';
import { startSmoothScroll } from './lib/smoothScroll.js';

// Recharts is the heaviest dependency and only the openings chart needs it.
const Timeline = lazy(() => import('./sections/Timeline.jsx'));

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
        <NextStation label="Cost" detail="Who kept closer to budget" />
        <Cost />
        <NextStation label="Delays" detail="How far each deadline slipped" />
        <Delays />
        <NextStation label="Corridors" detail="Every line, one table" />
        <Corridors />
        <NextStation label="Openings" detail="Who is actually laying track" />
        <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
          <Timeline />
        </Suspense>
        <NextStation label="Sources" detail="Where every number comes from" />
        <Sources />
        <Finale />
      </main>
    </div>
  );
}
