"use strict";
// Local coordinates run from the fin tips (-107) to the mask (+74).
const diver = (() => {
  const paths = new Map();
  const ink = "#071d30", rubber = "#12344a", gold = "#ffc414";
  let phase = 0, pitch = 0, effort = 0, reach = 0, breath = 0;
  let yaw = 1;
  let bubbles = [];
  function paint(d, fill, width = 1.5, stroke = ink) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (width) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(path); }
  }
  function shade(top, bottom, colors) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function joint(x,y,a) {
    ctx.translate(x,y);
    ctx.rotate(a);
  }
  const dark = "#071925", teal = "#55f4ed";
  const neoprene = (a,b) => shade(a,b,["#507187","#183649","#081b2a","#284357"]);
  const yellow = (a,b) => shade(a,b,["#fff6a0","#ffdc25","#ffb409","#b84e08"]);
  function leg(far) {
    ctx.save();
    const p = phase + (far ? Math.PI : 0);
    const swing = .12 + .25*effort;
    joint(-5,far ? 0 : 1,-.12+swing*Math.sin(p));
    const suit = far ? "#b97716" : yellow(-10,9);
    // Taper from the hip to the patella, overlapping the shin at the joint.
    paint("M6 -7 C-5 -14 -18 -9 -27 -6 L-39 -4 Q-45 0 -39 5 C-25 5 -19 10 -5 9 Q9 10 6 -7Z",neoprene(-10,8),1);
    paint("M0 -8 C-13 -12 -20 -6 -32 -5 L-29 1 Q-14 -4 -8 3 L0 5Z",suit,0);
    paint("M-12 -6 Q-21 -6 -27 -3",null,.9,far?rubber:"#fff5a8");
    joint(-37,0,.32+.29*Math.sin(p-1.42));
    paint("M4 -4 Q-4 -9 -17 -5 L-34 -3 L-34 3 Q-24 2 -12 5 L1 5 Q6 4 4 -4Z",neoprene(-6,5),1);
    paint("M-5 -5 Q-11 -7 -25 -3 L-25 0 Q-16 -1 -9 2Z",suit,0);
    paint("M5 0 Q1 3 -5 1 L-8 5 Q1 9 5 5Z",rubber,1);
    paint("M-1 4 L-5 4 M-19 -3 L-20 1",null,.85,"#9cc6c6");
    joint(-31,0,-.18+.20*Math.sin(p-2.45));
    paint("M4 -4 Q-2 -8 -12 -4 L-17 1 L-9 5 L5 3Z",neoprene(-5,4),1);
    paint("M0 -5 L-3 3",null,2,far?"#568396":teal);
    joint(-10,0,.18*Math.sin(p-2.95));
    paint("M2 -4 C-11 -6 -22 -12 -39 -9 L-35 -3 L-41 4 Q-19 2 -1 5Z",neoprene(-10,5),1);
    paint("M-4 -3 Q-20 -9 -36 -8 L-33 -5 Q-19 -6 -4 -1Z M-5 2 L-35 1 L-37 3 L-6 4Z",far?"#269ca3":gold,0);
    paint("M-9 0 L-29 -2",null,.85,"#6997a8");
    ctx.restore();
  }

  function torso() {
    // Rounded seat, lumbar curve and wider rib cage under the buoyancy vest.
    paint("M-18 -4 C-15 -15 -6 -16 3 -13 C15 -9 24 -16 38 -14 Q46 -13 51 -6 L46 5 Q41 14 29 13 C16 12 13 8 1 10 L-9 9 Q-20 6 -18 -4Z",neoprene(-14,10),1.2);
    paint("M-17 -5 Q-13 -16 0 -12 Q5 -11 8 -11 L8 0 Q1 -6 -6 -4 L-17 -2Z",yellow(-13,2),0);
    paint("M-16 -8 Q-10 -14 -3 -12",null,1,"#fff4a8");
    paint("M-1 6 Q3 2 1 -5",null,.9,"#527387");
    paint("M6 -11 Q9 0 5 9 L14 9 Q17 1 15 -12Z",dark,1);
    paint("M8 -4 L14 -4 L14 3 L8 3Z","#90a8aa",.7);
    paint("M9 -2 L13 -2 L13 1 L9 1Z",ink,0);
    paint("M15 -8 L42 -13 Q52 -6 43 7 Q36 17 14 9 Q21 0 15 -8Z",yellow(-11,14),1);
    paint("M16 -12 Q27 -19 42 -15 L46 -9 Q32 -4 30 12 L21 10 L24 0 L17 2Z",neoprene(-14,9),1);
    paint("M18 -6 L26 -8 M18 -3 L24 -5",null,1,"#80a2af");
    // Brushed cylinder, mounting bands and valve.
    paint("M-2 -14 Q-6 -22 2 -26 L34 -26 Q41 -26 42 -20 Q42 -14 36 -13 L3 -13Z",shade(-26,-13,["#7399af","#f5ffff","#93b6c4","#456275","#132f42"]),1.2);
    paint("M1 -25 L1 -14 M32 -25 L32 -14",null,3,rubber);
    paint("M10 -26 L10 -13 M26 -26 L26 -13",null,3.8,dark);
    paint("M5 -23 L8 -23 M13 -23 L23 -23 M35 -23 L37 -23",null,1,"white");
    paint("M15 -21 L22 -21 L22 -17 L15 -17Z",gold,.5);
    paint("M41 -22 L46 -22 L46 -18 L41 -18Z","#76939e",1);
    paint("M44 -23 L44 -26",null,3,"#ff7538");
  }

  function head() {
    ctx.save();
    joint(44,-5,-pitch*.27+.035*Math.sin(phase*.5));
    paint("M-3 -5 L10 -9 L16 4 L1 10Z",rubber,1);
    paint("M6 2 C1 -7 5 -18 15 -19 C24 -21 31 -14 31 -6 L28 4 Q28 11 22 11 Q10 10 6 2Z",neoprene(-19,10),1.2);
    paint("M7 -12 Q13 -22 24 -16 Q14 -17 11 -10 L9 -4 L6 -5Z",gold,0);
    paint("M9 -14 Q15 -20 22 -17",null,1,"#fffbc1");
    paint("M19 -12 Q30 -15 30 -5 L32 1 L29 2 Q28 11 22 9 L17 4Z",shade(-9,9,["#ffda9d","#ef9650","#993924"]),.9);
    paint("M5 -6 L20 -10 L20 -6 L6 -3Z","#83a9b5",.85);
    paint("M10 -5 A3.5 3.5 0 1 0 17 -5 A3.5 3.5 0 1 0 10 -5",dark,.8);
    paint("M12 -5 L15 -5",null,1.5,gold);
    paint("M17 -10 Q18 -14 29 -13 Q35 -13 34 -8 L33 -3 Q32 0 28 -2 Q20 3 18 -3Z",dark,1);
    paint("M20 -10 Q25 -13 32 -11 L31 -4 L28 -5 Q22 0 21 -4Z",shade(-12,-2,["#defeff","#38e3ed","#00718e","#064259"]),.75,"#79f8ff");
    paint("M25 -10 L22 -6 M29 -10 L27 -7",null,1.2,"#efffff");
    paint("M30 4 C21 18 -5 18 -1 -14",null,3.3,dark);
    paint("M30 4 C21 18 -5 18 -1 -14",null,.8,"#668896");
    paint("M24 4 A4 4 0 1 0 32 4 A4 4 0 1 0 24 4",rubber,1);
    paint("M26 4 L30 4",null,2,teal);
    ctx.restore();
  }

  function arm(far,armed,aimReady) {
    ctx.save();
    const wave=Math.sin(phase*.5+(far?Math.PI:0));
    const stretch=Math.sin(reach*Math.PI);
    const a=armed ? (far ? .36:.85)+harpoon.recoil*.19 :
      (far ? .45:1.04)+wave*.16-stretch*.68-effort*.22;
    joint(37,2,a);
    const suit=far?"#be770f":yellow(-8,7);
    paint("M-6 -4 Q-2 -11 8 -7 Q14 -5 25 -4 Q30 1 24 5 L13 5 Q-8 10 -6 -4Z",suit,1);
    paint("M-6 -3 Q-4 -9 3 -8 L7 -6 Q0 -3 2 6 Q-8 6 -6 -3Z",rubber,.7);
    paint("M6 -5 L8 4 M9 -5 L11 4",null,1.3,ink);
    joint(24,0,armed ? -a+(far ? .28:-.13) : -.85+.15*wave+stretch*.53);
    paint("M-3 -4 Q5 -7 20 -3 L21 3 L2 5 Q-7 5 -3 -4Z",neoprene(-5,5),1);
    paint("M2 -4 Q7 -5 16 -3 L14 1 L4 2Z",suit,0);
    if(!far) paint("M14 -5 L19 -5 L19 4 L14 4Z",teal,1.2);
    joint(23,0,armed ? (far?-.28:.13) : .08);
    if(armed&&!far) harpoon.mount(aimReady);
    paint(armed ? "M-4 -3 L1 -5 Q6 -5 6 -2 L5 3 Q3 6 -5 3Z" :
      "M-4 -3 L2 -5 L6 -5 L5 -3 Q14 -3 11 1 Q8 5 -4 3Z",neoprene(-5,4),1);
    paint("M0 -3 L3 -3 M0 -1 L4 -1",null,.7,"#7da2aa");
    ctx.restore();
  }

  function draw(dt, vx, vy, direction) {
    const speed = Math.min(1,Math.hypot(vx,vy)/220);
    effort += (speed-effort)*(1-Math.exp(-6*dt));
    phase += dt*(2.2+effort*6);
    pitch += (Math.atan2(vy,Math.abs(vx)+70)*.91-pitch)*(1-Math.exp(-7*dt));
    reach = Math.max(0,reach-dt*2);
    const bob = Math.sin(breath*2.56)*2.6;
    // Shorten the silhouette through the turn, keeping the mask round.
    yaw += Math.max(-dt*8,Math.min(dt*8,direction-yaw));
    const flip = yaw < 0 ? -1 : 1;
    const length = 1-.72*(1-yaw*yaw);
    const turning = 1-Math.abs(yaw);
    ctx.save();
    ctx.translate(state.x,state.y+bob);
    ctx.scale(flip,1);
    ctx.rotate(pitch+.034*Math.sin(phase));
    ctx.lineJoin = "round";
    ctx.lineCap="round";
    const armed=state.equipped==="harpoon";
    ctx.save();
    ctx.scale(length,1);
    leg(true);
    arm(true,armed);
    leg(false);
    torso();
    ctx.restore();
    ctx.save();
    ctx.translate(59*(length-1),-turning*3);
    if(turning>.65) {
      // Front view at the middle of a reversal.
      joint(58,-10,0);
      paint("M-12 0 C-14 -20 14 -20 12 0 Q11 13 0 14 Q-11 13 -12 0Z",neoprene(-14,13),1);
      paint("M-8 -10 Q0 -16 8 -10",null,2,gold);
      paint("M-11 -5 Q0 -9 11 -5 L9 3 Q4 5 0 1 Q-4 5 -9 3Z",shade(-7,4,["#bdffff","#0ab5cf","#10405c"]),2);
      paint("M-5 -4 L-8 0 M6 -4 L3 0",null,1.3,"white");
      paint("M-4 6 L4 6 L3 10 L-3 10Z",teal,2);
    } else head();
    ctx.restore();
    ctx.scale(length,1);
    arm(false,armed,yaw*direction>.93);
    ctx.restore();
    breath += dt;
    if (breath > 2.45) {
      breath -= 2.45;
      for(let i=0;i<7;i++) bubbles.push({x:state.x+flip*length*69*Math.cos(pitch),y:state.y+bob+69*Math.sin(pitch),age:-i*.065,r:1+Math.random()*3});
    }
    bubbles = bubbles.filter(b => (b.age+=dt)<2);
    ctx.save();
    for(const b of bubbles) {
      if(b.age<0) continue;
      ctx.globalAlpha = .68*(1-b.age/2);
      ctx.strokeStyle="#caffff";
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.arc(b.x+7*Math.sin(6*b.age+b.r),b.y-b.age*(55+b.r*9),b.r+b.age,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  return {draw, grab(){reach=1;}, reset(){bubbles=[];harpoon.reset();}};
})();
