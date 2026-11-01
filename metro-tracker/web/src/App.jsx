import { lazy, Suspense } from 'react';
import Nav from './components/Nav.jsx';
import GlobalMetroCanvas from './components/GlobalMetroCanvas.jsx';
import Hero from './sections/Hero.jsx';
import CentralMetroStory from './sections/CentralMetroStory.jsx';
import Cost from './sections/Cost.jsx';
import Delays from './sections/Delays.jsx';
import Corridors from './sections/Corridors.jsx';
import Sources from './sections/Sources.jsx';
import { useScrollVar } from './lib/useScrollVar.js';

// Recharts is the heaviest dependency and only the openings chart needs it.
const Timeline = lazy(() => import('./sections/Timeline.jsx'));

export default function App() {
  useScrollVar();

  return (
    <div className="relative min-h-screen">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <GlobalMetroCanvas />
      <Nav />

      <main id="main" className="relative z-10">
        <Hero />
        <CentralMetroStory />
        <Cost />
        <Delays />
        <Corridors />
        <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
          <Timeline />
        </Suspense>
        <Sources />
      </main>
    </div>
  );
}
