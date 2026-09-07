import { useState } from 'react';
import Nav from './components/Nav.jsx';
import Hero from './sections/Hero.jsx';
import CentralMetroStory from './sections/CentralMetroStory.jsx';
import Timeline from './sections/Timeline.jsx';
import Sources from './sections/Sources.jsx';
import GlobalMetroCanvas from './components/GlobalMetroCanvas.jsx';

export default function App() {
  const [metroArrived, setMetroArrived] = useState(false);

  return (
    <div className="relative min-h-screen bg-transparent selection:bg-blue-100 selection:text-blue-900">
      <a href="#scorecard" className="skip-link">
        Skip to scorecard
      </a>

      {/* The Global Interactive 3D Metro Centerpiece (Always Visible, Moves on Scroll) */}
      <GlobalMetroCanvas onArrivalComplete={() => setMetroArrived(true)} />

      {/* Navigation Bar */}
      <Nav />

      {/* Foreground Transparent Content Layers Mounted On Top of the Metro */}
      <main id="main" className="relative z-10 pointer-events-auto">
        <Hero metroArrived={metroArrived} />
        <CentralMetroStory />
        <Timeline />
        <Sources />
      </main>
    </div>
  );
}
