import Nav from './components/Nav.jsx';
import Hero from './sections/Hero.jsx';
import CentralMetroStory from './sections/CentralMetroStory.jsx';
import Timeline from './sections/Timeline.jsx';
import Sources from './sections/Sources.jsx';

export default function App() {
  return (
    <>
      <a href="#scorecard" className="skip-link">
        Skip to scorecard
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <CentralMetroStory />
        <Timeline />
        <Sources />
      </main>
    </>
  );
}
