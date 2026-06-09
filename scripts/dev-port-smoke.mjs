import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const tauriConfig = JSON.parse(readFileSync(new URL("../src-tauri/tauri.conf.json", import.meta.url), "utf8"));

assert.equal(packageJson.scripts.dev, "vite --host 127.0.0.1 --port 5178 --strictPort");
assert.equal(packageJson.scripts.preview, "vite preview --host 127.0.0.1 --port 5178 --strictPort");
assert.equal(tauriConfig.build.beforeDevCommand, "npm run dev");
assert.equal(tauriConfig.build.devUrl, "http://127.0.0.1:5178");

console.log("dev port smoke tests passed");
