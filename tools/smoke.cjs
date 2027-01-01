const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const cacheSource = fs.readFileSync("sw.js", "utf8");
const cacheFiles = [...cacheSource.matchAll(/"(\.\/[^" ]+)"/g)].map((match) => match[1]);
for (const file of cacheFiles) assert.equal(fs.existsSync(file), true, `Missing cached file: ${file}`);

const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    id, hidden: id === "inventory", textContent: "", dataset: {},
    classList: { add() {}, remove() {} },
    addEventListener() {}, append() {}, replaceChildren() {}, click() {},
    getContext() { return context2d; },
  });
  return elements.get(id);
}
const context2d = {
  drawImage() {}, fillRect() {}, strokeRect() {}, fillText() {}, save() {}, restore() {},
  translate() {}, scale() {}, rotate() {}, measureText: (text) => ({ width: text.length * 10 }),
  createLinearGradient: () => ({ addColorStop() {} }),
};
const storage = new Map();
const sandbox = {
  document: { getElementById: element, querySelectorAll: () => [], addEventListener() {}, createElement: element },
  window: { addEventListener() {} },
  navigator: {}, performance: { now: () => 0 },
  localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  Image: class { complete = true; naturalWidth = 457; naturalHeight = 187; },
  requestAnimationFrame() {},
  console,
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync("game.js", "utf8"), sandbox);
vm.runInContext("frame(16)", sandbox);
vm.runInContext("state.x=810; state.y=543; interact()", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).collected[0], "scroll");
vm.runInContext("moveTo('wreck', 66); moveTo('deep', 66)", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room, "wreck");
vm.runInContext("state.x=780; state.y=560; interact(); moveTo('deep', 66)", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room, "deep");
vm.runInContext("state.x=850; state.y=576; interact()", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).collected.includes("treasure"), true);
console.log("PWA smoke test passed: startup, pickup, gate, transition, treasure, save");
