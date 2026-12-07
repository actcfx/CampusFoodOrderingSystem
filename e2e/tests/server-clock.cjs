// FR-17 | AT-21, AT-26 | UML: Order Service pickup-time revalidation at a controlled Taipei clock.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const NativeDate = Date;
const clockPath = resolve(__dirname, '../.runtime/clock.txt');
function clockTime() { return Number(readFileSync(clockPath, 'utf8')); }
class AcceptanceDate extends NativeDate {
  constructor(...values) { super(...(values.length ? values : [clockTime()])); }
  static now() { return clockTime(); }
}
global.Date = AcceptanceDate;
