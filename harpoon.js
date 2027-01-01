"use strict";
const harpoon = (() => {
  let shot, requested=false, cooldown=0, flash=0, clock=0;
  const particles=[];
  function fire() {
    if (state.hp && !shove && !diver.fighting && !cooldown && state.equipped==="harpoon" && $("inventory").hidden) requested=true;
  }
  function burst(x,y,n) {
    for(let i=0;i<n;i++){
      const a=i*2.4, speed=24+Math.random()*90;
      particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-38,life:.48});
    }
  }
  function mount(aimReady,roll) {
    // The hand transform includes the diver's pitch, position and facing.
    const recoil=7*Math.sin(Math.min(1,(.78-cooldown)/.28)*Math.PI);
    ctx.save();
    ctx.translate(-13-recoil,-11*roll);
    ctx.translate(0,-4);
    ctx.rotate(-recoil*.012);
    if(requested && aimReady){
      const transform=ctx.getTransform();
      const origin=transform.transformPoint({x:78,y:4});
      const angle=Math.atan2(transform.b,transform.a);
      requested=false;
      sfx.play("launch");
      shot={x:origin.x,y:origin.y,angle,travel:0};
      cooldown=.78;
      burst(origin.x,origin.y,7);
    }
    const img=images.harpoon;
    if(img.naturalWidth){
      // Keep the shaft aligned with the hand as the grip passes behind it.
      const barrel=4+6*roll;
      // Rotate the markings around the shaft without changing its line of travel.
      const face=(offset,opacity)=>{
        ctx.save();
        ctx.globalAlpha=opacity;
        ctx.translate(0,barrel);
        ctx.scale(1,offset);
        ctx.drawImage(img,0,6,80,8,0,-4,80,8);
        if(cooldown<.32){
          ctx.globalAlpha*=1-cooldown/.32;
          ctx.drawImage(img,0,0,80,6,-cooldown*44,-6*roll*offset-4,80,6);
        }
        ctx.restore();
      };
      if(roll>-1) face(1,(1+roll)/2);
      if(roll<1) face(-1,(1-roll)/2);
      const grip=10*Math.abs(roll);
      if(grip>0) {
        ctx.save();
        ctx.translate(0,barrel);
        ctx.scale(1,Math.sign(roll));
        ctx.drawImage(img,0,14,80,10,0,4,80,grip);
        ctx.restore();
      }

    }
    ctx.restore();
  }
  function draw(dt) {
    if(state.equipped!=="harpoon" || !$("inventory").hidden) requested=false;
    clock+=dt;
    cooldown=Math.max(0,cooldown-dt);
    flash=Math.max(0,flash-dt);
    const tx=908, ty=371+Math.sin(clock*1.6)*9;
    ctx.save();
    if(state.room==="reef" && (state.equipped==="harpoon" || shot || flash)){
      ctx.strokeStyle="#143b4a";
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.moveTo(tx,ty);
      ctx.quadraticCurveTo(tx+16,ty+80,tx,ty+160);
      ctx.stroke();
      for(const [i,color] of ["#143448","#ffeecb","#e75332","#fff9d8","#df4423"].entries()){
        ctx.fillStyle=flash?"#87ffed":color;
        ctx.beginPath();
        ctx.arc(tx,ty,27-i*5,0,7);
        ctx.fill();
      }
    }
    if(shot){
      const s=shot, step=dt*780;
      s.travel+=step;
      s.x+=Math.cos(s.angle)*step;
      s.y+=Math.sin(s.angle)*step;
      ctx.save();
      ctx.translate(s.x,s.y);
      ctx.rotate(s.angle);
      const trail=ctx.createLinearGradient(-115,0,0,0);
      trail.addColorStop(0,"#93ffff00");
      trail.addColorStop(1,"#baffffff");
      ctx.fillStyle=trail;
      ctx.fillRect(-115,-1.5,105,3);
      if(images.harpoon.naturalWidth) ctx.drawImage(images.harpoon,9,0,71,6,-70,-4,71,6);
      ctx.restore();
      if(dt && (shark.hit(s.x,s.y,"shot",s.angle) || marine.hit(s.x,s.y,"shot"))){
        burst(s.x,s.y,15);
        shot=null;
      } else if(state.room==="reef" && Math.hypot(s.x-tx,s.y-ty)<29){
        flash=.32;
        showMessage("Cel trafiony!",1);
        burst(tx,ty,24);
        shot=null;
      } else if(s.travel>570 || s.x<0 || s.x>W || s.y<0 || s.y>H) shot=null;
    }
    for(let i=particles.length-1;i>=0;i--){
      const b=particles[i];
      b.life-=dt;
      if(b.life<=0){ particles.splice(i,1); continue; }
      b.x+=b.vx*dt; b.y+=b.vy*dt;
      ctx.globalAlpha=b.life*2;
      ctx.strokeStyle="#ccffff";
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.arc(b.x,b.y,1+3*b.life,0,7);
      ctx.stroke();
    }
    ctx.restore();
  }
  function reset(){ shot=null; particles.length=0; requested=false; cooldown=flash=0; }
  return {mount,fire,draw,reset,get recoil(){return Math.max(0,(cooldown-.52)/.26);}};
})();
