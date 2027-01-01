const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const [commit, output] = process.argv.slice(2);
assert.match(commit ?? "", /^[a-f0-9]{40}$/);
assert.ok(output, "Specify a new output directory");
const root = path.resolve(__dirname, "..");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const manifest = sw.match(/const FILES = (\[[\s\S]*?\]);/);
assert.ok(manifest, "Missing PWA asset list");
const files = JSON.parse(manifest[1]).filter(file => file !== "./");
assert.ok(files.includes("./index.html") && files.includes("./manifest.webmanifest"));
const dest = path.resolve(output);
// Only copy assets the app actually serves. An existing output is an error.
fs.mkdirSync(dest);
for (const file of files) {
  assert.match(file, /^\.\/(?:assets\/)?[a-zA-Z0-9._-]+$/);
  const target = path.join(dest, file);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.copyFileSync(path.join(root, file), target);
}
const serviceWorker = sw.replace(/const CACHE = "([^"]+)";/, `const CACHE = "$1-${commit}";`);
assert.notEqual(serviceWorker, sw, "Missing PWA cache name");
fs.writeFileSync(path.join(dest, "sw.js"), serviceWorker);
fs.writeFileSync(path.join(dest, "release.txt"), commit + "\n");
console.log(`Prepared ${files.length + 2} files for ${commit}`);
