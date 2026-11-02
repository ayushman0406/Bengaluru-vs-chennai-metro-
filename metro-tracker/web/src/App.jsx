import { useEffect } from 'react';
import Nav from './components/Nav.jsx';
import MetroStage from './components/MetroStage.jsx';
import Versus from './components/Versus.jsx';
import Hero from './sections/Hero.jsx';
import Intro from './sections/Intro.jsx';
import Ride from './sections/Ride.jsx';
import Flips from './sections/Flips.jsx';
import Timetables from './sections/Timetables.jsx';
import Deadlines from './sections/Deadlines.jsx';
import Pipeline from './sections/Pipeline.jsx';
import Method from './sections/Method.jsx';
import Footer from './sections/Footer.jsx';
import { startSmoothScroll } from './lib/smoothScroll.js';

// Development only: /?still=<name> shows the train alone, for capturing stills.
const STILL = import.meta.env.DEV && new URLSearchParams(window.location.search).has('still');

export default function App() {
  useEffect(() => (STILL ? undefined : startSmoothScroll()), []);
  if (STILL) return <MetroStage />;

  return (
    <div className="relative">
      <a href="#main" className="button sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">
        Skip to content
      </a>
      {/* The VS sits under the train's canvas, so the train crosses in front of it. */}
      <Versus />
      <MetroStage />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero />
        <Intro />
        <Ride />
        <Flips />
        <Timetables />
        <Deadlines />
        <Pipeline />
        <Method />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}
