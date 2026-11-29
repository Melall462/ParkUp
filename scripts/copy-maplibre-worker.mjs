// MapLibre GL 6 runs its tile parsing in a separate module worker that the Next.js bundler
// doesn't emit, so we serve the package's prebuilt worker from /public.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const dist = dirname(require.resolve("maplibre-gl/dist/maplibre-gl.css"));
mkdirSync("public", { recursive: true });
copyFileSync(join(dist, "maplibre-gl-worker.mjs"), join("public", "maplibre-gl-worker.mjs"));
console.log("Copied maplibre-gl-worker.mjs to public/");
