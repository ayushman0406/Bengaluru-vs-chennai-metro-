import { useEffect } from 'react';
import Nav from './components/Nav.jsx';
import MetroStage from './components/MetroStage.jsx';
import LineMap from './components/LineMap.jsx';
import RideHud from './components/RideHud.jsx';
import Hero from './sections/Hero.jsx';
import Ride from './sections/Ride.jsx';
import Finale from './sections/Finale.jsx';
import DataRoom from './sections/DataRoom.jsx';
import { useScrollVar } from './lib/useScrollVar.js';
import { startSmoothScroll } from './lib/smoothScroll.js';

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
        <Ride />
        <Finale />
        <DataRoom />
      </main>
    </div>
  );
}
