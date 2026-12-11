// fridge-3am — "Pea Rink at 3 A.M."
// At 3 a.m. the peas turn the frozen pizza into an ice rink: scarves on,
// broccoli pines at the boards, the eggs in their carton holding up a
// score card, and one pea already down with stars round its head.
// The picture was composed in this session and ships as asset.jpg
// (1024x1024 JPEG); this program validates it against the gate
// (whole JPEG/PNG, at most 1 MiB, at most 1024x1024) and writes those
// exact bytes to /output/entry.png. Deterministic, no network.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE_BYTES = 1_048_576;
const GATE_SIDE = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const assetPath = join(here, "asset.jpg");
if (!existsSync(assetPath)) throw new Error(`missing asset: ${assetPath}`);
const bytes = readFileSync(assetPath);
if (bytes.length === 0 || bytes.length > GATE_BYTES) {
  throw new Error(`asset is ${bytes.length} bytes; gate is 1..${GATE_BYTES}`);
}
if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
  throw new Error("asset.jpg does not start with JPEG magic bytes");
}

// Walk JPEG segments to the start-of-frame marker for the dimensions.
let width = 0;
let height = 0;
for (let i = 2; i + 9 < bytes.length; ) {
  if (bytes[i] !== 0xff) { i += 1; continue; }
  const marker = bytes[i + 1];
  if (marker === 0xda) break;
  if (marker === 0xc0 || marker === 0xc2) {
    height = (bytes[i + 5] << 8) | bytes[i + 6];
    width = (bytes[i + 7] << 8) | bytes[i + 8];
    break;
  }
  const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
  if (segLen < 2) throw new Error("corrupt JPEG segment length");
  i += 2 + segLen;
}
if (width === 0 || height === 0) throw new Error("no JPEG frame found");
if (width > GATE_SIDE || height > GATE_SIDE) {
  throw new Error(`asset is ${width}x${height}; gate is ${GATE_SIDE}x${GATE_SIDE}`);
}

const destination = process.env.ENTRY_OUTPUT ?? "/output/entry.png";
mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, bytes);
console.log(`pea rink written to ${destination}: ${width}x${height}, ${bytes.length} bytes`);
