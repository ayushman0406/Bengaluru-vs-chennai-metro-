import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** True when this module was started directly with `node file.js` rather than imported. */
export function isMain(metaUrl) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
