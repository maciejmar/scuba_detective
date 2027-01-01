"use strict";
function drawWreck(time) {
  ctx.save();
  drawImage("wreck", 35, 38, 915, 720);
  // Sunken cables and a broken mast on the near side.
  ctx.strokeStyle="#09202c";
  ctx.lineWidth=6;
  ctx.beginPath();
  ctx.moveTo(130,286);
  ctx.quadraticCurveTo(580,620,794,167);
  ctx.quadraticCurveTo(920,465,1140,402);
  ctx.stroke();
  ctx.translate(650,485);
  ctx.rotate(.19);
  ctx.globalAlpha=.78;
  ctx.fillStyle="#132a31";
  ctx.fillRect(-168,-57,336,115);
  for(let i=-5;i<5;i++){
    ctx.fillStyle=i%2?"#324348":"#233941";
    ctx.fillRect(-165,11*i,330,9);
  }
  ctx.globalAlpha=1;
  for(const x of [-127,-75,75,127]){
    ctx.beginPath();
    ctx.arc(x,0,17,0,7);
    ctx.fillStyle="#031827";
    ctx.fill();
    ctx.strokeStyle="#a17c46";
    ctx.lineWidth=4;
    ctx.stroke();
    ctx.fillStyle="#49a5aa";
    ctx.fillRect(x-9,-8,9,3);
  }
  ctx.fillStyle="#041726";
  ctx.fillRect(-43,-45,86,96);
  ctx.strokeStyle="#b79050";
  ctx.strokeRect(-43,-45,86,96);
  ctx.strokeStyle="#051e26";
  ctx.lineWidth=7;
  for(const x of [-158,-57,57,158]){
    ctx.beginPath();
    ctx.moveTo(x,-63);
    ctx.lineTo(x-3,62);
    ctx.stroke();
  }
  ctx.restore();
  beacon(650,485,time);
}
function beacon(x,y,t) {
  const halo=ctx.createRadialGradient(x,y,2,x,y,72+8*Math.sin(t*.003));
  halo.addColorStop(0,"#ffdf82ef");
  halo.addColorStop(1,"#ffac3200");
  ctx.fillStyle=halo;
  ctx.fillRect(x-82,y-82,164,164);
}
function drawCabin(time) {
  ctx.save();
  for(let i=0;i<16;i++){
    ctx.fillStyle=i%2?"#173440":"#183943";
    ctx.fillRect(0,i*48,W,46);
  }
  for(const x of [180,570,960]){
    ctx.save();
    ctx.beginPath();
    ctx.arc(x,225,122,0,7);
    ctx.clip();
    drawImage("reef",0,0,W,H);
    ctx.restore();
    for(const [color,width] of [["#081e28",35],["#876642",19],["#d3a25a",3]]){
      ctx.beginPath();
      ctx.arc(x,225,124,0,7);
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.stroke();
    }
  }
  ctx.fillStyle="#0a222d";
  for(const x of [355,752]) ctx.fillRect(x,0,40,H);
  ctx.fillRect(0,630,W,138);
  for(const x of [100,270,440,710,880]){
    ctx.fillStyle="#513e30";
    ctx.fillRect(x,516,152,125);
    ctx.strokeStyle="#926e45";
    ctx.lineWidth=9;
    ctx.strokeRect(x,516,152,125);
    ctx.beginPath();
    ctx.moveTo(x,516);
    ctx.lineTo(x+152,641);
    ctx.stroke();
  }
  beacon(785,460,time);
  ctx.restore();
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
