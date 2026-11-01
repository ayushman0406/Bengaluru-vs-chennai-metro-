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
        const scene = new MetroScene(canvasRef.current);
        live.scene = scene;
        if (import.meta.env.DEV) window.__metro = scene;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const still = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('still') : null;
        let stop = () => {};
        if (still) {
          // Development only: one framing, full window, for capturing the page's stills.
          import('../three/stills.js').then(({ applyStill }) => {
            const render = () => applyStill(scene, still);
            render();
            window.addEventListener('resize', render);
            document.documentElement.dataset.still = 'ready';
          });
        } else {
          stop = choreograph(scene, { reduced });
        }

        const onResize = () => scene.resize();
        window.addEventListener('resize', onResize);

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
      <canvas
        ref={canvasRef}
        className={`relative block h-full w-full transition-[visibility] ${ready ? 'visible' : 'invisible'}`}
      />
    </div>
  );
}
