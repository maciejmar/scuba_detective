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
function drawCabin(time) {
  ctx.fillStyle="#09191c";
  ctx.fillRect(0,0,W,H);
  drawImage("cabin-114256",54,0,1044,H);
  const light=ctx.createRadialGradient(515,326,30,515,326,410);
  light.addColorStop(0,"#93e4eb26");
  light.addColorStop(1,"#3d9bb400");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,W,H);
  if(!state.collected.includes("key")) beacon(785,460,time,.55);
}
function drawStation(time) {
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
  drawLabel("Baza · O₂",103,583);
}
