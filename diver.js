"use strict";
// Local coordinates run from the fin tips (-107) to the mask (+74).
const diver = (() => {
  const paths = new Map();
  const ink = "#071d30", rubber = "#12344a", gold = "#ffc414";
  let phase = 0, pitch = 0, effort = 0, reach = 0, breath = 0;
  // A turn is reversible if the player changes their mind mid-stroke.
  const turnSeconds=1.68;
  let stroke=1, rotation=0, turnRate=0;
  let mirrorAxis=0;
  let roll=1, hips=1, shoulders=1, surface=1;
  let facingSide=1, progress=0, tuck=0, glide=0;
  function smooth(a,b,t) {
    const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }
  // Integrate a cosine speed ramp, keeping angular velocity steady in the middle.
  function flipAngle(t) {
    const duration=1.04, ramp=.21;
    const u=Math.min(duration,t);
    const edge=Math.min(u,duration-u);
    const distance=edge<ramp
      ? .5*(edge-ramp/Math.PI*Math.sin(Math.PI*edge/ramp))
      : edge-.5*ramp;
    const angle=Math.PI*distance/(duration-ramp);
    return u<=duration/2 ? angle : Math.PI-angle;
  }
  function advanceTurn(dt,direction) {
    // Ease through zero when the player reverses input during a turn.
    const target=direction===facingSide ? -1 : 1;
    if(progress===0) turnRate=target;
    const previous=turnRate;
    turnRate+=Math.max(-12*dt,Math.min(12*dt,target-turnRate));
    progress=Math.max(0,progress+dt*(previous+turnRate)*.5/turnSeconds);
    if(progress>=1) { facingSide=-facingSide; progress=0; }
    const t=progress*turnSeconds;
    rotation=flipAngle(t);
    tuck=smooth(0,.60,t)*(1-smooth(.62,1.18,t));
    glide=smooth(.68,1.18,t)*(1-smooth(1.24,turnSeconds,t));
    stroke=1-smooth(0,.34,t)+smooth(1.1,turnSeconds,t);
    // The shoulders start rolling before the fins finish extending.
    shoulders=1-2*smooth(.74,1.50,t);
    roll=1-2*smooth(.79,1.55,t);
    hips=1-2*smooth(.86,1.62,t);
  }
  let bubbles = [];
  const bubbleSoundInterval=()=>Math.random()<.5 ? 3 : 5;
  let bubblesUntilSound=bubbleSoundInterval();
  let strike=null, wind=0, extension=0, guard=0, lean=0;
  let queued=null;
  let spin=0, sweepLeg=0;
  const wake=[];
  function roundhouse(t){
    // Lead with the shoulders, draw in the trailing knee and whip the heel across.
    spin=smooth(.08,.47,t)*(1-smooth(.62,.95,t));
    sweepLeg=smooth(.19,.57,t)*(1-smooth(.65,.94,t));
    shoulders=Math.cos(Math.PI*spin);
    roll=Math.cos(Math.PI*smooth(.12,.52,t)*(1-smooth(.62,.99,t)));
    hips=Math.cos(Math.PI*sweepLeg);
    crouch=smooth(0,.14,t)*(1-smooth(.14,.28,t));
    push=smooth(.12,.27,t)*(1-smooth(.27,.40,t));
    flight=smooth(.15,.55,t)*(1-smooth(.61,.96,t));
    landing=smooth(.80,.97,t)*(1-smooth(.97,1.14,t));
    extension=smooth(.34,.55,t)*(1-smooth(.61,.84,t));
    wind=(1-extension)*smooth(.13,.33,t)*(1-smooth(.76,.97,t));
  }
  function drawWake(dt){
    for(const point of wake) point.age+=dt;
    while(wake.length && wake[0].age>.16) wake.shift();
    ctx.save();
    ctx.lineCap="round";
    for(let i=1;i<wake.length;i++){
      const a=wake[i-1], b=wake[i];
      const fade=1-b.age/.16;
      ctx.globalAlpha=fade*.72;
      ctx.strokeStyle="#acffff";
      ctx.lineWidth=1+fade*3;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  let crouch=0, flight=0, push=0, landing=0;
  function jump(t){
    // Compress, push from the rear leg, float over the strike and absorb the return.
    crouch=smooth(0,.12,t)*(1-smooth(.12,.25,t));
    push=smooth(.12,.24,t)*(1-smooth(.24,.38,t));
    flight=smooth(.13,.43,t)*(1-smooth(.46,.79,t));
    landing=smooth(.66,.80,t)*(1-smooth(.80,.96,t));
  }
  function attack(kind){
    if(progress) return;
    if(strike) {
      queued=kind;
      return;
    }
    strike={kind,age:0,hit:false};
  }
  function animateStrike(dt){
    if(!strike) return;
    strike.age+=dt;
    const kick=strike.kind==="kick";
    const start=strike.combo ? 0 : .28;
    const t=strike.age-start;
    const spinning=strike.kind==="spin";
    const end=spinning ? 1.14 : kick ? .96 : .48;
    const peak=kick ? .415 : .23;
    jump(kick ? t : 0);
    // Rise into guard, load the hip, extend, then retract before lowering.
    guard=(strike.combo?1:smooth(0,start,strike.age))*(1-smooth(end,end+.3,t));
    if(spinning) roundhouse(t);
    else if(kick){
      extension=smooth(.265,peak,t)*(1-smooth(.48,.675,t));
      wind=(1-extension)*smooth(.14,.29,t)*(1-smooth(.65,.84,t));
    } else {
      extension=smooth(.10,peak,t)*(1-smooth(.28,end,t));
      wind=(1-extension)*smooth(0,.12,t);
    }
    if(queued && t>=end && guard>.99){
      strike={kind:queued,age:0,hit:false,combo:true};
      queued=null;
      wind=extension=0;
    } else if(t>=end+.3){
      strike=null;
      if(queued){attack(queued);queued=null;}
    }
  }
  function contact(x,y,kind){
    if(!strike || strike.hit || extension<(kind==="kick" ? .62 : .78) || !$("inventory").hidden) return;
    const point=ctx.getTransform().transformPoint({x,y});
    strike.hit=shark.hit(point.x,point.y,kind) || marine.hit(point.x,point.y,kind);
  }
  function paint(d, fill, width = 1.5, stroke = ink) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    // Blend only the two sides of the fabric, never the positions of joints.
    const blend=smooth(-.4,.4,surface);
    const alpha=ctx.globalAlpha;
    if(fill) ctx.fillStyle=fill;
    if(width) {ctx.lineWidth=width; ctx.strokeStyle=stroke;}
    if(blend>0) {
      ctx.globalAlpha=alpha*blend;
      if(fill) ctx.fill(path);
      if(width) ctx.stroke(path);
    }
    if(blend<1) {
      ctx.save();
      if(mirrorAxis) ctx.translate(0,2*mirrorAxis);
      ctx.scale(1,-1);
      ctx.globalAlpha=alpha*(1-blend);
      if(fill) ctx.fill(path);
      if(width) ctx.stroke(path);
      ctx.restore();
    }
    ctx.globalAlpha=alpha;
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
  const finEddies=[];
  let finTrailClock=0, emitFinTrail=false;
  function drawFinTrail(dt){
    ctx.save();
    for(let i=finEddies.length-1;i>=0;i--){
      const eddy=finEddies[i];
      eddy.age+=dt;
      if(eddy.age>.63){finEddies.splice(i,1);continue;}
      const u=eddy.age/.63;
      const x=eddy.x+eddy.dx*u*24, y=eddy.y+eddy.dy*u*24-u*6;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(eddy.angle);
      ctx.strokeStyle="#b5ecf1";
      ctx.globalAlpha=.22*(1-u)**1.4;
      ctx.lineWidth=1.5;
      for(const offset of [-4,4]){
        ctx.beginPath();
        ctx.moveTo(-15-u*18,offset*(1+u));
        ctx.bezierCurveTo(-8,-9+offset,4,10+offset,15+u*5,offset);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  let pushing=0;
  function leg(far) {
    ctx.save();
    surface=hips;
    const p = phase + (far ? Math.PI : 0);
    const swing = .12 + .25*effort;
    const spread=(far?-1:1)*(1-hips*hips);
    const kick=!far && (strike?.kind==="kick" || strike?.kind==="spin");
    const punching=strike?.kind==="left" || strike?.kind==="right";
    // Let the torso lean into the hit without swinging the fins with it.
    if(punching) ctx.rotate(-lean*guard);
    const swimHip=(-.12+swing*Math.sin(p))*stroke*hips-
      (far?1.52:1.82)*tuck*hips-spread*.13;
    const load=crouch+.72*landing;
    let hipAngle=far
      ? -.63-.56*load+.49*push+.42*flight
      : punching ? .23 : .04-.53*load-2.04*wind-1.80*extension;
    if(strike?.kind==="spin"){
      hipAngle=far ? -.63-.55*load+.52*push+1.79*flight :
        .04-.53*load+.88*wind*(1-2*sweepLeg)-1.12*extension;
    }
    joint(-5,(far ? 0 : hips)+spread*6,swimHip*(1-guard)+guard*hipAngle+pushing*(far ? .28 : -.35));
    const suit = far ? "#b97716" : yellow(-10,9);
    // Taper from the hip to the patella, overlapping the shin at the joint.
    paint("M6 -7 C-5 -14 -18 -9 -27 -6 L-39 -4 Q-45 0 -39 5 C-25 5 -19 10 -5 9 Q9 10 6 -7Z",neoprene(-10,8),1);
    paint("M0 -8 C-13 -12 -20 -6 -32 -5 L-29 1 Q-14 -4 -8 3 L0 5Z",suit,0);
    paint("M-12 -6 Q-21 -6 -27 -3",null,.9,far?rubber:"#fff5a8");
    const knee=(.32+.29*Math.sin(p-1.42))*stroke*hips+2.25*tuck*hips;
    let bent=far
      ? .74+.88*load-.59*push+.66*flight
      : punching ? .41 : .54+.71*load+1.62*wind-.39*extension;
    if(strike?.kind==="spin"){
      bent=far ? .74+.8*load-.5*push-2.02*flight :
        .54+.71*load-0.12*wind-.66*extension;
    }
    joint(-37,0,knee*(1-guard)+guard*bent+pushing*(far ? .25 : .72));
    paint("M4 -4 Q-4 -9 -17 -5 L-34 -3 L-34 3 Q-24 2 -12 5 L1 5 Q6 4 4 -4Z",neoprene(-6,5),1);
    paint("M-5 -5 Q-11 -7 -25 -3 L-25 0 Q-16 -1 -9 2Z",suit,0);
    paint("M5 0 Q1 3 -5 1 L-8 5 Q1 9 5 5Z",rubber,1);
    paint("M-1 4 L-5 4 M-19 -3 L-20 1",null,.85,"#9cc6c6");
    const ankle=(-.18+.20*Math.sin(p-2.45))*stroke*hips+.42*tuck*hips;
    joint(-31,0,ankle*(1-guard)+guard*(kick ? -.42+.52*extension : -.36-.48*flight));
    paint("M4 -4 Q-2 -8 -12 -4 L-17 1 L-9 5 L5 3Z",neoprene(-5,4),1);
    paint("M0 -5 L-3 3",null,2,far?"#568396":teal);
    joint(-10,0,(.18*Math.sin(p-2.95)*stroke-.32*tuck*hips)*(1-guard));
    if(emitFinTrail){
      const matrix=ctx.getTransform(), tip=matrix.transformPoint({x:-36,y:0});
      finEddies.push({x:tip.x,y:tip.y,dx:-matrix.a,dy:-matrix.b,
        angle:Math.atan2(matrix.b,matrix.a),age:0});
    }
    if(kick) {
      if(strike.kind==="spin" && extension>.03 && !$("inventory").hidden){
        const {x,y}=ctx.getTransform().transformPoint({x:-36,y:0});
        wake.push({x,y,age:0});
      }
      contact(1,0,"kick");
      contact(-14,0,"kick");
      contact(-30,0,"kick");
    }
    paint("M2 -4 C-11 -6 -22 -12 -39 -9 L-35 -3 L-41 4 Q-19 2 -1 5Z",neoprene(-10,5),1);
    paint("M-4 -3 Q-20 -9 -36 -8 L-33 -5 Q-19 -6 -4 -1Z M-5 2 L-35 1 L-37 3 L-6 4Z",far?"#269ca3":gold,0);
    paint("M-9 0 L-29 -2",null,.85,"#6997a8");
    ctx.restore();
  }

  function torso() {
    surface=roll;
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
    ctx.save();
    // The tank travels across the back in one continuous arc.
    mirrorAxis=-19.5;
    ctx.translate(0,19.5*(1-roll));
    // Brushed cylinder, mounting bands and valve.
    paint("M-2 -14 Q-6 -22 2 -26 L34 -26 Q41 -26 42 -20 Q42 -14 36 -13 L3 -13Z",shade(-26,-13,["#7399af","#f5ffff","#93b6c4","#456275","#132f42"]),1.2);
    paint("M1 -25 L1 -14 M32 -25 L32 -14",null,3,rubber);
    paint("M10 -26 L10 -13 M26 -26 L26 -13",null,3.8,dark);
    paint("M5 -23 L8 -23 M13 -23 L23 -23 M35 -23 L37 -23",null,1,"white");
    paint("M15 -21 L22 -21 L22 -17 L15 -17Z",gold,.5);
    paint("M41 -22 L46 -22 L46 -18 L41 -18Z","#76939e",1);
    paint("M44 -23 L44 -26",null,3,"#ff7538");
    mirrorAxis=0;
    ctx.restore();
  }

  function head() {
    ctx.save();
    surface=shoulders;
    joint(44,-4*shoulders,((.04*Math.sin(phase*.5)-pitch*.26)*(1-tuck)+.47*tuck)*shoulders);
    // The chin stays down while the shoulders rise.
    ctx.translate(15, -4+guard*7);
    ctx.rotate(guard*(1.55-lean)-spin*3.23);
    ctx.translate(-15,4);
    // Bare neck, crown and hair drawn in the head's local coordinates.
    const skin=shade(-16,10,["#bd774e","#ffcc96","#e29060","#944937"]);
    paint("M-3 -5 L8 -5 Q9 -13 14 -16 Q23 -20 28 -12 L28 -2 L27 7 L24 11 L19 11 L10 6 L-3 7Z",skin,1);
    paint("M-4 -5 L1 -5 L3 7 L-4 9Z",neoprene(-5,9),1);
    paint("M5 4 Q10 1 11 -3",null,1,"#b96845");
    paint("M8 -5 L8 -10 Q6 -13 11 -16 L9 -17 L15 -18 Q17 -22 21 -21 L20 -23 Q26 -22 31 -17 L32 -13 L28 -14 L26 -10 Q23 -14 20 -13 L18 -6 L15 -4 L14 -9 L12 -5 L10 -1Z",
      shade(-23,-2,["#39505a","#14232d","#030a12"]),1);
    paint("M12 -15 Q19 -20 24 -18 M16 -12 Q20 -17 26 -16",null,.8,"#64767a");
    paint("M11 -4 Q14 -8 16 -4 Q16 0 13 1 Q10 0 11 -4Z",skin,.7);
    const profile=smooth(.32,.89,Math.abs(shoulders));
    ctx.globalAlpha=profile;
    if (profile>0) {
      // Exposed temple, cheekbone and a square chin below the regulator.
      paint("M17 -13 L25 -14 L28 -11 L28 -6 L31 -1 L28 0 L27 7 L25 10 L20 10 L13 4 L14 -3Z",
        shade(-14,10,["#bd6a39","#ffce8c","#ed995d","#aa4b31"]),.7);
      paint("M14 -2 L23 0 L19 2 L21 6 L15 4Z","#bb5936",0);
      paint("M14 1 L20 6 L25 7 L27 5 L26 9 L24 10 L20 10 L14 5Z","#583d39",0);
      paint("M9 -8 L19 -10 L18 -6 L9 -5Z",dark,.7);
      paint("M10 -7 L14 -8",null,1,"#8faeb8");
      paint("M12 -9 L16 -10 L16 -5 L12 -5Z",gold,.8);
      // Low-volume mask with a sloping brow, nose pocket and recessed lens.
      paint("M16 -10 Q18 -12 23 -11 L30 -10 L30 -5 L32 -1 L27 0 L25 -2 L20 -2 L16 -5Z",dark,.9);
      paint("M18 -9 Q22 -10 28 -8 L27 -4 L21 -3.5 L18 -6Z",
        shade(-10,-3,["#7bfff2","#1d9fae","#064663"]),.8,"#a1faff");
      paint("M20 -8 L19 -6 M23 -9 L21 -6",null,.85,"#e2ffff");
      paint("M28 -4 L30 -1 L27 -1",null,.7,"#467481");
      paint("M28 4 C21 17 -2 12 -1 -14",null,2.9,dark);
      paint("M28 4 C21 17 -2 12 -1 -14",null,.65,"#7294a4");
      paint("M24 4 A3.4 3.4 0 1 0 30.8 4 A3.4 3.4 0 1 0 24 4",rubber,1);
      paint("M26 4 L29 4",null,1.4,teal);
    }
    if(profile<1){
      ctx.globalAlpha=1-profile;
      paint("M8 -6 Q18 -3 29 -6",null,3,dark);
      paint("M8 -12 Q18 -8 26 -13",null,1,"#567f95");
    }
    const mouth=ctx.getTransform().transformPoint({x:28,y:4*shoulders});
    ctx.restore();
    return mouth;
  }

  function arm(far,armed,aimReady) {
    ctx.save();
    surface=shoulders;
    const wave=Math.sin(phase*.5+(far?Math.PI:0));
    const stretch=Math.sin(reach*Math.PI);
    const relaxed=armed ? (far ? .36:.85)+harpoon.recoil*.19 :
      (far ? .45:1.04)+wave*.16-stretch*.68-effort*.22;
    const sweep=armed ? 1.18 : 1.85;
    const spread=(far?-1:1)*(1-shoulders*shoulders);
    const punch=strike?.kind===(far?"left":"right");
    const swimAngle=(relaxed*(1-glide*.62)*(1-tuck)+sweep*tuck)*shoulders+spread*.34;
    const elbow=far ? .81 : 1.16;
    const straight=far ? .08 : .22;
    let boxing=punch ? elbow+wind*.34+(straight-elbow)*extension :
      elbow+(far ? -.48 : 1.16)*flight+.24*crouch;
    if(spin) boxing+=((far ? 2.45 : 1.97)-boxing)*spin;
    const swimArm=swimAngle*(1-guard)+(boxing+1.43-lean)*guard;
    const brace=(far ? .13 : .34)+.10*Math.sin(phase*1.4);
    const a=swimArm+(brace-swimArm)*pushing;
    const shoulder=punch ? extension*9-wind*4 : -extension*3;
    joint(37,2*shoulders+spread*9+guard*((far?4:-3)+shoulder),a);
    const suit=far?"#be770f":yellow(-8,7);
    paint("M-6 -4 Q-2 -11 8 -7 Q14 -5 25 -4 Q30 1 24 5 L13 5 Q-8 10 -6 -4Z",suit,1);
    paint("M-6 -3 Q-4 -9 3 -8 L7 -6 Q0 -3 2 6 Q-8 6 -6 -3Z",rubber,.7);
    paint("M6 -5 L8 4 M9 -5 L11 4",null,1.3,ink);
    const bend=armed ? -a+(far ? .28:-.13)*shoulders :
      (-.85+.15*wave+stretch*.53)*(1-glide*.65)*shoulders;
    const folded=far ? -1.99 : -2.37;
    const boxingBend=punch ? folded*(1-extension)-.13*extension :
      folded+(far ? .21 : 1.36)*flight;
    const elbowBend=boxingBend*(1-spin)+(far ? 1.02 : 1.89)*spin;
    const elbowAngle=(bend*(1-tuck)-1.4*tuck*shoulders)*(1-guard)+elbowBend*guard;
    joint(24,0,elbowAngle*(1-pushing)+(.64-a)*pushing);
    paint("M-3 -4 Q5 -7 20 -3 L21 3 L2 5 Q-7 5 -3 -4Z",neoprene(-5,5),1);
    paint("M2 -4 Q7 -5 16 -3 L14 1 L4 2Z",suit,0);
    if(!far) paint("M14 -5 L19 -5 L19 4 L14 4Z",teal,1.2);
    joint(23,0,(armed ? (far?-.28:.13) : .08)*shoulders);
    if(armed&&!far) {
      ctx.save();
      harpoon.mount(aimReady,shoulders);
      ctx.restore();
    }
    if(punch) contact(5,0,"punch");
    ctx.scale(1+.22*guard,1+.26*guard);
    paint(armed || guard>.5 ? "M-4 -3 L1 -5 Q6 -5 6 -2 L5 3 Q3 6 -5 3Z" :
      "M-4 -3 L2 -5 L6 -5 L5 -3 Q14 -3 11 1 Q8 5 -4 3Z",neoprene(-5,4),1);
    paint("M0 -3 L3 -3 M0 -1 L4 -1",null,.7,"#7da2aa");
    ctx.restore();
  }

  function draw(dt, vx, vy, armed=state.equipped==="harpoon", push=0) {
    pushing=push;
    animateStrike(dt);
    if(strike || pushing) armed=false;
    drawWake(dt);
    drawFinTrail(dt);
    const speed = Math.min(1,Math.hypot(vx,vy)/220);
    finTrailClock+=dt;
    emitFinTrail=dt>0 && speed>.22 && !strike && finTrailClock>.058;
    if(emitFinTrail) finTrailClock=0;
    effort += (speed-effort)*(1-Math.exp(-6*dt));
    phase += dt*(1.6+stroke*(.6+effort*5.5));
    pitch += (Math.atan2(vy,Math.abs(vx)+70)*.91-pitch)*(1-Math.exp(-7*dt));
    reach = Math.max(0,reach-dt*2);
    const bob = Math.sin(breath*2.56)*2.6;
    const t=progress*turnSeconds;
    const trim=(pitch+.034*Math.sin(phase))*(1-smooth(0,.44,t)-smooth(1.21,turnSeconds,t));
    ctx.save();
    ctx.translate(state.x+shark.recoil,state.y+bob+10*tuck);
    ctx.scale(facingSide,1);
    ctx.rotate(rotation);
    // Rotate about the folded body's centre. Roll onto the stomach as the fins extend.
    const kick=strike?.kind==="kick";
    const cross=strike?.kind==="right";
    lean=kick ? .18*crouch-.27*wind-.52*extension+.14*landing : (cross ? .24:.13)*extension-wind*.1;
    if(strike?.kind==="spin"){
      lean=.21*crouch-.38*wind-.83*extension+.19*landing;
      ctx.translate(39*flight+11*extension-10*crouch,26*guard+17*crouch-58*flight+11*landing);
    } else if(kick){
      ctx.translate(23*flight+8*extension-7*crouch,26*guard+14*crouch-45*flight+10*landing);
    } else ctx.translate((cross?25:22)*extension-6*wind,guard*26-6*extension);
    ctx.rotate(trim*(1-guard)*(1-pushing)+guard*(-1.43+lean)-pushing*.65);
    ctx.translate(-14*tuck,-13*tuck*roll);
    ctx.lineJoin = "round";
    ctx.lineCap="round";
    leg(true);
    arm(true,armed);
    leg(false);
    torso();
    const mouth=head();
    arm(false,armed,progress===0 || (t>=1.55 && turnRate>0));
    ctx.restore();
    breath += dt;
    if (breath > 2.45) {
      breath -= 2.45;
      for(let i=0;i<7;i++) bubbles.push({x:mouth.x,y:mouth.y,age:-i*.065,r:1+Math.random()*3});
    }
    bubbles = bubbles.filter(b => b.age+dt<2);
    ctx.save();
    for(const b of bubbles) {
      const previousAge=b.age;
      b.age+=dt;
      if(b.age<0) continue;
      if(previousAge<=0 && b.age>0 && --bubblesUntilSound===0){
        sfx.play("bubble");
        bubblesUntilSound=bubbleSoundInterval();
      }
      ctx.globalAlpha = .68*(1-b.age/2);
      ctx.strokeStyle="#caffff";
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.arc(b.x+7*Math.sin(6*b.age+b.r),b.y-b.age*(55+b.r*9),b.r+b.age,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drive(dt,direction) {
    if(strike) return .28;
    advanceTurn(dt,direction);
    if (!progress) return 1;
    const t=progress*turnSeconds;
    return 1-.93*smooth(0,.16,t)+1.12*smooth(.66,1.15,t)-.19*smooth(1.15,1.54,t);
  }
  function warmUp() {
    // Exercise both blended profiles before the first playable frame.
    for(const step of [.88,.14,.12]) {
      advanceTurn(step,-1);
      draw(0,0,0,false);
      draw(0,0,0,true);
    }
    // Flush once so the following clear cannot discard the preparation draws.
    ctx.getImageData(0,0,1,1);
    reset();
  }
  function reset(direction=1) {
    progress=tuck=glide=rotation=turnRate=0;
    stroke=hips=shoulders=roll=1;
    facingSide=direction;
    strike=null;
    wind=extension=guard=lean=0;
    jump(0);
    spin=sweepLeg=0;
    wake.length=0;
    finEddies.length=0;
    finTrailClock=0;
    queued=null;
    bubbles=[];
    bubblesUntilSound=bubbleSoundInterval();
    harpoon.reset();
  }
  function shadowPose() {
    return {facing:facingSide,angle:rotation+pitch*(1-guard)-1.2*guard,phase,effort,tuck};
  }
  return {draw,drive,warmUp,reset,attack,shadowPose,get fighting(){return !!strike;},grab(){reach=1;}};
})();
