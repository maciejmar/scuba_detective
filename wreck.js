"use strict";
function drawWreck(time) {
  ctx.save();
  const wreck=images["wreck-detailed"];
  if(wreck.naturalWidth){
    const scale=Math.min(1060/wreck.naturalWidth,670/wreck.naturalHeight);
    const width=wreck.naturalWidth*scale, height=wreck.naturalHeight*scale;
    drawImage("wreck-detailed",(W-width)/2,H-46-height,width,height);
  } else drawImage("wreck",35,38,915,720);
  ctx.restore();
  worldShadows.onSurface(cabinHatch.x,cabinHatch.y,110,65);
  beacon(cabinHatch.x,cabinHatch.y,time,.48);
}
function beacon(x,y,t,intensity=1) {
  ctx.save();
  ctx.globalAlpha*=intensity;
  const halo=ctx.createRadialGradient(x,y,2,x,y,72+8*Math.sin(t*.003));
  halo.addColorStop(0,"#ffdf82ef");
  halo.addColorStop(1,"#ffac3200");
  ctx.fillStyle=halo;
  ctx.fillRect(x-82,y-82,164,164);
  ctx.restore();
}
const cabinKey = {x:543,y:514};
const cabinFurniture = {
  painting: [15,21,91,81],
  lamp: [118,20,43,91],
  map: [268,15,94,99],
  crate: [13,108,83,71],
  skull: [102,114,61,62],
  candle: [166,113,36,72],
  book: [207,114,63,76],
  cabinet: [270,116,97,128],
  bottle: [14,369,46,94],
  sheet: [65,379,66,74],
  desk: [233,244,135,102],
  cushion: [177,490,105,66],
  wheel: [281,427,89,124],
};

let furnitureAtlas;
function cabinProp(name,x,y,width,foreshortening=1){
  const source=images["cabin-props"];
  if(!source?.complete || !source.naturalWidth) return;
  if(!furnitureAtlas){
    // Interpret the black backing of the imported sprite sheet as transparent.
    const texture=document.createElement("canvas");
    texture.width=source.naturalWidth;
    texture.height=source.naturalHeight;
    const pixels=texture.getContext("2d",{willReadFrequently:true});
    pixels.drawImage(source,0,0);
    const frame=pixels.getImageData(0,0,texture.width,texture.height);
    for(let i=0;i<frame.data.length;i+=4){
      const brightness=Math.max(frame.data[i],frame.data[i+1],frame.data[i+2]);
      if(brightness<13) frame.data[i+3]*=Math.max(0,(brightness-4)/9);
    }
    pixels.putImageData(frame,0,0);
    furnitureAtlas=texture;
  }
  const [sx,sy,sw,sh]=cabinFurniture[name];
  ctx.drawImage(furnitureAtlas,sx,sy,sw,sh,x,y,width,width*sh/sw*foreshortening);
}

function cabinShadow(x,y,radius,depth){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,depth/radius);
  const shadow=ctx.createRadialGradient(0,0,1,0,0,radius);
  shadow.addColorStop(0,"#050d11b5");
  shadow.addColorStop(1,"#050d1100");
  ctx.fillStyle=shadow;
  ctx.fillRect(-radius,-radius,2*radius,2*radius);
  ctx.restore();
}

function drawCabin(time) {
  ctx.fillStyle="#09191c";
  ctx.fillRect(0,0,W,H);
  drawImage("cabin-114256",54,0,1044,H);
  const light=ctx.createRadialGradient(515,326,30,515,326,410);
  light.addColorStop(0,"#93e4eb26");
  light.addColorStop(1,"#3d9bb400");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,W,H);
  cabinProp("painting",297,264,111);
  cabinProp("map",585,291,94);

  cabinShadow(663,594,91,18);
  cabinProp("cabinet",607,407,144);

  cabinShadow(289,650,94,23);
  cabinProp("crate",228,545,126);
  cabinProp("skull",245,520,49);

  cabinShadow(525,684,151,28);
  cabinProp("desk",388,523,237);
  worldShadows.onSurface(511,550,107,23);
  cabinProp("sheet",474,532,53,.42);
  cabinProp("book",562,500,49);
  cabinProp("bottle",419,465,35);
  cabinProp("lamp",448,455,39);
  cabinProp("candle",395,496,21);

  cabinShadow(710,674,93,26);
  cabinProp("wheel",651,535,86);
  cabinProp("cushion",724,632,95);

  if(!state.collected.includes("key")) beacon(cabinKey.x,cabinKey.y,time,.30);
}
function drawStation(time) {
  worldShadows.castEllipse(127,693,62,13,.44);
  ctx.save();
  ctx.translate(103,510);
  ctx.strokeStyle="#062236";
  ctx.lineWidth=5;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(-40,80,40,130,0,290);
  ctx.stroke();
  for(const x of [-25,5]){
    const metal=ctx.createLinearGradient(x,0,x+23,0);
    metal.addColorStop(0,"#406078");
    metal.addColorStop(.4,"#eaffff");
    metal.addColorStop(1,"#51758a");
    ctx.fillStyle=metal;
    ctx.beginPath();
    ctx.roundRect(x,-45,23,80,10);
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle="#ffbd22";
    ctx.fillRect(x+6,-54,11,9);
  }
  ctx.fillStyle="#092538";
  for(const y of [-27,17]) ctx.fillRect(-30,y,62,9);
  ctx.shadowBlur=14+6*Math.sin(time*.004);
  ctx.shadowColor="#44ffe1";
  ctx.fillStyle="#7effe2";
  ctx.fillRect(-6,-24,14,4);
  ctx.restore();
  worldShadows.onSurface(105,501,27,42);
  drawLabel("Baza · O₂",103,583);
}
