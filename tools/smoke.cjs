const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const cacheSource = fs.readFileSync("sw.js", "utf8");
const cacheFiles = [...cacheSource.matchAll(/"(\.\/[^" ]+)"/g)].map((match) => match[1]);
for (const file of cacheFiles) assert.equal(fs.existsSync(file), true, `Missing cached file: ${file}`);

const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    id, width:1152, height:768, hidden: id === "inventory", textContent: "", dataset: {},
    classList: { add() {}, remove() {} },
    setAttribute() {}, addEventListener(type,fn) { if(type === 'click') this.click=fn; }, append() {}, replaceChildren() {}, click() {},
    getContext() { return context2d; },
  });
  return elements.get(id);
}
const context2d = {
  beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, clearRect() {}, drawImage() {}, fillRect() {}, strokeRect() {}, fillText() {}, save() {}, restore() {},
  translate() {}, scale() {}, rotate() {}, transform() {}, measureText: (text) => ({ width: text.length * 10 }),
  createLinearGradient: () => ({ addColorStop() {} }),
};
const storage = new Map();
const sandbox = {
  document: { getElementById: element, querySelectorAll: () => [], addEventListener() {}, createElement: element },
  window: { addEventListener() {} },
  navigator: {}, performance: { now: () => 0 },
  localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  Image: class { async decode() {} complete = true; naturalWidth = 457; naturalHeight = 187; },
  requestAnimationFrame() {},
  console,
};
vm.createContext(sandbox);
sandbox.captainChat={open:false,show(){}};
sandbox.harpoon={draw(){},fire(){},reset(){}};
sandbox.worldShadows={floor(){},pickup(){},onSurface(){},boulder(){},castEllipse(){}};
sandbox.diver={warmUp(){},drive(){return 1;},draw(){},grab(){},reset(){}};
sandbox.drawStation=()=>{};
sandbox.cabinKey={x:543,y:514};
for(const file of ["storage.js","sfx.js","marine.js","shark.js","corals.js","game.js"]) vm.runInContext(fs.readFileSync(file,"utf8"),sandbox);
setImmediate(()=>{
assert.equal(vm.runInContext("ready",sandbox),true);
vm.runInContext("frame(16)", sandbox);
vm.runInContext("state.x=810; state.y=543; interact()", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).collected[0], "scroll");
vm.runInContext("state.x=535; state.y=363; interact(); interact()", sandbox);
const savedDive = JSON.parse(storage.get("scuba-dive-pwa-v1"));
assert.equal(savedDive.equipped, "harpoon");
assert.equal(savedDive.collected.filter(id=>id==="harpoon").length, 1);
vm.runInContext("moveTo('wreck', 66); moveTo('deep', 66)", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room, "wreck");
vm.runInContext("state.x=cabinHatch.x; state.y=cabinHatch.y; interact() ", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room,"cabin");
vm.runInContext("state.x=cabinKey.x; state.y=cabinKey.y; interact(); moveTo('wreck',650); moveTo('deep',66)", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room, "deep");
vm.runInContext("state.x=850; state.y=576; interact()", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).collected.includes("treasure"), true);
vm.runInContext("state.x=W+23; update(0,0)", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room, "arch");
vm.runInContext("state.x=-23; update(0,0)", sandbox);
assert.equal(JSON.parse(storage.get("scuba-dive-pwa-v1")).room, "deep");
// A stationary diver takes exactly one damage per attack, even at 120 Hz.
vm.runInContext("moveTo('wreck',200)",sandbox);
for(const expected of [2,1,0]){
  vm.runInContext("for(let i=0,hp=state.hp;i<720&&state.hp===hp;i++) shark.update(1/120)",sandbox);
  assert.equal(vm.runInContext("state.hp",sandbox),expected);
  vm.runInContext("shark.update(.1)",sandbox);
  assert.equal(vm.runInContext("state.hp",sandbox),expected);
}
assert.equal(vm.runInContext("load(JSON.parse(localStorage.getItem(SAVE_KEY))).hp",sandbox),0);
vm.runInContext("state.hp=3;shark.reset()",sandbox);
for(const expected of [4,2,0]){
  vm.runInContext("shark.hit(930,state.y,'shot',0)",sandbox);
  assert.equal(vm.runInContext("state.sharkHP",sandbox),expected);
}
assert.equal(vm.runInContext("state.spears.length",sandbox),3);
assert.equal(vm.runInContext("shark.hit(930,state.y,'shot',0)",sandbox),false);
const defeated=JSON.parse(storage.get("scuba-dive-pwa-v1"));
vm.runInContext("state=load(JSON.parse(localStorage.getItem(SAVE_KEY)));updateUI()",sandbox);
assert.equal(element("rematch").hidden,false);
element("rematch").click();
assert.deepEqual(JSON.parse(storage.get("scuba-dive-pwa-v1")),{...defeated,sharkHP:6,spears:[],updated:JSON.parse(storage.get("scuba-dive-pwa-v1")).updated});
assert.equal(element("rematch").hidden,true);
console.log("PWA smoke test passed: startup, pickup, gate, transition, treasure, save");
});
