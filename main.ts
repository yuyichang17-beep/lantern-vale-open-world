// Lantern Vale — hand-in program.
// Copies the playable game and its screenshots to the output directory and
// writes the dossier the judge reads, using the kit's own dossier builder.
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

// Start from an empty output so two runs always write identical bytes.
// The output directory itself may be a mount point, so clear only its entries.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

for (const part of ["game", "screenshots"]) {
  cpSync(join(repoRoot, part), join(outputDir, part), { recursive: true });
}

// Copies can carry the repository's read-only modes; leave everything the
// grader reads world-readable and every directory enterable.
const makeReadable = (path: string): void => {
  if (statSync(path).isDirectory()) {
    chmodSync(path, 0o755);
    for (const entry of readdirSync(path)) makeReadable(join(path, entry));
  } else {
    chmodSync(path, 0o644);
  }
};
for (const entry of readdirSync(outputDir)) makeReadable(join(outputDir, entry));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`Lantern Vale handed in: dossier.json is ${dossier.length} bytes.`);
