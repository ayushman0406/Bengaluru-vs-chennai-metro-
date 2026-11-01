import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAR, buildTrain, createMaterials } from './buildTrain.js';
import { buildWorld, createWorldMaterials } from './buildWorld.js';
import { radial } from './textures.js';

const DEG = Math.PI / 180;
const M = 1 / 3; // metres → scene units; camera shots are written in scene units
const RAIL_TOP = 0.28;
const DOOR_TRAVEL = 0.68; // metres each door leaf slides open

const THEME = {
  light: { env: 1.0, key: 2.6, hemi: 0.85, glass: 0.22, doorway: 0.3, city: 0, beam: 0, ground: 0xe7e8e4, concrete: 0xc5c9cf, canopyLight: 0.9, fogNear: 55, fogFar: 175 },
  dark: { env: 0.42, key: 1.1, hemi: 0.28, glass: 0.95, doorway: 1.1, city: 1.1, beam: 0.32, ground: 0x0b0f17, concrete: 0x343b48, canopyLight: 2.2, fogNear: 45, fogFar: 150 },
};

/* Owns the renderer and scene. Renders only when `state` changes (markDirty),
   never on an idle loop. GSAP writes to `state`; nothing else moves anything. */
export default class MetroScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.dirty = true;
    this.lost = false;
    // Camera orbits a target that follows the train nose (trainX + tx), in scene units.
    this.state = { trainX: 0, doors: 0, az: 26, el: 6, dist: 22, tx: -3.4, ty: 3.4, opacity: 1, px: 0, py: 0 };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = this.envTexture;
    scene.fog = new THREE.Fog(0xffffff, 55, 175);
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 600);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.85);
    this.key = new THREE.DirectionalLight(0xfff8ee, 2.6);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -18, right: 18, top: 12, bottom: -12, near: 1, far: 80 });
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.03;
    this.rim = new THREE.DirectionalLight(0xcfe0ff, 0.8);
    scene.add(this.hemi, this.key, this.key.target, this.rim);

    this.materials = createMaterials();
    this.worldMaterials = createWorldMaterials();

    // Everything is modelled in metres under one root scaled into scene units.
    const root = new THREE.Group();
    root.scale.setScalar(M);
    scene.add(root);
    root.add(buildWorld(this.worldMaterials));

    const { group, leaves, axles } = buildTrain(this.materials);
    group.position.y = RAIL_TOP;
    this.train = group;
    this.leaves = leaves;
    this.axles = axles;
    root.add(group);

    // Soft headlight beams, visible only in the dark theme.
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1d0, map: radial(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(26, 7), this.beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(13, RAIL_TOP + 0.05, 0);
    group.add(beam);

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
    // Fog in the page colour lets the city dissolve into the page with no visible edge.
    this.scene.fog.color.set(page);
    this.scene.fog.near = t.fogNear;
    this.scene.fog.far = t.fogFar;
    this.scene.environmentIntensity = t.env;
    this.key.intensity = t.key;
    this.hemi.intensity = t.hemi;
    this.rim.intensity = name === 'dark' ? 0.5 : 0.8;
    this.materials.glass.emissiveIntensity = t.glass;
    this.materials.doorway.emissiveIntensity = t.doorway;
    const w = this.worldMaterials;
    w.building.emissiveIntensity = t.city;
    w.building.color.set(name === 'dark' ? 0x2a3140 : 0xeceae4);
    w.ground.color.setHex(t.ground);
    w.concrete.color.setHex(t.concrete);
    w.concreteDark.color.setHex(name === 'dark' ? 0x262c37 : 0xaab0b8);
    w.canopyLight.emissiveIntensity = t.canopyLight;
    this.beamMat.opacity = t.beam;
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

    const metres = s.trainX / M;
    this.train.position.x = metres;
    for (const a of this.axles) a.rotation.z = -metres / CAR.WHEEL_R;
    for (const l of this.leaves) l.group.position.x = l.closedX + l.dir * s.doors * DOOR_TRAVEL;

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
    this.key.position.set(s.trainX + 10, 22, 14);
    this.key.target.position.set(s.trainX - 8, 0, 0);
    this.rim.position.set(s.trainX - 30, 12, -20);

    this.canvas.style.opacity = String(s.opacity);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const mat of mats) {
        for (const k of ['map', 'emissiveMap', 'roughnessMap']) mat[k]?.dispose();
        mat.dispose();
      }
    });
    this.envTexture.dispose();
    this.renderer.dispose();
  }
}
