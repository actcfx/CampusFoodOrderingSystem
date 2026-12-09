// FR-01–FR-33 | AT-01–AT-50 | UML: temporary test account/catalog/order stores.
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

export default function cleanup() {
  rmSync(resolve(__dirname, '../.runtime'), { recursive: true, force: true });
}
