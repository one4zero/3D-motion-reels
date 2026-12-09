/**
 * Check frames without rendering the video:
 *   npx tsx scripts/stills.ts <CompositionId> <scale> <frame> <frame> ...
 *   npx tsx scripts/stills.ts Main-Reel 0.5 30 90 150
 * Output: out/stills/<CompositionId>-<frame>.png
 * PROPS='{"key":"value"}' overrides input props.
 */
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

// "angle" = graphics card. No GPU: GL=swangle. Linux with GPU: GL=angle-egl.
const gl = (process.env.GL ?? "angle") as "angle" | "swangle" | "angle-egl";

async function main() {
  const [id, scaleS = "0.5", ...frames] = process.argv.slice(2);
  if (!id || frames.length === 0) throw new Error("usage: stills.ts <CompositionId> <scale> <frame>...");
  const inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
  fs.mkdirSync(path.join("out", "stills"), { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.join(process.cwd(), "src", "index.ts") });
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions: { gl } });
  for (const f of frames) {
    const t0 = Date.now();
    const output = path.join("out", "stills", `${id}-${f.padStart(4, "0")}.png`);
    await renderStill({
      composition,
      serveUrl,
      inputProps,
      frame: Number(f),
      output,
      scale: Number(scaleS),
      chromiumOptions: { gl },
      // shader compile errors and the "GPU:" line arrive here
      onBrowserLog: (l) => console.log("  [browser]", l.type, l.text.slice(0, 400)),
    });
    console.log(output, `${Date.now() - t0} ms`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
