"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const SAVE_KEY = "scuba-dive-pwa-v1";
const $ = (id) => document.getElementById(id);

const rooms = {
  reef: { name: "Rafa", background: "reef", left: null, right: "wreck" },
  wreck: { name: "Wrak", background: "reef", left: "reef", right: "deep" },
  deep: { name: "Głębia", background: "reef", left: "wreck", right: null },
};

const objects = [
  { id: "scroll", room: "reef", x: 810, y: 543, label: "Dziennik kapitana", image: "scroll", size: 76 },
  { id: "compass", room: "reef", x: 630, y: 619, label: "Kompas", image: "compass", size: 70 },
  { id: "tube", room: "wreck", x: 332, y: 620, label: "Mosiężna luneta", image: "tube", size: 84 },
  { id: "key", room: "wreck", x: 780, y: 560, label: "Klucz do głębi", image: "key", size: 85 },
  { id: "treasure", room: "deep", x: 850, y: 576, label: "Skarb z głębi", image: "compass", size: 90 },
];

const images = {};
for (const name of ["reef", "deep", "wreck", "diver", "scroll", "compass", "tube", "key"]) {
  const image = new Image();
  image.src = `assets/${name}.png`;
  images[name] = image;
}

function initialState() {
  return { room: "reef", x: 370, y: 495, oxygen: 100, collected: [] };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved || !rooms[saved.room] || !Array.isArray(saved.collected)) return initialState();
    return {
      room: saved.room,
      x: Math.max(75, Math.min(W - 75, Number(saved.x) || 370)),
      y: Math.max(115, Math.min(H - 85, Number(saved.y) || 495)),
      oxygen: Math.max(1, Math.min(100, Number(saved.oxygen) || 100)),
      collected: saved.collected.filter((id) => objects.some((object) => object.id === id)),
    };
  } catch {
    return initialState();
  }
}

let state = load();
let facing = 1;
let swimming = false;
let messageUntil = 0;
let lastFrame = 0;
let lastSave = 0;
const held = new Set();

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    showMessage("Nie udało się zapisać postępu na tym urządzeniu.", 4);
  }
}

function showMessage(text, seconds = 2.6) {
  const box = $("message");
  box.textContent = text;
  box.classList.add("visible");
  messageUntil = performance.now() + seconds * 1000;
}

function itemNear() {
  return objects.find((object) => object.room === state.room && !state.collected.includes(object.id)
    && Math.hypot(object.x - state.x, object.y - state.y) < 105);
}

function interact() {
  const item = itemNear();
  if (item) {
    state.collected.push(item.id);
    showMessage(`Zebrano: ${item.label}`);
    save();
    updateUI();
    return;
  }
  if (state.room === "reef" && state.x < 185) {
    state.oxygen = 100;
    showMessage("Uzupełniono tlen w bazie nurka.");
    save();
    updateUI();
    return;
  }
  showMessage("Podpłyń bliżej przedmiotu lub stacji tlenu.");
}

function moveTo(room, x) {
  if (room === "deep" && !state.collected.includes("key")) {
    state.x = W - 82;
    showMessage("Przejście do głębi wymaga klucza znalezionego przy wraku.", 3.5);
    return;
  }
  state.room = room;
  state.x = x;
  state.y = Math.max(160, Math.min(680, state.y));
  save();
  updateUI();
  showMessage(rooms[room].name, 1.6);
}

function update(dt, time) {
  if (!$("inventory").hidden) return;
  const dx = Number(held.has("right")) - Number(held.has("left"));
  const dy = Number(held.has("down")) - Number(held.has("up"));
  swimming = dx !== 0 || dy !== 0;
  if (swimming) {
    const norm = Math.hypot(dx, dy);
    const speed = 235;
    state.x += dx / norm * speed * dt;
    state.y += dy / norm * speed * dt;
    if (dx) facing = dx > 0 ? 1 : -1;
  }
  state.y = Math.max(125, Math.min(H - 95, state.y));
  state.oxygen = Math.max(0, state.oxygen - dt * (swimming ? 0.95 : 0.42));
  if (state.oxygen === 0) {
    state.room = "reef";
    state.x = 130;
    state.y = 510;
    state.oxygen = 100;
    showMessage("Zabrakło tlenu. Nurek wrócił do bazy.", 4);
    save();
  }
  const room = rooms[state.room];
  if (state.x > W + 22 && room.right) moveTo(room.right, 66);
  else if (state.x < -22 && room.left) moveTo(room.left, W - 66);
  else state.x = Math.max(room.left ? -24 : 70, Math.min(room.right ? W + 24 : W - 70, state.x));
  if (time - lastSave > 10000) { save(); lastSave = time; }
  $("oxygen").textContent = `${Math.ceil(state.oxygen)}%`;
}

function drawImage(name, x, y, w, h) {
  const image = images[name];
  if (image?.complete && image.naturalWidth) ctx.drawImage(image, x, y, w, h);
}

function drawBackground() {
  const room = state.room;
  const background = images[rooms[room].background];
  if (background?.complete && background.naturalWidth) ctx.drawImage(background, 0, 0, W, H);
  else { ctx.fillStyle = "#0b587d"; ctx.fillRect(0, 0, W, H); }
  if (room === "wreck") {
    ctx.fillStyle = "#05172655";
    ctx.fillRect(0, 0, W, H);
    drawImage("wreck", 55, 180, 810, 535);
  }
  if (room === "deep") {
    ctx.fillStyle = "#00101f79";
    ctx.fillRect(0, 0, W, H);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#042b420a");
  grad.addColorStop(1, "#01122248");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

function drawLabel(text, x, y, emphasized = false) {
  ctx.font = `${emphasized ? 22 : 18}px system-ui`;
  const width = ctx.measureText(text).width + 26;
  ctx.fillStyle = "#041d2ad9";
  ctx.fillRect(x - width / 2, y - 25, width, 34);
  ctx.fillStyle = "#e4faff";
  ctx.textAlign = "center";
  ctx.fillText(text, x, y);
}

function draw(time) {
  drawBackground();
  if (state.room === "reef") {
    ctx.fillStyle = "#051d2acd";
    ctx.fillRect(18, 445, 170, 114);
    ctx.strokeStyle = "#8cdae3";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 445, 170, 114);
    drawLabel("BAZA · TLEN", 103, 499);
  }
  for (const object of objects) {
    if (object.room !== state.room || state.collected.includes(object.id)) continue;
    const image = images[object.image];
    const ratio = image?.naturalWidth && image?.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
    const height = object.size / ratio;
    ctx.shadowColor = "#b3f7ff";
    ctx.shadowBlur = 17 + 5 * Math.sin(time / 500);
    drawImage(object.image, object.x - object.size / 2, object.y - height / 2, object.size, height);
    ctx.shadowBlur = 0;
    if (Math.hypot(object.x - state.x, object.y - state.y) < 105) drawLabel(`E · ${object.label}`, object.x, object.y - 56, true);
  }
  ctx.save();
  ctx.translate(state.x, state.y + (swimming ? Math.sin(time / 175) * 4 : Math.sin(time / 600) * 2));
  ctx.scale(facing, 1);
  ctx.rotate(swimming ? Math.sin(time / 210) * .035 : 0);
  drawImage("diver", -92, -38, 184, 76);
  ctx.restore();
  if (state.room === "reef" && state.x < 200) drawLabel("E · Uzupełnij tlen", 130, 414);
  if (rooms[state.room].left) drawLabel("◀ " + rooms[rooms[state.room].left].name, 105, 105);
  if (rooms[state.room].right) drawLabel(rooms[rooms[state.room].right].name + " ▶", W - 108, 105);
}

function updateUI() {
  $("room-name").textContent = rooms[state.room].name;
  $("oxygen").textContent = `${Math.ceil(state.oxygen)}%`;
  $("treasures").textContent = String(Number(state.collected.includes("treasure")));
  $("item-count").textContent = String(state.collected.length);
  const list = $("inventory-items");
  list.replaceChildren();
  for (const id of state.collected) {
    const object = objects.find((entry) => entry.id === id);
    if (!object) continue;
    const card = document.createElement("article");
    const img = document.createElement("img");
    img.src = `assets/${object.image}.png`;
    img.alt = "";
    const label = document.createElement("span");
    label.textContent = object.label;
    card.append(img, label);
    list.append(card);
  }
  if (!state.collected.length) list.textContent = "Ekwipunek jest pusty.";
}

function frame(time) {
  const dt = Math.min((time - lastFrame) / 1000 || 0, .05);
  lastFrame = time;
  update(dt, time);
  draw(time);
  if (time > messageUntil) $("message").classList.remove("visible");
  requestAnimationFrame(frame);
}

const keyMap = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
document.addEventListener("keydown", (event) => {
  const dir = keyMap[event.code];
  if (dir) { held.add(dir); event.preventDefault(); }
  if (!event.repeat && (event.code === "KeyE" || event.code === "Space")) { interact(); event.preventDefault(); }
  if (!event.repeat && event.code === "KeyI") $("inventory-toggle").click();
});
document.addEventListener("keyup", (event) => { if (keyMap[event.code]) held.delete(keyMap[event.code]); });
window.addEventListener("blur", () => held.clear());
for (const button of document.querySelectorAll("[data-dir]")) {
  const dir = button.dataset.dir;
  button.addEventListener("pointerdown", (event) => { button.setPointerCapture(event.pointerId); held.add(dir); event.preventDefault(); });
  button.addEventListener("pointerup", () => held.delete(dir));
  button.addEventListener("pointercancel", () => held.delete(dir));
  button.addEventListener("lostpointercapture", () => held.delete(dir));
}
$("touch-action").addEventListener("click", interact);
$("inventory-toggle").addEventListener("click", () => { $("inventory").hidden = !$("inventory").hidden; updateUI(); });
$("inventory-close").addEventListener("click", () => { $("inventory").hidden = true; });
updateUI();
requestAnimationFrame(frame);
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
