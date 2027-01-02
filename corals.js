"use strict";

const corals = (() => {
  const atlas = new Image();
  atlas.src = "assets/corals.png";

  const frames = {
    anemone: [263, 24, 106, 115],
    branches: [23, 145, 108, 122],
    purple: [269, 145, 100, 122],
    fan: [142, 273, 115, 113],
    grass: [77, 484, 74, 86],
  };
  const gardens = {
    reef: [
      {kind:"purple", x:230, y:727, width:114},
      {kind:"fan", x:451, y:614, width:73},
      {kind:"grass", x:824, y:684, width:53},
      {kind:"anemone", x:1045, y:734, width:106},
    ],
    wreck: [
      {kind:"grass", x:196, y:721, width:78},
      {kind:"branches", x:504, y:724, width:88},
      {kind:"purple", x:1032, y:741, width:91},
    ],
  };

  function draw(room, time) {
    const garden = gardens[room];
    if (!garden || !atlas.complete || !atlas.naturalWidth) return;

    for (const [index, coral] of garden.entries()) {
      const [sx,sy,sw,sh] = frames[coral.kind];
      const {x,y,width} = coral;
      const scale = width/sw;
      const height = sh*scale;
      const phase = time*.00165 + index*1.72;
      const current = Math.sin(phase)*.078 + Math.sin(phase*.53+1)*.025;
      const bend = fraction => width*current*Math.max(0, .8-fraction)**2;

      worldShadows.castEllipse(x+2, y-2, width*.43, width*.095, .34);
      ctx.save();
      ctx.globalAlpha *= .78;
      for (let row=0; row<sh; row+=8) {
        const rows = Math.min(8,sh-row);
        const top = bend(row/sh);
        const bottom = bend((row+rows)/sh);
        ctx.save();
        // Shear the rows with a continuous curve and keep the seabed contact fixed.
        ctx.transform(1,0,(bottom-top)/(rows*scale),1,x-width/2+top,y-height+row*scale);
        ctx.drawImage(atlas,sx,sy+row,sw,rows,0,0,width,rows*scale);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  return {draw};
})();
