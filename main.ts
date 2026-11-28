// Entry point for the Honest Friday deal finder.
//
// The hand-in is a directory holding app/ (the static site), screenshots/
// (captures of it running) and dossier.json (the judge's view of both, built
// by make.fun's own library so it matches byte for byte). This program
// assembles that directory: it copies the site and the screenshots that sit
// beside it in the repository into the output directory, then writes the
// dossier from them.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The output directory defaults to /output, where the grader looks.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Start clean so a stale file from an earlier run can never leak into the
// hand-in, then copy the two payload directories across.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'app'), join(outDir, 'app'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// The dossier, with the caps the competition's gate holds it to. Only
// text_max_bytes shapes the bytes; the rest only refuse, so passing them all
// makes this program fail here wherever the scorer would fail it there.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
  app_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`honest-friday: wrote ${outDir}/app, ${outDir}/screenshots and dossier.json (${dossier.length} bytes)`);
