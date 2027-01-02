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
  cabin: { name: "Kajuta kapitana", background: "reef", left: "wreck", right: null },
  deep: { name: "Głębia", background: "stone-trench", left: "wreck", right: "arch" },
  arch: { name: "Starożytny łuk", background: "ancient-arch", left: "deep", right: null },
};

const objects = [
  { id: "harpoon", room: "reef", x: 535, y: 363, label: "Harpun", image: "harpoon", size: 106 },
  { id: "scroll", room: "reef", x: 810, y: 543, label: "Dziennik kapitana", image: "captain-map", size: 76,
    reading: { image: "captain-map-note.webp", text: "Zemsta jest słodka kapitanie Black. Nie chciałeś się z nami podzielić." } },
  { id: "compass", room: "reef", x: 630, y: 619, label: "Kompas", image: "compass", size: 70 },
  { id: "tube", room: "wreck", x: 332, y: 620, label: "Mosiężna luneta", image: "tube", size: 104 },
  { id: "wreck-parchment", room: "wreck", x: 670, y: 628, label: "Kawałek pergaminu", image: "wreck-parchment", size: 90,
    reading: { image: "wreck-parchment-note.webp", text: "W złotym świetle na burcie szukaj wejścia do kajuty. Tam zostawiłem klucz." } },
  { id: "key", room: "cabin", x: cabinKey.x, y: cabinKey.y, label: "Klucz do głębi", image: "key", size: 85 },
  { id: "hammer", room: "deep", x: 572, y: 655, label: "Młotek", image: "hammer", size: 67 },
  { id: "treasure", room: "deep", x: 850, y: 576, label: "Skarb z głębi", image: "compass", size: 81 },
];

const images = {harpoon:new Image()};
images.shark=new Image();
images.shark.src="assets/shark-2.png";
images.harpoon.src="assets/harpoon.svg";
for (const name of ["reef", "deep", "wreck", "wreck-detailed", "cabin-114256", "cabin-props", "stone-trench", "gill-captain", "boulder", "hammer", "captain-map", "compass", "tube", "wreck-parchment", "key"]) {
  const image = new Image();
  image.src = `assets/${name}.png`;
  images[name] = image;
}

images["ancient-arch"] = new Image();
images["ancient-arch"].src = "assets/ancient-arch.webp";
images["sea-nymph"] = new Image();
images["sea-nymph"].src = "assets/sea-nymph.webp";

function initialState() {
  return { hp:3, rockMoved:false, marineHP:{}, sharkHP:6, spears:[], room: "reef", x: 370, y: 495, oxygen: 100, collected: [] };
}

function load(saved) {
  try {

    if (!saved || !Object.hasOwn(rooms,saved.room) || !Array.isArray(saved.collected)) return initialState();
    const equipped = objects.find(object => object.id === saved.equipped && !object.reading);
    return {
      room: saved.room,
      rockMoved:saved.rockMoved===true || saved.collected.includes("hammer"),
      marineHP:Object.fromEntries([["reef",3],["deep",4]].filter(([room,max])=>
        Number.isInteger(saved.marineHP?.[room]) && saved.marineHP[room]>=0 && saved.marineHP[room]<=max
      ).map(([room])=>[room,saved.marineHP[room]])),
      hp: Number.isInteger(saved.hp) && saved.hp>=0 && saved.hp<=3 ? saved.hp : 3,
      sharkHP: Number.isInteger(saved.sharkHP) && saved.sharkHP>=0 && saved.sharkHP<=6 ? saved.sharkHP : 6,
      spears: Array.isArray(saved.spears) ? saved.spears.slice(0,3) : [],
      equipped: equipped && saved.collected.includes(equipped.id) ? equipped.id : null,
      x: Math.max(75, Math.min(W - 75, Number(saved.x) || 370)),
      y: Math.max(115, Math.min(H - 85, Number(saved.y) || 495)),
      oxygen: Math.max(1, Math.min(100, Number(saved.oxygen) || 100)),
      collected: saved.collected.filter((id) => objects.some((object) => object.id === id)),
    };
  } catch {
    return initialState();
  }
}

let state = initialState();
let vx=0, vy=0, ready=false, resetting=false;
const cabinHatch={x:875,y:482};
const hatchNear=()=>state.room==="wreck" && Math.hypot(state.x-cabinHatch.x,state.y-cabinHatch.y)<110;
let facing = 1;
let swimming = false;
let messageUntil = 0;
let lastFrame = 0;
let lastSave = 0;
const held = new Set();

function save() {
  if (ready && !resetting) return progress.write(SAVE_KEY,state);
}

function showMessage(text, seconds = 2.6) {
  const box = $("message");
  box.textContent = text;
  box.classList.add("visible");
  messageUntil = performance.now() + seconds * 1000;
}

function itemNear() {
  return objects.find((object) => object.room === state.room && !state.collected.includes(object.id)
    && (object.id!=="hammer" || state.rockMoved)
    && Math.hypot(object.x - state.x, object.y - state.y) < 105);
}

function damageDiver(message){
  if(!state.hp) return;
  sfx.play("hurt");
  shove=null;
  state.hp--;
  updateUI();
  save();
  if(!state.hp){
    held.clear();
    harpoon.reset();
    $("message").classList.remove("visible");
  } else showMessage(message+" Pozostało "+state.hp+" / 3",1);
}

function atBase() {
  return state.room==="reef" && Math.hypot(state.x-103,state.y-510)<120;
}

const rock={x:572,y:656,width:146,travel:149};
const shoveTime=1.85;
let shove=null;
const rockNear=()=>state.room==="deep" && !state.rockMoved &&
  state.x<rock.x-53 && Math.hypot(state.x-(rock.x-126),state.y-rock.y)<86;
function easePush(t){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}
function rockOffset(){
  return state.rockMoved ? rock.travel : shove ? rock.travel*easePush((shove.age-.43)/1.16) : 0;
}
function pushPose(){
  return shove ? easePush(shove.age/.42)*(1-easePush((shove.age-1.6)/.25)) : 0;
}
function startShove(){
  if(diver.fighting) return;
  facing=1;
  diver.reset(facing);
  vx=vy=0;
  shove={age:0,x:state.x,y:state.y};
}
function advanceShove(dt){
  shove.age+=dt;
  const approach=easePush(shove.age/.43);
  state.x=shove.x+(rock.x-146-shove.x)*approach+rockOffset();
  state.y=shove.y+(rock.y+7-shove.y)*approach;
  if(shove.age>=shoveTime){
    shove=null;
    state.rockMoved=true;
    save();
    showMessage("Pod skałą był młotek.");
  }
}
const captainNear=()=>{
  const captainDistance=Math.hypot(state.x-390,state.y-620);
  return state.room==="deep" && captainDistance<130 &&
    (!rockNear() || captainDistance<Math.hypot(state.x-(rock.x-126),state.y-rock.y));
};
const nymph = {x:462, floor:706, height:223};
const nymphNear = () => state.room==="arch" &&
  Math.hypot((state.x-nymph.x)*1.25, state.y-(nymph.floor-nymph.height*.53))<135;

function interact() {
  if(!ready || resetting || !state.hp || shove || captainChat.open || !$("inventory").hidden) return;
  if(captainNear() && !itemNear()) {
    captainChat.show();
    return;
  }
  if(nymphNear()) { captainChat.show("nymph"); return; }
  if(rockNear()) { startShove(); return; }
  if(hatchNear()) { moveTo("cabin",150); return; }
  const item = itemNear();
  if (item) {
    diver.grab();
    state.collected.push(item.id);
    if(item.id==="harpoon") { state.equipped=item.id; showMessage("Harpun gotowy · F lub spacja, by strzelić"); }
    else showMessage(item.id==="treasure" ? "Skarb odzyskany! Wyprawa zakończona." : `Zebrano: ${item.label}`);
    save();
    updateUI();
    return;
  }
  if (atBase()) {
    state.oxygen = 100;
    state.hp=3;
    showMessage("Uzupełniono tlen i zdrowie.");
    save();
    updateUI();
    return;
  }
  showMessage("Podpłyń bliżej przedmiotu lub stacji tlenu.");
}

function moveTo(room, x) {
  if (room === "deep" && state.room !== "arch" && !state.collected.includes("key")) {
    state.x = W - 82;
    vx = 0;
    showMessage("Przejście do głębi wymaga klucza z kajuty kapitana.", 3.5);
    return;
  }
  cancelKick();
  shove=null;
  diver.reset(facing);
  if(room==="cabin" || state.room==="cabin") { vx=vy=0; state.y=485; }
  state.room = room;
  state.x = x;
  state.y = Math.max(160, Math.min(680, state.y));
  shark.reset();
  marine.reset();
  save();
  updateUI();
  showMessage(rooms[room].name, 1.6);
}

function update(dt, time) {
  if (resetting || !state.hp || captainChat.open || !$("inventory").hidden) return;
  const dx = Number(held.has("right")) - Number(held.has("left"));
  const dy = Number(held.has("down")) - Number(held.has("up"));
  swimming = dx !== 0 || dy !== 0;
  const speed = 235/Math.max(1,Math.hypot(dx,dy));
  const ease = 1-Math.exp(-dt*8);
  if(shove) advanceShove(dt);
  else {
    if(dx) facing=dx;
    const drive=diver.drive(dt,facing);
    vx += (dx*speed*drive-vx)*ease;
    vy += (dy*speed-vy)*ease;
    state.x += vx*dt;
    state.y += vy*dt;
    if(state.room==="deep"){
      const center=rock.x+rockOffset();
      const depth=Math.hypot((state.x-center)/117,(state.y-(rock.y-13))/59);
      if(depth<1){
        const dx=state.x-center, dy=state.y-(rock.y-13);
        state.x=center+(depth?dx/depth:-117);
        state.y=rock.y-13+(depth?dy/depth:0);
      }
    }
  }
  state.y = Math.max(125, Math.min(H - 95, state.y));
  state.oxygen = Math.max(0, state.oxygen - dt * (swimming ? 0.95 : 0.42));
  if (state.oxygen === 0) {
    diver.reset(facing);
    shark.reset();
    shove=null;
    state.room = "reef";
    marine.reset();
    state.x = 130;
    state.y = 510;
    state.oxygen = 100;
    updateUI();
    showMessage("Zabrakło tlenu. Nurek wrócił do bazy.", 4);
    save();
  }
  const room = rooms[state.room];
  if (state.x > W + 22 && room.right) moveTo(room.right, 66);
  else if (state.x < -22 && room.left) moveTo(room.left, state.room==="cabin" ? cabinHatch.x : W - 66);
  else state.x = Math.max(room.left ? -24 : 70, Math.min(room.right ? W + 24 : W - 70, state.x));
  shark.update(dt);
  if(state.hp) marine.update(dt);
  if (time - lastSave > 10000) { save(); lastSave = time; }
  const oxygenText = `${Math.ceil(state.oxygen)}%`;
  if ($("oxygen").textContent !== oxygenText) $("oxygen").textContent = oxygenText;
}

function drawImage(name, x, y, w, h) {
  const image = images[name];
  if (image?.complete && image.naturalWidth) ctx.drawImage(image, x, y, w, h);
}

function drawBackground(time) {
  const room = state.room;
  const background = images[rooms[room].background];
  if (background?.complete && background.naturalWidth) ctx.drawImage(background, 0, 0, W, H);
  else { ctx.fillStyle = "#0b587d"; ctx.fillRect(0, 0, W, H); }
  if (room === "wreck") {
    ctx.fillStyle = "#05172655";
    ctx.fillRect(0, 0, W, H);
    drawWreck(time);
  }
  if(room==="cabin") drawCabin(time);
  if (room === "deep") {
    ctx.fillStyle = "#00101f79";
    ctx.fillRect(0, 0, W, H);
  }
  corals.draw(room,time);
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

function draw(time,dt) {
  drawBackground(time);
  const localObjects=objects.filter(o=>o.room===state.room&&!state.collected.includes(o.id)&&(o.id!=="hammer"||state.rockMoved));
  worldShadows.floor(localObjects);
  for(const object of localObjects) worldShadows.pickup(object,images[object.image]);
  marine.draw();
  if(state.room==="deep"){
    const captain=images["gill-captain"];
    if(captain.naturalWidth){
      const height=242*captain.naturalHeight/captain.naturalWidth;
      worldShadows.castEllipse(395,708,113,22,.45);
      drawImage("gill-captain",268,716-height,242,height);
      worldShadows.onSurface(445,630,56,30);
      if(captainNear() && !shove) drawLabel("E · Porozmawiaj z kapitanem",390,716-height-14);
    }
  }
  if(state.room==="arch") drawNymph(time);
  if(state.room==="wreck") drawLabel(hatchNear()?"E · Wejdź do kajuty":"Kajuta kapitana",cabinHatch.x,cabinHatch.y-94);
  if(state.equipped==="tube") {
    const light=ctx.createRadialGradient(state.x,state.y,20,state.x,state.y,280);
    light.addColorStop(0,"#ffdf7940");
    light.addColorStop(1,"#ffdf7900");
    ctx.fillStyle=light;
    ctx.fillRect(0,0,W,H);
  }
  if(state.room==="reef") drawStation(time);
  for (const object of localObjects) {
    const image = images[object.image];
    const ratio = image?.naturalWidth && image?.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
    const height = object.size / ratio;
    ctx.shadowColor = "#b3f7ff";
    ctx.shadowBlur = 17 + 5 * Math.sin(time / 500);
    drawImage(object.image, object.x - object.size / 2, object.y - height / 2, object.size, height);
    ctx.shadowBlur = 0;
    if (Math.hypot(object.x - state.x, object.y - state.y) < 105) drawLabel(`E · ${object.label}`, object.x, object.y - 56, true);
  }
  if(state.room==="deep") drawBoulder(time);
  shark.draw();
  harpoon.draw(dt);
  diver.draw(dt,vx,vy,state.equipped==="harpoon",pushPose());
  shark.drawImpacts();
  if(state.equipped==="compass"){
    const target=localObjects[0];
    if(target) drawLabel("◆ "+target.label,target.x,target.y+77);
  }
  if (atBase()) drawLabel("E · Uzupełnij tlen", 130, 414);
  if (rooms[state.room].left) drawLabel("◀ " + rooms[rooms[state.room].left].name, 105, 105);
  if (rooms[state.room].right) drawLabel(rooms[rooms[state.room].right].name + " ▶", W - 108, 105);
}

function drawNymph(time) {
  const sprite=images["sea-nymph"];
  if(!sprite.complete || !sprite.naturalWidth) return;
  const {x,floor,height}=nymph;
  const width=height*sprite.naturalWidth/sprite.naturalHeight;
  worldShadows.castEllipse(x+8,floor+3,width*.64,14,.47);
  ctx.save();
  // Keep the feet planted as the current shifts her upper body.
  ctx.transform(1,0,Math.sin(time*.0016)*.014,1,x,floor);
  ctx.drawImage(sprite,-width/2,-height,width,height);
  ctx.restore();
  worldShadows.onSurface(x,floor-height*.57,width*.34,29);
  if(nymphNear()) drawLabel("E · Porozmawiaj z nimfą",x,floor-height-13);
}

function drawBoulder(time){
  const x=rock.x+rockOffset();
  const sprite=images.boulder;
  const height=sprite.naturalWidth ? rock.width*sprite.naturalHeight/sprite.naturalWidth : 105;
  worldShadows.boulder(x,rock.y,rock.width);
  drawImage("boulder",x-rock.width/2,rock.y-height+28,rock.width,height);
  worldShadows.onSurface(x,rock.y-5,rock.width*.40,Math.min(24,height*.29));
  if(shove && shove.age>.43 && shove.age<1.6){
    ctx.save();
    ctx.fillStyle="#a5a58e";
    for(let i=0;i<11;i++){
      const drift=(shove.age*2+i/11)%1;
      ctx.globalAlpha=.35*(1-drift);
      ctx.beginPath();
      ctx.arc(x-52-drift*78+i*6,rock.y+21-drift*24+5*Math.sin(time*.003+i),2+drift*4,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  } else if(rockNear() && !captainNear()) drawLabel("E · Przepchnij skałę",x,rock.y-height);
}

function updateUI() {
  $("health").textContent="♥ "+state.hp+"/3";
  $("enemy").hidden=state.room!=="wreck";
  $("enemy").textContent=state.sharkHP ? "Rekin "+state.sharkHP+"/6" : "Rekin pokonany";
  $("rematch").hidden=state.room!=="wreck" || !!state.sharkHP || !state.hp || !$("inventory").hidden;
  if(!state.hp || !$("inventory").hidden) cancelKick();
  $("death").hidden=!!state.hp;
  $("inventory-toggle").disabled=!state.hp;
  $("fire").hidden=state.equipped!=="harpoon";
  $("room-name").textContent = rooms[state.room].name;
  $("oxygen").textContent = `${Math.ceil(state.oxygen)}%`;
  $("treasures").textContent = String(Number(state.collected.includes("treasure")));
  $("item-count").textContent = String(state.collected.length);
  const list = $("inventory-items");
  list.replaceChildren();
  for (const id of state.collected) {
    const object = objects.find((entry) => entry.id === id);
    if (!object) continue;
    const card = document.createElement("button");
    card.dataset.item = id;
    if(object.reading){
      card.setAttribute("aria-haspopup","dialog");
      card.onclick=()=>{
        held.clear();
        const reader=$("item-reader");
        const page=$("item-reader-page");
        reader.setAttribute("aria-label",object.label);
        page.alt=object.reading.text;
        page.src=`assets/${object.reading.image}`;
        reader.showModal();
      };
    } else {
      card.setAttribute("aria-pressed",String(state.equipped===id));
      card.onclick=()=>{
        state.equipped=state.equipped===id?null:id;
        updateUI();
        save();
      };
    }
    const img = document.createElement("img");
    img.src = images[object.image].src;
    img.alt = "";
    const label = document.createElement("span");
    label.textContent = object.label;
    card.append(img, label);
    list.append(card);
  }
  $("detail").textContent=({
    hammer:"Młotek znaleziony pod skałą w głębi.",
    harpoon:"Płyń w kierunku celu. Strzelaj klawiszem F, spacją lub przyciskiem Strzał. Na rafie czeka tarcza.",
    compass:"Kompas wskazuje na ekranie pierwsze nieodnalezione znalezisko.",
    tube:"Luneta rozjaśnia otoczenie nurka.",
    key:"Klucz automatycznie otwiera drogę na wschód od wraku.",
    treasure:"Złoty chronometr kapitana. Tajemnica wyprawy rozwiązana."
  })[state.equipped] || "Wybierz przedmiot, by go obejrzeć lub wyposażyć.";
  if (!state.collected.length) list.textContent = "Ekwipunek jest pusty.";
}

// Filter isolated late frames instead of advancing several poses in one draw.
// Follow sustained refresh-rate changes without accumulating catch-up time.
let frameStep = 1/60;
function frame(time) {
  const elapsed = lastFrame ? (time-lastFrame)/1000 : frameStep;
  lastFrame = time;
  if (elapsed>0 && elapsed<.25) {
    const sample = Math.min(elapsed, frameStep*1.5, .05);
    frameStep += (sample-frameStep)*.25;
  }
  const dt = elapsed<=0 || elapsed>=.25 ? 0 : frameStep;
  update(dt, time);
  draw(time,!resetting && state.hp && !captainChat.open && $("inventory").hidden?dt:0);
  if (time > messageUntil) $("message").classList.remove("visible");
  requestAnimationFrame(frame);
}

const keyMap = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
function attack(kind){
  if(ready && !resetting && state.hp && !shove && !captainChat.open && $("inventory").hidden) diver.attack(kind);
}
for(const button of document.querySelectorAll("[data-attack]")){
  if(button.dataset.attack!=="kick") button.addEventListener("click",()=>attack(button.dataset.attack));
}
const kickButton=$("kick");
let kickHold=null;
function startKick(source){
  if(kickHold || !ready || !state.hp || !$("inventory").hidden) return;
  kickButton.classList.add("charging");
  const timer=setTimeout(()=>{
    kickHold.triggered=true;
    kickButton.classList.remove("charging");
    attack("spin");
  },350);
  kickHold={source,timer,triggered:false};
}
function endKick(source,cancel=false){
  if(!kickHold || kickHold.source!==source) return;
  clearTimeout(kickHold.timer);
  const tap=!cancel && !kickHold.triggered;
  kickHold=null;
  kickButton.classList.remove("charging");
  if(tap) attack("kick");
}
function cancelKick(){ endKick(kickHold?.source,true); }
kickButton.addEventListener("pointerdown",e=>{
  if(e.button!==0) return;
  kickButton.setPointerCapture(e.pointerId);
  startKick(e.pointerId);
});
kickButton.addEventListener("pointerup",e=>endKick(e.pointerId));
for(const type of ["pointercancel","lostpointercapture"]){
  kickButton.addEventListener(type,e=>endKick(e.pointerId,true));
}
kickButton.addEventListener("contextmenu",e=>e.preventDefault());
kickButton.addEventListener("click",e=>{ if(e.detail===0) attack("kick"); });
const resetButton=$("test-reset");

resetButton.addEventListener("click",async ()=>{
  if(!ready || resetting) return;
  if(!window.confirm("Rozpocząć od nowa i wyczyścić zapis gry na tym urządzeniu?")) return;
  resetting=true;
  resetButton.disabled=true;
  held.clear();
  cancelKick();
  try{
    const fresh=initialState();
    if(!await progress.write(SAVE_KEY,fresh,{backup:true})) return;
    state=fresh;
    facing=1;
    vx=vy=0;
    shove=null;
    lastSave=performance.now();
    diver.reset(facing);
    shark.reset();
    marine.reset();
    captainChat.reset();
    $("inventory").hidden=true;
    updateUI();
    showMessage("Zapis wyzerowany. Rozpoczynasz na rafie.");
  }finally{
    held.clear();
    resetting=false;
    resetButton.disabled=false;
  }
});

$("restart").addEventListener("click",()=>{
  if(state.hp) return;
  state.hp=3;
  state.oxygen=100;
  vx=vy=0;
  facing=1;
  state.y=510;
  moveTo("reef",130);
});
$("rematch").addEventListener("click",()=>{
  if(state.room!=="wreck" || state.sharkHP || !state.hp || !$("inventory").hidden) return;
  state.sharkHP=6;
  state.spears=[];
  harpoon.reset();
  shark.reset();
  updateUI();
  save();
  showMessage("Rekin wrócił do wraku.",1.5);
});
document.addEventListener("keydown", (event) => {
  if(resetting || !state.hp || captainChat.open || $("item-reader").open) return;
  if(event.code==="KeyL" && !event.repeat) startKick("key");
  const strike={KeyJ:"left",KeyK:"right"}[event.code];
  if(strike && !event.repeat) attack(strike);
  if(event.code==="Escape") $("inventory-close").click();
  if(event.code==="Space" && !$("inventory").hidden) return;
  if(state.equipped==="harpoon" && ["KeyF","Space"].includes(event.code)){
    event.preventDefault();
    if(!event.repeat) harpoon.fire();
    return;
  }
  const dir = keyMap[event.code];
  if (dir) { held.add(dir); event.preventDefault(); }
  if (!event.repeat && (event.code === "KeyE" || event.code === "Space")) { interact(); event.preventDefault(); }
  if (!event.repeat && event.code === "KeyI") $("inventory-toggle").click();
});
document.addEventListener("keyup", (event) => { if(event.code==="KeyL") endKick("key"); if (keyMap[event.code]) held.delete(keyMap[event.code]); });
window.addEventListener("blur", () => { held.clear(); cancelKick(); });
for (const button of document.querySelectorAll("[data-dir]")) {
  const dir = button.dataset.dir;
  button.addEventListener("pointerdown", (event) => { button.setPointerCapture(event.pointerId); held.add(dir); event.preventDefault(); });
  button.addEventListener("pointerup", () => held.delete(dir));
  button.addEventListener("pointercancel", () => held.delete(dir));
  button.addEventListener("lostpointercapture", () => held.delete(dir));
}
$("fire").addEventListener("click",harpoon.fire);
$("touch-action").addEventListener("click", interact);
$("inventory-toggle").addEventListener("click", () => { $("inventory").hidden = !$("inventory").hidden; updateUI(); });
$("inventory-close").addEventListener("click", () => { $("inventory").hidden = true; updateUI(); });
Promise.all([progress.read(SAVE_KEY),images.harpoon.decode().catch(()=>{})]).then(([saved])=>{
  state=load(saved);
  shark.reset();
  marine.reset();
  diver.warmUp();
  ctx.clearRect(0,0,W,H);
  drawBackground(0);
  ready=true;
  resetButton.disabled=false;
  updateUI();
  save();
  requestAnimationFrame(frame);
});
window.addEventListener("pagehide",save);
document.addEventListener("visibilitychange",()=>{ if(document.hidden) save(); });
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
