// Use the made-up numbers until R/wrapped.R has written your own.
import { copyFileSync, existsSync } from "node:fs";

const at = (f) => new URL(`../src/data/${f}`, import.meta.url);
if (!existsSync(at("wrapped.json"))) copyFileSync(at("example.json"), at("wrapped.json"));
