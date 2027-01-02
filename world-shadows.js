"use strict";

const worldShadows = (() => {
  const silhouette = new WeakMap();
  const floorLevels = {reef:692,wreck:700,cabin:701,deep:718,arch:700};
  const body = new Path2D("M-18 -9 Q7 -14 24 -14 L25 -21 H-1 Q-9 -21 -7 -12 Q-24 -12 -22 5 L-6 10 H27 L40 6 L48 10 Q68 16 73 1 Q76 -13 63 -18 Q49 -21 44 -10 L36 -10 Q13 1 -18 -9Z");
  const leg = new Path2D("M8 -7 Q-17 -12 -43 -3 L-68 -2 L-79 -5 L-110 -12 L-114 3 L-78 7 L-57 6 L-36 11 L-5 10Z");
  const arm = new Path2D("M26 -3 Q39 -5 43 2 L58 12 L78 9 Q87 11 83 16 L57 21 Q48 21 41 13 L25 13Z");
  const clamp = value => Math.max(0,Math.min(1,value));

  function depthStrength(gap) {
    const near=clamp(1-gap/375);
    return near*near*(3-2*near);
  }

  function castEllipse(x,y,width,height,opacity) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width,height);
    const shade=ctx.createRadialGradient(0,0,.12,0,0,1);
    shade.addColorStop(0,"#020a13");
    shade.addColorStop(.58,"#020a13b8");
    shade.addColorStop(1,"#020a1300");
    ctx.globalAlpha*=opacity;
    ctx.fillStyle=shade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  function darkSprite(image) {
    if(!image?.complete || !image.naturalWidth) return null;
    if(!silhouette.has(image)){
      const buffer=document.createElement("canvas");
      buffer.width=128;
      buffer.height=Math.max(1,Math.round(128*image.naturalHeight/image.naturalWidth));
      const ink=buffer.getContext("2d");
      ink.drawImage(image,0,0,buffer.width,buffer.height);
      ink.globalCompositeOperation="source-in";
      ink.fillStyle="#020b15";
      ink.fillRect(0,0,buffer.width,buffer.height);
      silhouette.set(image,buffer);
    }
    return silhouette.get(image);
  }

  function pickup(object,image){
    const mask=darkSprite(image);
    if(!mask) return;
    const height=object.size*image.naturalHeight/image.naturalWidth;
    const floor=object.room==="cabin" ? 553 : floorLevels[object.room];
    const distance=Math.max(0,floor-object.y-height*.28);
    const near=depthStrength(distance);
    const width=object.size*(.44+near*.53);
    const depth=height*(.13+near*.22);
    const x=object.x+11+distance*.14;
    const y=floor+3;
    ctx.save();
    ctx.translate(x,y);
    ctx.transform(1,0,-.55,1,0,0);
    ctx.filter=`blur(${1.8+3.1*(1-near)}px)`;
    ctx.globalAlpha=.13+near*.30;
    ctx.drawImage(mask,-width/2,-depth/2,width,depth);
    ctx.restore();
  }

  function diverSilhouette(x,y,near,opacity) {
    if(opacity<.02) return;
    const pose=diver.shadowPose();
    const scale=.30+.70*near;
    ctx.save();
    ctx.translate(x,y);
    ctx.filter=`blur(${1.5+5.0*(1-near)}px)`;
    ctx.globalAlpha*=opacity;
    ctx.scale(pose.facing*scale,scale*.37);
    ctx.rotate(pose.angle*.52);
    ctx.fillStyle="#020b15";
    for(const offset of [Math.PI,0]){
      ctx.save();
      ctx.translate(-7,1);
      ctx.rotate(Math.sin(pose.phase+offset)*(.07+pose.effort*.19)-pose.tuck*.40);
      ctx.fill(leg);
      ctx.restore();
    }
    ctx.fill(body);
    ctx.fill(arm);
    ctx.restore();
  }

  function floor(objects) {
    const bottom=floorLevels[state.room];
    const distance=Math.max(0,bottom-state.y);
    const floorStrength=depthStrength(distance);
    let objectStrength=0;
    for(const object of objects){
      const proximity=1-Math.hypot((state.x-object.x)*1.12,state.y-object.y)/125;
      objectStrength=Math.max(objectStrength,clamp(proximity));
    }
    const near=floorStrength+(1-floorStrength)*objectStrength*.82;
    diverSilhouette(state.x+distance*.16+10,bottom+1,near,.10+near*.34);
  }

  function onSurface(x,y,rx,ry) {
    // Limit the cast to the receiving surface so it does not spill into open water.
    const distance=Math.hypot((state.x-x)*.96,(state.y-y)*1.16);
    const near=clamp(1-distance/(rx+122));
    if(near<=0) return;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.clip();
    const center=Math.max(x-rx*.65,Math.min(x+rx*.65,state.x+distance*.17));
    diverSilhouette(center,y+distance*.028,near,.62*near);
    ctx.restore();
  }

  function boulder(x,y,width) {
    castEllipse(x+18,y+28,width*.74,21,.58);
  }

  return {pickup,floor,onSurface,boulder,castEllipse};
})();
