import { useEffect, useRef, useState } from 'react';
import { announceModel, live } from '../three/live.js';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/* Fixed 3D metro behind the story. Three.js and the choreography load after
   first paint, so the hero text and score never wait on WebGL. If WebGL is
   unavailable the page simply has no train; every figure is still in the DOM. */
export default function MetroStage() {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasWebGL()) return undefined;
    let cleanup = () => {};
    let cancelled = false;

    Promise.all([import('../three/MetroScene.js'), import('../three/choreography.js')]).then(
      ([{ default: MetroScene }, { choreograph }]) => {
        if (cancelled || !canvasRef.current) return;
        const scene = new MetroScene(canvasRef.current, { reflective: window.matchMedia('(min-width: 1024px)').matches });
        live.scene = scene;
        if (import.meta.env.DEV) window.__metro = scene;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const stop = choreograph(scene, { reduced });

        const onResize = () => scene.resize();
        window.addEventListener('resize', onResize);
        const themeObserver = new MutationObserver(() =>
          scene.setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'),
        );
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        // Theme change may still be mid-transition when the attribute flips; re-read once it settles.
        const onTransitionEnd = (e) => {
          if (e.target === document.body) scene.setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
        };
        document.body.addEventListener('transitionend', onTransitionEnd);

        scene.render();
        setReady(true);

        // A downloaded model, if one is present, replaces the built-in train.
        import('../three/loadModel.js')
          .then(({ loadMetroModel }) => loadMetroModel())
          .then((model) => {
            if (!model || cancelled) return;
            scene.useModel(model.object, model.config);
            announceModel(model.config.credit || null);
          })
          .catch((err) => console.warn('Metro model could not be loaded; keeping the built-in train.', err));
        cleanup = () => {
          stop();
          window.removeEventListener('resize', onResize);
          themeObserver.disconnect();
          document.body.removeEventListener('transitionend', onTransitionEnd);
          live.scene = null;
          scene.dispose();
        };
      },
    );

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <div className="studio-bg absolute inset-0" />
      <canvas
        ref={canvasRef}
        className={`relative block h-full w-full transition-[visibility] ${ready ? 'visible' : 'invisible'}`}
      />
    </div>
  );
}
