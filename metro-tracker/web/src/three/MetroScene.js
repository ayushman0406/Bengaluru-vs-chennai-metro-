import * as THREE from 'three';
import { TRAIN_LENGTH, Train, buildTrainKit } from './buildTrain.js';
import { Line, TRACK, createLineMaterials, studioEnvironment } from './buildLine.js';
import { createMaterials } from './materials.js';
import { underShade } from './textures.js';

const DEG = Math.PI / 180;
const FOG = { near: 62, far: 300 }; // metres beyond what the camera is looking at

/* Owns the renderer and the scene: Bengaluru's train on the left track (as seen
   from the front), Chennai's on the right, and the line under them. Everything
   is in metres. It draws only when `state` has changed (markDirty), never on an
   idle loop, and nothing but choreography.js writes to `state`.

   state.x      where level noses would be along the line
   state.lead   how far Bengaluru is ahead, in train lengths; negative when Chennai is
   state.doors  0 shut, 1 open
   state.built  how much of the unfinished stretch is in place, 0 to 1
   state.goBLR, state.goMAA   the gantry's signals, 0 red, 1 green
   az, el, fov, dist, tx, ty, tz   the camera, round a target that travels with x
   shiftX, shiftY   slide the whole picture right and down by a fraction of the screen
   front, reach   how far ahead of x the line starts to dissolve, and where it is gone
   px, py       pointer parallax, degrees
   opacity      of the whole picture */
export default class MetroScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.dirty = true;
    this.lost = false;
    this.state = {
      x: 0, lead: 0, doors: 0, built: 0, goBLR: 0, goMAA: 0,
      az: 22, el: 4, fov: 28, dist: 30, tx: -10, ty: 2, tz: 0, shiftX: 0, shiftY: 0, front: 60, reach: 120, px: 0, py: 0, opacity: 1,
    };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral keeps the two city colours the colours they are.
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    this.env = studioEnvironment(renderer);
    scene.environment = this.env;
    scene.environmentIntensity = 1;
    scene.fog = new THREE.Fog(0x141a33, FOG.near, FOG.far);
    this.camera = new THREE.PerspectiveCamera(30, 1, 1.5, 900);

    this.hemi = new THREE.HemisphereLight(0xdfe8ff, 0x2a3252, 0.55);
    this.key = new THREE.DirectionalLight(0xfffaf4, 2.4);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -62, right: 62, top: 26, bottom: -26, near: 1, far: 140 });
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.04;
    this.key.shadow.radius = 3;
    // A cool light from behind lifts the roofs off the page's dark field.
    this.rim = new THREE.DirectionalLight(0x9db8ff, 0.9);
    scene.add(this.hemi, this.key, this.key.target, this.rim, this.rim.target);

    this.materials = createMaterials();
    this.lineMaterials = createLineMaterials(this.materials);
    this.line = new Line(this.lineMaterials);
    scene.add(this.line.group);

    const kit = buildTrainKit();
    const shade = new THREE.MeshBasicMaterial({ map: underShade(), transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false });
    this.trains = {};
    for (const [city, z] of [['BLR', TRACK], ['MAA', -TRACK]]) {
      const train = new Train(kit, this.materials, city);
      train.group.position.z = z;
      // What the train's body keeps off the track.
      const under = new THREE.Mesh(new THREE.PlaneGeometry(TRAIN_LENGTH + 1.4, 4).rotateX(-Math.PI / 2), shade);
      under.position.set(-TRAIN_LENGTH / 2, -0.195, 0);
      under.renderOrder = 1;
      train.group.add(under);
      // Headlamps on the track ahead.
      const beam = new THREE.SpotLight(0xe8f1ff, 120, 46, 0.4, 0.9, 1.5);
      beam.position.set(0.4, 2.2, 0);
      beam.target.position.set(20, -1.4, 0);
      train.group.add(beam, beam.target);
      train.beam = beam;
      scene.add(train.group);
      this.trains[city] = train;
    }

    this.target = new THREE.Vector3();
    this.toCamera = new THREE.Vector3();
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

    this.wearPage();
    this.resize();
  }

  markDirty() {
    this.dirty = true;
  }

  /* Builds every shader before the first frame, including those of places far down
     the line, off the main thread where the browser can. Nothing compiles mid-scroll. */
  prepare() {
    return this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
  }

  /* The fog and the tunnel's wall take the page's own colour, so the line
     dissolves into it and the tunnel mouths read as openings in the page. */
  wearPage() {
    const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim() || '#141a33';
    this.scene.fog.color.set(ground);
    this.lineMaterials.page.color.set(ground);
    this.markDirty();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (this.view && this.view.w === w && this.view.h === h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Tall screens get a wider lens, so two trains side by side still fit.
    this.view = { w, h, fov: w / h < 0.8 ? 36 : 28 };
    this.markDirty();
  }

  /* Swap both built trains for a downloaded model: lay it along the track, size
     it to a real metro, put its wheels on the rails and its nose at x = 0. */
  useModel(object, config = {}) {
    const holder = new THREE.Group();
    holder.add(object);
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    object.rotation.y += (size.z > size.x ? Math.PI / 2 : 0) + (config.flip ? Math.PI : 0) + (config.rotateY || 0) * DEG;
    object.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(holder);
    const fitted = box.getSize(new THREE.Vector3());
    holder.scale.setScalar(config.length ? config.length / fitted.x : (config.height || 4.1) / fitted.y);
    holder.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(holder);
    holder.position.set(-box.max.x, -box.min.y, -(box.min.z + box.max.z) / 2);
    object.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    this.trains.BLR.replaceWith(holder);
    this.trains.MAA.replaceWith(holder.clone());
    this.markDirty();
  }

  render() {
    if (!this.dirty || this.lost) return;
    this.dirty = false;
    const s = this.state;
    this.canvas.style.opacity = String(s.opacity);
    // Hidden behind a section of its own: nothing to draw.
    if (s.opacity < 0.01) return;

    const { BLR, MAA } = this.trains;
    BLR.group.position.x = s.x + (s.lead / 2) * TRAIN_LENGTH;
    MAA.group.position.x = s.x - (s.lead / 2) * TRAIN_LENGTH;
    this.line.follow(s.x);
    this.lineMaterials.front.value.set(s.x + s.front, s.x + s.reach);
    this.line.gap.setBuilt(s.built);
    this.line.gantry.set('BLR', s.goBLR);
    this.line.gantry.set('MAA', s.goMAA);

    this.target.set(s.x + s.tx, s.ty, s.tz);
    const az = (s.az + s.px) * DEG;
    const el = (s.el + s.py) * DEG;
    this.camera.position.set(
      this.target.x + s.dist * Math.cos(el) * Math.cos(az),
      this.target.y + s.dist * Math.sin(el),
      this.target.z + s.dist * Math.cos(el) * Math.sin(az),
    );
    this.camera.lookAt(this.target);
    this.line.seenFrom(this.camera.position.x);
    this.camera.fov = s.fov;
    this.scene.fog.near = s.dist + FOG.near;
    this.scene.fog.far = s.dist + FOG.far;
    const { w, h } = this.view;
    if (s.shiftX || s.shiftY) this.camera.setViewOffset(w, h, -s.shiftX * w, -s.shiftY * h, w, h);
    else this.camera.clearViewOffset();

    for (const train of [BLR, MAA]) {
      train.setDoors(s.doors);
      train.turnWheels(train.group.position.x);
      // A lamp's halo belongs to the lamp: it fades as the lens turns away from the camera.
      for (const { sprite, normal } of train.halos) {
        this.toCamera.copy(this.camera.position).sub(sprite.position).sub(train.group.position);
        const distance = this.toCamera.length();
        const facing = Math.max(0, normal.dot(this.toCamera) / distance);
        sprite.material.opacity = 0.62 * facing ** 3;
        sprite.scale.setScalar(0.5 + Math.min(1.5, distance * 0.024));
      }
    }

    // The lights travel with the trains, so the shadow map only ever covers what is in view.
    this.key.position.set(s.x + 6, 62, 40);
    this.key.target.position.set(s.x - 20, 0, 0);
    this.rim.position.set(s.x - 80, 34, -46);
    this.rim.target.position.set(s.x - 20, 2, 0);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      const materials = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of materials) {
        for (const value of Object.values(m)) if (value?.isTexture) value.dispose();
        m.dispose();
      }
    });
    this.env.dispose();
    this.renderer.dispose();
  }
}
