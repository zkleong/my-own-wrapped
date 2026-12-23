// Render every video and a still of its last frame into out/tall and out/wide.
//   npm run render                    all of them
//   npm run render -- wide-2-songs    just these
//   npm run stills                    stills only, for a quick look
import { execFile, execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import "./use-data.mjs";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const args = process.argv.slice(2);
const cores = availableParallelism();
const stillsOnly = args.includes("--stills");
const wanted = args.filter((a) => !a.startsWith("--"));
const cli = "node_modules/@remotion/cli/remotion-cli.js";
const run = (...a) =>
  new Promise((ok, fail) =>
    execFile("node", [cli, ...a, "--log=error"], (e, out, err) => (e ? fail(new Error(err || out)) : ok())),
  );

// say whose numbers these are, and clear anything made from other numbers
const numbers = "src/data/wrapped.json";
const { example, from, to, totals } = JSON.parse(readFileSync(numbers, "utf8"));
console.log(example ? "These are MADE-UP numbers. Run `Rscript R/wrapped.R` for your own." : `Your numbers: ${from} to ${to}, ${totals.plays} plays.`);
if (!existsSync("out/numbers.json") || readFileSync("out/numbers.json", "utf8") !== readFileSync(numbers, "utf8"))
  for (const old of ["out/tall", "out/wide"]) rmSync(old, { recursive: true, force: true });

for (const shape of ["tall", "wide"]) mkdirSync(`out/${shape}`, { recursive: true });
copyFileSync(numbers, "out/numbers.json");
await run("bundle", "src/index.ts", "--out-dir", "out/bundle");
const all = execFileSync("node", [cli, "compositions", "out/bundle", "--quiet"], { encoding: "utf8" })
  .split(/\s+/).filter((id) => /^(tall|wide)-/.test(id));
const unknown = wanted.filter((id) => !all.includes(id));
if (unknown.length) throw new Error(`No such video: ${unknown.join(", ")}. There are: ${all.join(", ")}`);

const file = (id) => `out/${id.replace("-", "/")}`; // wide-2-songs -> out/wide/2-songs
const jobs = (wanted.length ? wanted : all).map((id) => async () => {
  await run("still", "out/bundle", id, `${file(id)}.jpg`, "--frame=-1", "--image-format=jpeg", "--jpeg-quality=85");
  if (!stillsOnly) await run("render", "out/bundle", id, `${file(id)}.mp4`, "--crf=22", "--muted", `--concurrency=${Math.min(3, cores)}`);
  console.log(file(id));
});
// up to three videos at a time, fewer on a small computer
const atOnce = Math.max(1, Math.min(3, Math.floor(cores / 3)));
await Promise.all(Array.from({ length: atOnce }, async () => { while (jobs.length) await jobs.shift()(); }));
rmSync("out/bundle", { recursive: true, force: true });
