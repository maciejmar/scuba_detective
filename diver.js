"use strict";
// Local coordinates run from the fin tips (-107) to the mask (+74).
const diver = (() => {
  const paths = new Map();
  const ink = "#071d30", rubber = "#12344a", gold = "#ffc414";
  let phase = 0, pitch = 0, turn = 0, effort = 0, reach = 0, breath = 0;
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
  function leg(far) {
    ctx.save();
    const p = phase + (far ? Math.PI : 0);
    const kick = .14 + .25 * effort;
    joint(1,1,.05 + kick * Math.sin(p));
    const suit = far ? "#bf800e" : shade(-8,8,["#fff392",gold,"#da7904"]);
    paint("M4 -9 Q-8 -11 -34 -6 Q-43 0 -33 6 L-2 9 Q8 8 4 -9Z",suit);
    paint("M-12 8 L-15 -8 L-21 -8 L-18 8Z",rubber);
    joint(-34,0,.24 + .23*Math.sin(p-1.3));
    paint("M3 -6 Q-10 -10 -30 -4 L-30 4 L-1 6 Q6 5 3 -6Z",suit);
    paint("M-6 -6 L2 -7 Q10 1 3 6 L-6 6Z",rubber);
    joint(-28,0,-.21+.23*Math.sin(p-2.1));
    paint("M5 -5 L-7 -6 L-41 -11 L-45 -8 L-43 6 L-6 4 L5 5Z",rubber);
    paint("M-10 -4 L-41 -9 L-40 -5 L-17 -1 L-42 2 L-42 5 L-11 2Z",far?"#138995":gold,0);
    paint("M-4 -5 L-4 4",null,2,"#87b6c4");
    ctx.restore();
  }
  function arm(far, suit) {
    ctx.save();
    const wave = Math.sin(phase*.5+(far?Math.PI:0));
    joint(36,2,(far ? .35 : .9) + wave*.14 - reach*.55 - effort*.18);
    paint("M-4 -5 Q-11 3 0 7 L24 5 L24 -5 Q3 -10 -4 -5Z",suit);
    joint(23,0,-.88+wave*.18+reach*.57);
    paint("M-4 -5 L20 -4 L20 4 L-2 5Z",suit);
    paint("M-4 -5 L3 -5 L3 5 L-4 5Z M15 -5 L24 -5 L32 -2 Q35 5 24 4 L15 5Z",rubber);
    if (!far) paint("M16 -5 L16 4",null,3,"#67e4da");
    ctx.restore();
  }
  function draw(dt, vx, vy, direction, time) {
    const speed = Math.min(1,Math.hypot(vx,vy)/220);
    effort += (speed-effort)*(1-Math.exp(-6*dt));
    phase += dt*(2.2+effort*6);
    turn += ((direction===1?0:Math.PI)-turn)*(1-Math.exp(-13*dt));
    pitch += (Math.atan2(vy,Math.abs(vx)+70)*.91-pitch)*(1-Math.exp(-7*dt));
    reach = Math.max(0,reach-dt*2);
    const bob = Math.sin(time*.0024)*3;
    const flip = Math.cos(turn);
    ctx.save();
    ctx.translate(state.x,state.y+bob);
    ctx.scale(Math.sign(flip)*Math.max(.36,Math.abs(flip)),1);
    ctx.rotate(pitch+.034*Math.sin(phase));
    ctx.lineJoin = "round";
    const suit = shade(-11,10,["#fffab7","#ffdb20","#ffb406","#d77704"]);
    leg(true);
    arm(true,"#be810e");
    leg(false);
    paint("M-5 -9 Q13 -16 42 -13 L51 -4 L42 9 Q22 14 -6 8Z",suit);
    paint("M0 -11 L8 -12 L10 9 L2 10Z M25 -13 L32 -14 L28 10 L21 10Z",rubber);
    paint("M5 -12 Q-4 -20 6 -26 L35 -26 Q47 -21 36 -13Z",shade(-26,-13,["#ecffff","#83acb9","#335368"]));
    paint("M11 -26 L11 -13 M31 -26 L31 -13 M41 -20 L46 -20",null,4,rubber);
    paint("M42 -9 Q46 -30 62 -25 Q75 -22 71 -5 L65 2 L51 3Z",rubber);
    paint("M46 -15 L59 -15 L58 -10 L45 -10Z",gold);
    paint("M58 -20 Q68 -23 75 -18 L73 -7 Q62 -3 58 -10Z",shade(-21,-6,["#edffff","#35cedb","#135174"]),2);
    paint("M63 -18 L60 -12 M69 -19 L65 -11",null,2,"#d4ffff");
    paint("M44 -20 C17 -9 51 24 69 -2",null,4,ink);
    paint("M66 -5 L73 -5 L74 1 L67 2Z","#9cbac1");
    arm(false,suit);
    ctx.restore();
    breath += dt;
    if (breath > 2.45) {
      breath = 0;
      for(let i=0;i<7;i++) bubbles.push({x:state.x+flip*69*Math.cos(pitch),y:state.y+bob+69*Math.sin(pitch),age:-i*.065,r:1+Math.random()*3});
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
  return {draw, grab(){reach=1;}, reset(){bubbles=[];}};
})();
