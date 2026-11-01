import * as THREE from 'three';
import { CAR, buildTrain, createMaterials } from './buildTrain.js';
import { buildStudio, createStudioMaterials, studioEnvironment } from './buildStudio.js';

const DEG = Math.PI / 180;
const M = 1 / 3; // metres → scene units; camera shots are written in scene units
const RAIL_TOP = 0.28;
const DOOR_TRAVEL = 0.68; // metres each door leaf slides open

const THEME = {
  light: {
    exposure: 1.0, key: 2.2, hemi: 0.6, glass: 0.22, doorway: 0.3, glow: 0.45,
    wall: 0xeef0f3, ceiling: 0xf1f3f6, floor: 0xf4f5f7, floorOpacity: 0.72, cove: 2.2, fogNear: 60, fogFar: 190,
  },
  dark: {
    exposure: 1.05, key: 1.3, hemi: 0.3, glass: 1.0, doorway: 1.15, glow: 0.95,
    wall: 0x161a23, ceiling: 0x06070a, floor: 0x0b0e14, floorOpacity: 0.62, cove: 3.2, fogNear: 50, fogFar: 170,
  },
};

/* Owns the renderer and scene. Renders only when `state` changes (markDirty),
   never on an idle loop. GSAP writes to `state`; nothing else moves anything. */
export default class MetroScene {
  constructor(canvas, { reflective = true } = {}) {
    this.canvas = canvas;
    this.dirty = true;
    this.lost = false;
    // Camera orbits a target that follows the train nose (trainX + tx), in scene units.
    // shiftY slides the whole picture down by that fraction of the screen height.
    this.state = { trainX: 0, doors: 0, az: 24, el: 5, dist: 12.5, tx: -4.2, ty: 2.1, shiftY: 0, opacity: 1, px: 0, py: 0 };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.envs = { light: studioEnvironment(renderer, false), dark: studioEnvironment(renderer, true) };
    scene.fog = new THREE.Fog(0xffffff, 60, 190);
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.25, 500);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.6);
    this.key = new THREE.DirectionalLight(0xfffaf2, 2.2);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -16, right: 16, top: 10, bottom: -10, near: 1, far: 80 });
    this.key.shadow.bias = -0.0002;
    this.key.shadow.normalBias = 0.03;
    this.key.shadow.radius = 6;
    scene.add(this.hemi, this.key, this.key.target);

    this.materials = createMaterials();
    this.studioMaterials = createStudioMaterials();

    // Everything is modelled in metres under one root scaled into scene units.
    const root = new THREE.Group();
    root.scale.setScalar(M);
    scene.add(root);
    root.add(buildStudio(this.studioMaterials, { reflective }));

    const { group, leaves, axles } = buildTrain(this.materials);
    group.position.y = RAIL_TOP;
    this.train = group;
    this.leaves = leaves;
    this.axles = axles;
    this.trainLength = 3 * CAR.L + 2 * CAR.GAP;
    // Camera shots that frame "the middle of the train" scale with its length.
    this.lengthScale = 1;
    root.add(group);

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
    // Fog in the page colour lets the far end of the showroom dissolve into the page.
    this.scene.fog.color.set(page);
    this.scene.fog.near = t.fogNear;
    this.scene.fog.far = t.fogFar;
    this.scene.environment = this.envs[name === 'dark' ? 'dark' : 'light'];
    this.renderer.toneMappingExposure = t.exposure;
    this.key.intensity = t.key;
    this.hemi.intensity = t.hemi;
    const m = this.materials;
    m.glass.emissiveIntensity = t.glass;
    m.doorway.emissiveIntensity = t.doorway;
    m.glowHead.opacity = t.glow;
    m.glowTail.opacity = t.glow * 0.8;
    const s = this.studioMaterials;
    s.wall.color.setHex(t.wall);
    s.ceiling.color.setHex(t.ceiling);
    s.floorGloss.color.setHex(t.floor);
    s.floorGloss.opacity = t.floorOpacity;
    s.cove.emissiveIntensity = t.cove;
    s.portal.color.setHex(name === 'dark' ? 0x1c212b : 0xf6f7f9);
    this.markDirty();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.size = { w, h };
    this.camera.aspect = w / h;
    // Narrow screens need a wider lens to keep the nose in frame.
    this.camera.fov = w / h < 0.8 ? 44 : 30;
    this.camera.updateProjectionMatrix();
    this.markDirty();
  }

  /* Swap the built-in train for a downloaded model: lay it along the track,
     size it to a real metro, put its wheels on the rails and its nose at x = 0. */
  useModel(object, config = {}) {
    const holder = new THREE.Group();
    holder.add(object);
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    const yaw = (size.z > size.x ? Math.PI / 2 : 0) + (config.flip ? Math.PI : 0) + ((config.rotateY || 0) * Math.PI) / 180;
    object.rotation.y += yaw;
    object.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(holder);
    const fitted = box.getSize(new THREE.Vector3());
    const scale = config.length ? config.length / fitted.x : (config.height || CAR.FLOOR + CAR.H) / fitted.y;
    holder.scale.setScalar(scale);
    holder.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(holder);
    holder.position.set(-box.max.x, -box.min.y, -(box.min.z + box.max.z) / 2);

    object.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
    });

    for (const child of this.train.children) child.visible = false;
    this.train.add(holder);
    this.leaves = [];
    this.axles = [];
    this.trainLength = box.max.x - box.min.x;
    this.lengthScale = this.trainLength / (3 * CAR.L + 2 * CAR.GAP);
    this.markDirty();
  }

  render() {
    if (!this.dirty || this.lost) return;
    this.dirty = false;
    const s = this.state;

    const metres = s.trainX / M;
    this.train.position.x = metres;
    for (const a of this.axles) a.rotation.z = -metres / CAR.WHEEL_R;
    for (const l of this.leaves) l.group.position.x = l.closedX + l.dir * s.doors * DOOR_TRAVEL;

    this.target.set(s.trainX + s.tx * this.lengthScale, s.ty, 0);
    const az = (s.az + s.px) * DEG;
    const el = (s.el + s.py) * DEG;
    this.camera.position.set(
      this.target.x + s.dist * Math.cos(el) * Math.cos(az),
      this.target.y + s.dist * Math.sin(el),
      this.target.z + s.dist * Math.cos(el) * Math.sin(az),
    );
    this.camera.lookAt(this.target);
    const { w, h } = this.size;
    if (s.shiftY) this.camera.setViewOffset(w, h, 0, -s.shiftY * h, w, h);
    else if (this.camera.view?.enabled) this.camera.clearViewOffset();

    // Keep the shadow frustum centred on the train as it travels.
    this.key.position.set(s.trainX + 6, 20, 12);
    this.key.target.position.set(s.trainX - 8, 0, 0);

    this.canvas.style.opacity = String(s.opacity);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.scene.traverse((o) => {
      if (o.isReflector) o.dispose();
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const mat of mats) {
        for (const k of ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'clearcoatMap']) mat[k]?.dispose();
        mat.dispose();
      }
    });
    this.envs.light.dispose();
    this.envs.dark.dispose();
    this.renderer.dispose();
  }
}
