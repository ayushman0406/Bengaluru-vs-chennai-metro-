/* Optional downloaded metro model. Drop a glTF binary at public/models/metro.glb
   (and optionally public/models/metro.json) and it replaces the built-in train.

   metro.json, every field optional:
   {
     "flip": false,          // true if the model arrives facing backwards
     "rotateY": 0,           // extra yaw in degrees, if its long axis is diagonal
     "height": 4.1,          // metres from rail to roof; used to size the model
     "length": null,         // metres nose to tail; overrides height when set
     "credit": { "title": "", "author": "", "url": "", "license": "" }
   } */

const MODEL_URL = '/models/metro.glb';
const CONFIG_URL = '/models/metro.json';

// A missing file comes back as the app's HTML page from SPA hosts and the dev server.
const isAsset = (res) => res?.ok && !(res.headers.get('content-type') || '').includes('text/html');

export async function loadMetroModel() {
  const head = await fetch(MODEL_URL, { method: 'HEAD' }).catch(() => null);
  if (!isAsset(head)) return null;

  const [{ GLTFLoader }, { MeshoptDecoder }, config] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
    fetch(CONFIG_URL)
      .then((r) => (isAsset(r) ? r.json() : {}))
      .catch(() => ({})),
  ]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL);
  return { object: gltf.scene, config };
}
