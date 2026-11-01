import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildTrain, buildViaduct, createMaterials } from './buildTrain.js';

const DEG = Math.PI / 180;

const THEME = {
  light: { concrete: 0xbfc4cb, rail: 0x8a919c, env: 1.0, key: 2.4, hemi: 0.9 },
  dark: { concrete: 0x2f3542, rail: 0x6b7280, env: 0.55, key: 1.6, hemi: 0.35 },
};

/* Owns the renderer and scene. Renders only when `state` changes (markDirty),
   never on an idle loop. GSAP writes to `state`; nothing else moves the camera. */
export default class MetroScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.dirty = true;
    this.lost = false;
    // Camera orbits a target that follows the train nose (trainX + tx).
    this.state = { trainX: 0, az: 26, el: 5, dist: 21, tx: -2.8, ty: 3.9, opacity: 1, px: 0, py: 0 };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = this.envTexture;
    scene.fog = new THREE.Fog(0xffffff, 30, 110);
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.9);
    this.key = new THREE.DirectionalLight(0xffffff, 2.4);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -16, right: 16, top: 10, bottom: -10, near: 1, far: 60 });
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    scene.add(this.hemi, this.key, this.key.target);

    this.materials = createMaterials();
    this.concrete = new THREE.MeshStandardMaterial({ color: THEME.light.concrete, roughness: 0.92, metalness: 0 });
    this.rail = new THREE.MeshStandardMaterial({ color: THEME.light.rail, roughness: 0.4, metalness: 0.8 });

    const { group } = buildTrain(this.materials);
    this.train = group;
    scene.add(group);
    scene.add(buildViaduct({ concrete: this.concrete, rail: this.rail }));

    this.target = new THREE.Vector3();
    this.onLost = (e) => {
      e.preventDefault();
      this.lost = true;
    };
    this.onRestored = () => {
      this.lost = false;
      this.markDirty();
    };
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);

    this.setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    this.resize();
  }

  markDirty() {
    this.dirty = true;
  }

  setTheme(name) {
    const t = THEME[name] || THEME.light;
    const page = getComputedStyle(document.documentElement).getPropertyValue('--page').trim() || '#fafaf7';
    // Fog in the page colour lets the viaduct dissolve into the page with no visible edge.
    this.scene.fog.color.set(page);
    this.concrete.color.setHex(t.concrete);
    this.rail.color.setHex(t.rail);
    this.scene.environmentIntensity = t.env;
    this.key.intensity = t.key;
    this.hemi.intensity = t.hemi;
    this.markDirty();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Narrow screens need a wider lens to keep the nose in frame.
    this.camera.fov = w / h < 0.8 ? 44 : 30;
    this.camera.updateProjectionMatrix();
    this.markDirty();
  }

  render() {
    if (!this.dirty || this.lost) return;
    this.dirty = false;
    const s = this.state;

    this.train.position.x = s.trainX;
    this.target.set(s.trainX + s.tx, s.ty, 0);

    const az = (s.az + s.px) * DEG;
    const el = (s.el + s.py) * DEG;
    this.camera.position.set(
      this.target.x + s.dist * Math.cos(el) * Math.cos(az),
      this.target.y + s.dist * Math.sin(el),
      this.target.z + s.dist * Math.cos(el) * Math.sin(az),
    );
    this.camera.lookAt(this.target);

    // Keep the shadow frustum centred on the train as it travels.
    this.key.position.set(s.trainX + 8, 18, 10);
    this.key.target.position.set(s.trainX - 6, 0, 0);

    this.canvas.style.opacity = String(s.opacity);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    for (const m of [...Object.values(this.materials), this.concrete, this.rail]) m.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
  }
}
