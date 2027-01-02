"use strict";

const marine = (() => {
  const sprite = name => Object.assign(new Image(), {src: "assets/"+name+".png"});
  const fish = ["fish-1","fish-bunte-2","fish-7"].map(sprite);
  const seahorse = sprite("seahorse");
  const ray = sprite("ray3");
  const atlas = sprite("enemies-3");
  const encounters = {
    reef:{type:"jelly",label:"Meduza",x:990,y:245,hp:3},
    deep:{type:"ray",label:"Płaszczka",x:840,y:320,hp:4}
  };
  const solo = {
    reef:[{image:fish[1],x:330,y:550,w:77,pace:.56},{image:seahorse,x:935,y:600,w:40,pace:.38}],
    wreck:[{image:fish[0],x:815,y:345,w:64,pace:.83}],
    deep:[{image:fish[2],x:525,y:410,w:85,pace:.55},{image:fish[0],x:275,y:260,w:69,pace:.71}]
  };
  let enemy, time=0;
  function reset(){
    time=0;
    const template=encounters[state.room];
    enemy=template && {...template, maxHP:template.hp, hp:state.marineHP?.[state.room] ?? template.hp,
      phase:"patrol", age:0, facing:-1};
  }
  function update(dt){
    time+=dt;
    if(!enemy?.hp) return;
    const e=enemy;
    e.age+=dt;
    const dx=state.x-e.x, dy=state.y-e.y;
    if(e.phase==="patrol"){
      const home=encounters[state.room];
      const nx=home.x+Math.sin(time*.7)*94;
      const ny=home.y+Math.sin(time*1.1)*34;
      const ease=1-Math.exp(-dt*3);
      if(Math.abs(nx-e.x)>1) e.facing=Math.sign(nx-e.x);
      e.x+=(nx-e.x)*ease;
      e.y+=(ny-e.y)*ease;
      if(Math.hypot(dx,dy)<(e.type==="ray"?275:125)){
        e.facing=Math.sign(dx)||e.facing;
        e.phase="warn"; e.age=0; e.aim=Math.atan2(dy,dx);
      }
    } else if(e.phase==="warn" && e.age>.65){
      e.phase="attack"; e.age=0;
    } else if(e.phase==="attack"){
      if(e.type==="ray"){
        e.x=Math.max(50,Math.min(W-50,e.x+Math.cos(e.aim)*dt*340));
        e.y=Math.max(125,Math.min(H-85,e.y+Math.sin(e.aim)*dt*340));
      }
      const radius=e.type==="ray"?105:91;
      if(Math.hypot(state.x+facing*36-e.x,state.y-e.y)<radius){
        damageDiver(e.type==="jelly"?"Meduza parzy!":"Płaszczka trafia!");
        e.phase="recover"; e.age=0;
      } else if(e.age>.5){e.phase="recover"; e.age=0;}
    } else if(e.phase==="recover" && e.age>1.3){
      e.phase="patrol"; e.age=0;
    }
  }
  function hit(px,py,kind){
    if(!state.hp || !enemy?.hp) return false;
    const e=enemy;
    const rx=e.type==="ray"?84:48, ry=e.type==="ray"?46:61;
    const distance=Math.hypot((px-e.x)/rx,(py-e.y)/ry);
    if(distance>1) return false;
    shark.splash(px,py,kind);
    e.hp=Math.max(0,e.hp-(kind==="punch"?1:2));
    state.marineHP={...state.marineHP,[state.room]:e.hp};
    e.phase="recover"; e.age=0;
    if(!e.hp) showMessage(e.label+" pokonana",2);
    save();
    return true;
  }
  function draw(){
    const schoolCount={reef:3,wreck:2,deep:2,arch:1,cabin:0}[state.room] ?? 0;
    for(let school=0;school<schoolCount;school++){
      const img=fish[school+(state.room==="deep"?1:0)];
      if(!img.naturalWidth) continue;
      const direction=school%2?1:-1;
      for(let i=0;i<5;i++){
        const course=(time*(32+school*11)+school*370+i*42)%(W+150)-75;
        const x=direction<0?W-course:course;
        const y=170+school*91+(i%3)*20+Math.sin(time*2+i*.9)*8;
        const width=42+school*9+i*2;
        ctx.save();
        ctx.globalAlpha=.77+i*.04;
        ctx.translate(x,y);
        ctx.scale(-direction,1);
        ctx.rotate(.05*Math.sin(time*7+i));
        ctx.drawImage(img,-width/2,-width*.30,width,width*img.naturalHeight/img.naturalWidth);
        ctx.restore();
      }
    }
    for(const f of solo[state.room] ?? []){
      const t=time*f.pace+f.x*.01;
      if(!f.image.naturalWidth) continue;
      const height=f.w*f.image.naturalHeight/f.image.naturalWidth;
      ctx.save();
      ctx.translate(f.x+135*Math.sin(t),f.y+26*Math.sin(t*1.7));
      const heading=Math.cos(t);
      ctx.scale(-Math.sign(heading)*(.44+.56*Math.abs(heading)),1);
      ctx.rotate(.07*Math.sin(t*4));
      ctx.drawImage(f.image,-f.w/2,-height/2,f.w,height);
      ctx.restore();
    }
    if(state.room==="deep" && atlas.naturalWidth){
      // An octopus explores the bottom independently of the ray encounter.
      const bend=Math.sin(time*3);
      ctx.save();
      ctx.translate(650+96*Math.sin(time*.6),654+14*Math.sin(time*1.2));
      ctx.rotate(bend*.072);
      ctx.scale(1+.045*bend,1-.085*bend);
      ctx.drawImage(atlas,625,32,237,263,-68,-111,136,151);
      ctx.restore();
    }
    const e=enemy;
    if(!e?.hp) return;
    ctx.save();
    ctx.translate(e.x,e.y);
    if(e.type==="ray" && ray.naturalWidth){
      ctx.scale(-e.facing,1+.12*Math.sin(time*(e.phase==="attack"?14:5)));
      ctx.rotate(.09*Math.sin(time*4));
      // Align the head and fins with the encounter center. The long tail trails behind.
      const width=235;
      const height=width*ray.naturalHeight/ray.naturalWidth;
      ctx.drawImage(ray,-width*.30,-height/2,width,height);
    } else if(e.type==="jelly" && atlas.naturalWidth){
      const pulse=Math.sin(time*(e.phase==="attack"?13:4));
      ctx.scale(1+.09*pulse,1-.08*pulse);
      // The jellyfish is the second illustration on the imported sheet.
      ctx.beginPath();
      ctx.moveTo(-39,-70);
      ctx.lineTo(39,-70);
      ctx.lineTo(39,68);
      ctx.lineTo(7,68);
      ctx.lineTo(-14,110);
      ctx.lineTo(-39,110);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(atlas,244,23,138,324,-39,-70,78,183);
    }
    ctx.restore();
    const warning=e.phase==="warn" || e.phase==="attack";
    if(warning){
      ctx.save();
      ctx.strokeStyle=e.type==="jelly"?"#da9cff":"#ffd28c";
      ctx.globalAlpha=.38+.25*Math.sin(time*15);
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.ellipse(e.x,e.y,e.type==="jelly"?91:100,68,0,0,Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
    drawLabel(e.label+" "+e.hp+"/"+e.maxHP,e.x,e.y-78);
  }
  return {reset,update,draw,hit};
})();
