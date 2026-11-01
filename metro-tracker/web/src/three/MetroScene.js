import * as THREE from 'three';
import { CAR, buildTrain, createMaterials } from './buildTrain.js';
import { buildStudio, createStudioMaterials, studioEnvironment } from './buildStudio.js';

const DEG = Math.PI / 180;
const M = 1 / 3; // metres → scene units; camera shots are written in scene units
const RAIL_TOP = 0.28;
const DOOR_TRAVEL = 0.68; // metres each door leaf slides open

// One look: the train under studio light on the page's navy field.
const LOOK = { exposure: 1.08, key: 2.0, hemi: 0.45, glass: 0.8, doorway: 0.9, glow: 0.7, fogNear: 45, fogFar: 150 };

/* Owns the renderer and scene. Renders only when `state` changes (markDirty),
   never on an idle loop. GSAP writes to `state`; nothing else moves anything. */
export default class MetroScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.dirty = true;
    this.lost = false;
    // Camera orbits a target that follows the train nose (trainX + tx), in scene units.
    // shiftX/shiftY slide the whole picture right/down by that fraction of the screen.
    this.state = { trainX: 0, doors: 0, az: 24, el: 5, dist: 12.5, tx: -4.2, ty: 2.1, shiftX: 0, shiftY: 0, opacity: 1, px: 0, py: 0 };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.env = studioEnvironment(renderer, true);
    scene.environment = this.env;
    scene.fog = new THREE.Fog(0x141a33, LOOK.fogNear, LOOK.fogFar);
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
    root.add(buildStudio(this.studioMaterials));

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

    this.applyLook();
    this.resize();
  }

  markDirty() {
    this.dirty = true;
  }

  /* Light the train for the page's field; the fog takes the page colour so the
     track dissolves into it. */
  applyLook() {
    const page = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim() || '#141a33';
    this.scene.fog.color.set(page);
    this.renderer.toneMappingExposure = LOOK.exposure;
    this.key.intensity = LOOK.key;
    this.hemi.intensity = LOOK.hemi;
    const m = this.materials;
    m.glass.emissiveIntensity = LOOK.glass;
    m.doorway.emissiveIntensity = LOOK.doorway;
    m.glowHead.opacity = LOOK.glow;
    m.glowTail.opacity = LOOK.glow * 0.8;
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
    // Hidden behind a section of its own: nothing to draw.
    this.canvas.style.opacity = String(s.opacity);
    if (s.opacity < 0.01) return;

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
    if (s.shiftX || s.shiftY) this.camera.setViewOffset(w, h, -s.shiftX * w, -s.shiftY * h, w, h);
    else if (this.camera.view?.enabled) this.camera.clearViewOffset();

    // Keep the shadow frustum centred on the train as it travels. (taste-skill-ignore: a 3D shadow map, not page styling)
    this.key.position.set(s.trainX + 6, 20, 12);
    this.key.target.position.set(s.trainX - 8, 0, 0);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const mat of mats) {
        for (const k of ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'clearcoatMap']) mat[k]?.dispose();
        mat.dispose();
      }
    });
    this.env.dispose();
    this.renderer.dispose();
  }
}
