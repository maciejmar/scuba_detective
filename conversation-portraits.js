"use strict";

const conversationPortraits = (() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const profiles = [
    {
      speaker:"captain", id:"portrait-captain", file:"assets/gill-captain.png",
      crop:[248,40,348,406], mirrored:true, firstBlink:1020, interval:3800,
      eyes:[
        {x:354,y:165,width:25,height:9,angle:-.42,skin:"#795d4a",shadow:"#443930"},
        {x:415,y:146,width:33,height:11,angle:-.23,skin:"#796559",shadow:"#49403a"},
      ],
    },
    {
      speaker:"nymph", id:"portrait-captain", file:"assets/sea-nymph-portrait.webp",
      mirrored:true, firstBlink:1450, interval:5100,
      eyes:[
        {x:179,y:95,width:32,height:13,angle:.10,skin:"#9a846e",shadow:"#534738"},
        {x:232,y:102,width:24,height:10,angle:.26,skin:"#967d66",shadow:"#503f35"},
      ],
    },
    {
      speaker:"diver", id:"portrait-diver", file:"assets/diver-portrait.png",
      crop:[174,0,880,1027], mirrored:false, firstBlink:2780, interval:4400,
      eyes:[
        {x:424,y:365,width:73,height:23,angle:-.13,skin:"#a07155",shadow:"#684632"},
        {x:583,y:350,width:103,height:25,angle:-.09,skin:"#aa7a60",shadow:"#74503e"},
      ],
    },
  ].map(portrait=>{
    const canvas=document.getElementById(portrait.id);
    const image=new Image();
    image.src=portrait.file;
    return {...portrait,canvas,image,ctx:canvas.getContext("2d"),nextBlink:portrait.firstBlink};
  });

  let portraits=[];
  let startTime=null, frame=0, open=false;
  function paintLid(ctx,eye,amount){
    if(amount<=0) return;
    const {x,y,width,height,angle,skin,shadow}=eye;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    const left=-width/2, right=width/2;
    const top=-height*.64;
    const edge=top+amount*height*1.35;
    const gradient=ctx.createLinearGradient(0,top,0,edge+1);
    gradient.addColorStop(0,shadow);
    gradient.addColorStop(.58,skin);
    gradient.addColorStop(1,shadow);
    ctx.fillStyle=gradient;
    ctx.beginPath();
    ctx.moveTo(left,0);
    ctx.quadraticCurveTo(0,top*2,right,0);
    ctx.quadraticCurveTo(0,edge*2,left,0);
    ctx.fill();
    if(amount>.88){
      ctx.strokeStyle=shadow;
      ctx.lineWidth=Math.max(.65,height*.055);
      ctx.beginPath();
      ctx.moveTo(left,0);
      ctx.quadraticCurveTo(0,edge*2,right,0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paint(portrait,amount){
    const {ctx,canvas,image}=portrait;
    if(!image.complete || !image.naturalWidth) return;
    if(portrait.lastAmount===amount) return;
    portrait.lastAmount=amount;
    const {width,height}=canvas;
    const [x,y,w,h]=portrait.crop ?? [0,0,image.naturalWidth,image.naturalHeight];
    ctx.clearRect(0,0,width,height);
    ctx.save();
    if(portrait.mirrored){
      ctx.translate(width,0);
      ctx.scale(-1,1);
    }
    ctx.scale(width/w,height/h);
    ctx.translate(-x,-y);
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(image,x,y,w,h,x,y,w,h);
    for(const eye of portrait.eyes) paintLid(ctx,eye,amount);
    ctx.restore();
  }

  function render(now){
    if(!open) return;
    if(startTime===null) startTime=now;
    const elapsed=now-startTime;
    for(const portrait of portraits){
      let blink=0;
      if(!reducedMotion.matches){
        const position=(elapsed-portrait.nextBlink)/225;
        if(position>=1){
          portrait.nextBlink=elapsed+portrait.interval+Math.random()*1800;
        } else if(position>0){
          blink=position<.42 ? Math.sin(Math.PI*position/.84)
            : Math.cos(Math.PI*(position-.42)/1.16);
        }
      }
      paint(portrait,blink);
    }
    frame=reducedMotion.matches ? 0 : requestAnimationFrame(render);
  }

  return {
    start(speaker){
      open=true;
      startTime=null;
      portraits=profiles.filter(profile=>profile.speaker===speaker || profile.speaker==="diver");
      for(const portrait of portraits){
        portrait.nextBlink=portrait.firstBlink;
        portrait.lastAmount=null;
        portrait.ctx.clearRect(0,0,portrait.canvas.width,portrait.canvas.height);
      }
      if(reducedMotion.matches){
        const active=portraits;
        Promise.allSettled(active.map(p=>p.image.decode())).then(()=>{
          if(open && portraits===active) render(performance.now());
        });
      }else if(!frame) frame=requestAnimationFrame(render);
    },
    stop(){
      open=false;
      cancelAnimationFrame(frame);
      frame=0;
    },
  };
})();
