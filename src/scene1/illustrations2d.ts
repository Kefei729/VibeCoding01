import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTexture(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

const INK = '#4a3a2f';

/** 2D Layered Dusty-Rose & Cream Round Rug */
export function drawRug2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(640, 340);
  const cx = 320;
  const cy = 175;

  // Soft drop shadow
  ctx.fillStyle = 'rgba(20, 32, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 296, 134, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer plum-rose ring
  ctx.fillStyle = '#8b5e6b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 286, 126, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Middle dusty pink ring
  ctx.fillStyle = '#d79dab';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 212, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner cream center
  ctx.fillStyle = '#f3ead6';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 132, 56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle woven stitch dashes
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 248, 108, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Cozy Single Bed with Sage Daisy Duvet & Sleeping Kitty */
export function drawCozyBed2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(640, 580);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft bed ground shadow
  ctx.fillStyle = 'rgba(22, 34, 24, 0.25)';
  ctx.beginPath();
  ctx.ellipse(325, 492, 225, 42, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Wooden legs
  const legs: [number, number][] = [
    [138, 430],
    [292, 496],
    [512, 412],
  ];
  ctx.fillStyle = '#b4895c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  for (const [lx, ly] of legs) {
    ctx.beginPath();
    ctx.roundRect(lx, ly, 22, 48, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Headboard (warm honey oak)
  ctx.fillStyle = '#c59d6f';
  ctx.beginPath();
  ctx.moveTo(116, 330);
  ctx.lineTo(116, 152);
  ctx.quadraticCurveTo(116, 122, 146, 114);
  ctx.lineTo(318, 72);
  ctx.quadraticCurveTo(346, 66, 352, 94);
  ctx.lineTo(356, 260);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner headboard molding highlight
  ctx.strokeStyle = 'rgba(248, 232, 204, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(136, 260);
  ctx.lineTo(136, 152);
  ctx.quadraticCurveTo(136, 134, 156, 128);
  ctx.lineTo(314, 90);
  ctx.stroke();

  // Bed frame side base
  ctx.fillStyle = '#e5d4b7';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(114, 335);
  ctx.lineTo(300, 466);
  ctx.lineTo(540, 384);
  ctx.lineTo(540, 428);
  ctx.lineTo(300, 514);
  ctx.lineTo(114, 382);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pillows (cream + warm mustard gingham trim)
  ctx.fillStyle = '#e8c468';
  ctx.beginPath();
  ctx.ellipse(246, 214, 86, 46, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8f0dc';
  ctx.beginPath();
  ctx.ellipse(234, 224, 82, 42, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fdf8eb';
  ctx.beginPath();
  ctx.ellipse(278, 250, 74, 36, -0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Folded cream duvet top cuff
  ctx.fillStyle = '#f2e8d2';
  ctx.beginPath();
  ctx.moveTo(164, 286);
  ctx.quadraticCurveTo(284, 240, 388, 234);
  ctx.lineTo(426, 268);
  ctx.quadraticCurveTo(306, 294, 200, 332);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sage green watercolor duvet body
  const duvetGrad = ctx.createLinearGradient(170, 260, 520, 450);
  duvetGrad.addColorStop(0, '#a6ba95');
  duvetGrad.addColorStop(0.55, '#93a882');
  duvetGrad.addColorStop(1, '#7d936d');
  ctx.fillStyle = duvetGrad;
  ctx.beginPath();
  ctx.moveTo(174, 318);
  ctx.quadraticCurveTo(286, 268, 412, 248);
  ctx.quadraticCurveTo(516, 276, 542, 344);
  ctx.quadraticCurveTo(552, 392, 514, 412);
  ctx.quadraticCurveTo(380, 472, 294, 474);
  ctx.quadraticCurveTo(222, 452, 174, 376);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft duvet fold creases
  ctx.strokeStyle = 'rgba(74, 58, 47, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(255, 340);
  ctx.quadraticCurveTo(340, 324, 418, 344);
  ctx.moveTo(310, 386);
  ctx.quadraticCurveTo(395, 372, 468, 388);
  ctx.stroke();

  // Cute cream daisies scattered on sage duvet (matching reference image!)
  const daisies: [number, number][] = [
    [248, 355],
    [326, 314],
    [402, 298],
    [298, 405],
    [388, 368],
    [462, 336],
    [354, 434],
    [445, 400],
  ];
  for (const [dx, dy] of daisies) {
    ctx.fillStyle = 'rgba(252, 247, 232, 0.85)';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(dx + Math.cos(a) * 7, dy + Math.sin(a) * 7, 4.5, 2.8, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e6b85c';
    ctx.beginPath();
    ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm ochre knit throw blanket at foot of bed
  ctx.fillStyle = '#d8a64e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(352, 355);
  ctx.quadraticCurveTo(454, 318, 534, 348);
  ctx.quadraticCurveTo(548, 408, 514, 438);
  ctx.quadraticCurveTo(448, 466, 388, 444);
  ctx.quadraticCurveTo(348, 414, 352, 355);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny sleeping calico kitty curled up on the throw blanket
  ctx.fillStyle = '#fbf3e4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(446, 376, 36, 23, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ginger patches on kitty
  ctx.fillStyle = '#d98a4e';
  ctx.beginPath();
  ctx.ellipse(462, 372, 13, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(425, 366, 9, 7, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Kitty ears + sleepy eyes
  ctx.fillStyle = '#fbf3e4';
  ctx.beginPath();
  ctx.moveTo(416, 360);
  ctx.lineTo(412, 345);
  ctx.lineTo(426, 354);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(432, 354);
  ctx.lineTo(440, 342);
  ctx.lineTo(444, 357);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(422, 369, 4, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(435, 369, 4, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Sage-Green Desk Lamp + Bear Mug Nightstand (Interactive Light Toggle!) */
export function drawDeskLamp2D(lit: boolean, anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(360, 440);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Warm glowing light cone when lamp is ON
  if (lit) {
    const cone = ctx.createRadialGradient(132, 178, 12, 120, 270, 195);
    cone.addColorStop(0, 'rgba(255, 240, 178, 0.88)');
    cone.addColorStop(0.45, 'rgba(255, 212, 120, 0.38)');
    cone.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(128, 225, 195, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nightstand wooden corner table
  ctx.fillStyle = '#9c7852';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(74, 286, 206, 118, 10);
  ctx.fill();
  ctx.stroke();

  // Table top edge
  ctx.fillStyle = '#b99268';
  ctx.beginPath();
  ctx.roundRect(62, 272, 230, 26, 8);
  ctx.fill();
  ctx.stroke();

  // Drawer line & knob
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(96, 314, 162, 68, 6);
  ctx.stroke();
  ctx.fillStyle = '#4a3a2f';
  ctx.beginPath();
  ctx.roundRect(160, 342, 34, 8, 4);
  ctx.fill();

  // Bear cocoa mug on table
  ctx.fillStyle = '#f2e6cf';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(102, 224, 44, 48, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(98, 248, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Little bear face on mug
  ctx.fillStyle = '#c89b6b';
  ctx.beginPath();
  ctx.arc(124, 248, 10, 0, Math.PI * 2);
  ctx.fill();

  // Lamp base & articulated arm (sage green matching reference image!)
  ctx.fillStyle = '#738e73';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(222, 268, 38, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stem
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(222, 262);
  ctx.lineTo(246, 176);
  ctx.lineTo(176, 134);
  ctx.stroke();

  ctx.strokeStyle = '#7c997c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(222, 262);
  ctx.lineTo(246, 176);
  ctx.lineTo(176, 134);
  ctx.stroke();

  // Bulb inside shade
  ctx.fillStyle = lit ? '#fff5c4' : '#d6d0be';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(152, 168, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bell lampshade
  ctx.fillStyle = '#6e8b6f';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(156, 118);
  ctx.quadraticCurveTo(186, 114, 198, 140);
  ctx.lineTo(176, 182);
  ctx.quadraticCurveTo(142, 174, 122, 152);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Sleepy Pastel-Blue Cloud */
export function drawSleepyCloud2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(420, 280);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const grad = ctx.createRadialGradient(210, 135, 24, 210, 145, 165);
  grad.addColorStop(0, '#c8ddf2');
  grad.addColorStop(0.7, '#abc5e2');
  grad.addColorStop(1, '#93b1d4');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#5f748d';
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(108, 192);
  ctx.bezierCurveTo(64, 192, 54, 142, 92, 126);
  ctx.bezierCurveTo(96, 82, 154, 68, 186, 94);
  ctx.bezierCurveTo(214, 56, 284, 64, 298, 108);
  ctx.bezierCurveTo(346, 104, 372, 148, 342, 182);
  ctx.bezierCurveTo(334, 206, 284, 204, 260, 196);
  ctx.bezierCurveTo(228, 214, 174, 212, 148, 194);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(235, 148, 162, 0.65)';
  ctx.beginPath();
  ctx.ellipse(158, 158, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(262, 158, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Closed sleepy eyes & gentle smile
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(174, 136, 14, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(246, 136, 14, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(210, 150, 10, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Kawaii Golden Star Character */
export function drawKawaiiStar2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(280, 280);
  const cx = 140;
  const cy = 144;

  // Soft outer star aura
  const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, 128);
  glow.addColorStop(0, 'rgba(255, 232, 148, 0.55)');
  glow.addColorStop(1, 'rgba(255, 232, 148, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 280, 280);

  ctx.fillStyle = '#f8d77a';
  ctx.strokeStyle = '#9c7834';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 78 : 38;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks & cute face
  ctx.fillStyle = 'rgba(238, 136, 148, 0.65)';
  ctx.beginPath();
  ctx.ellipse(116, 152, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(164, 152, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(124, 138, 4.2, 0, Math.PI * 2);
  ctx.arc(156, 138, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(140, 146, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Fairy Star Garland (Non-interactive warm decor from reference image) */
export function drawFairyGarland2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(640, 200);
  ctx.strokeStyle = '#6c5a46';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20, 32);
  ctx.quadraticCurveTo(320, 128, 620, 34);
  ctx.stroke();

  const bulbX = [120, 250, 390, 520];
  bulbX.forEach((bx) => {
    const t = (bx - 20) / 600;
    const by = (1 - t) * (1 - t) * 32 + 2 * (1 - t) * t * 128 + t * t * 34;

    const glow = ctx.createRadialGradient(bx, by + 22, 4, bx, by + 22, 46);
    glow.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
    glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by + 22, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6c5a46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by + 12);
    ctx.stroke();

    ctx.fillStyle = '#fde69a';
    ctx.strokeStyle = '#a37b35';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 18 : 9;
      const x = bx + Math.cos(a) * r;
      const y = by + 24 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Bear Plushie Box & Notebook (Non-interactive floor decor) */
export function drawCozyFloorBox2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(300, 260);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Shadow
  ctx.fillStyle = 'rgba(20, 32, 22, 0.25)';
  ctx.beginPath();
  ctx.ellipse(150, 220, 110, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rolled posters / plushie peeking out
  ctx.fillStyle = '#e8d7bd';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(76, 68, 28, 76, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#bfd0d9';
  ctx.beginPath();
  ctx.roundRect(108, 54, 30, 88, 6);
  ctx.fill();
  ctx.stroke();

  // Cute plushie bunny/bear peeking
  ctx.fillStyle = '#f5ebe0';
  ctx.beginPath();
  ctx.arc(185, 92, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(163, 66, 10, 0, Math.PI * 2);
  ctx.arc(206, 66, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(176, 90, 3, 0, Math.PI * 2);
  ctx.arc(194, 90, 3, 0, Math.PI * 2);
  ctx.fill();

  // Kraft cardboard box
  ctx.fillStyle = '#b48a5a';
  ctx.beginPath();
  ctx.roundRect(56, 114, 176, 100, 10);
  ctx.fill();
  ctx.stroke();

  // Bear sticker on box
  ctx.fillStyle = '#7e5c3b';
  ctx.beginPath();
  ctx.arc(144, 166, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(128, 149, 8, 0, Math.PI * 2);
  ctx.arc(160, 149, 8, 0, Math.PI * 2);
  ctx.fill();

  return toTexture(c, anisotropy);
}

/** 2D Gouache Watercolor Christmas Tree + Wrapped Gifts matching reference image */
export function drawChristmasTree2D(lit: boolean, anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(720, 860);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft ground shadow
  ctx.fillStyle = 'rgba(18, 28, 20, 0.3)';
  ctx.beginPath();
  ctx.ellipse(360, 790, 248, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#6f4e3c';
  ctx.beginPath();
  ctx.roundRect(336, 650, 46, 72, 6);
  ctx.fill();

  // Asymmetric sweeping gouache pine tiers (bottom -> top, matching reference silhouette)
  const drawBranchLayer = (
    apexY: number,
    baseY: number,
    leftSpan: number,
    rightSpan: number,
    tips: [number, number][],
    fillTop: string,
    fillBot: string,
  ) => {
    const grad = ctx.createLinearGradient(360 - leftSpan, apexY, 360 + rightSpan, baseY);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBot);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(360, apexY);
    for (const [tx, ty] of tips) {
      ctx.quadraticCurveTo(tx * 0.96 + 14, ty - 16, tx, ty);
    }
    ctx.closePath();
    ctx.fill();
  };

  // Tier 1 (Bottom sweeping wide boughs)
  drawBranchLayer(
    450,
    676,
    295,
    315,
    [
      [488, 526],
      [664, 654],
      [538, 668],
      [428, 652],
      [352, 668],
      [228, 654],
      [96, 668],
      [68, 646],
      [212, 540],
    ],
    '#4c704c',
    '#2e4d31',
  );

  // Tier 2
  drawBranchLayer(
    362,
    562,
    255,
    245,
    [
      [482, 434],
      [602, 514],
      [496, 546],
      [392, 536],
      [270, 548],
      [148, 544],
      [104, 518],
      [226, 444],
    ],
    '#527651',
    '#335336',
  );

  // Tier 3
  drawBranchLayer(
    264,
    442,
    205,
    198,
    [
      [448, 336],
      [548, 392],
      [462, 424],
      [360, 418],
      [254, 428],
      [162, 404],
      [246, 336],
    ],
    '#577c56',
    '#375739',
  );

  // Tier 4
  drawBranchLayer(
    182,
    330,
    148,
    152,
    [
      [420, 248],
      [496, 294],
      [414, 320],
      [320, 314],
      [214, 316],
      [278, 250],
    ],
    '#5c825a',
    '#3a5b3c',
  );

  // Tier 5 (Upper crown)
  drawBranchLayer(
    114,
    228,
    98,
    102,
    [
      [398, 168],
      [454, 206],
      [388, 224],
      [318, 218],
      [256, 208],
      [316, 168],
    ],
    '#62885f',
    '#3e6040',
  );

  // Subtle gouache brush texture patches across foliage
  for (let i = 0; i < 65; i++) {
    const px = 210 + Math.random() * 300;
    const py = 180 + Math.random() * 470;
    if (Math.abs(px - 360) > (py - 110) * 0.52) continue;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(98, 134, 92, 0.28)' : 'rgba(34, 58, 36, 0.28)';
    ctx.beginPath();
    ctx.ellipse(px, py, 16 + Math.random() * 20, 7 + Math.random() * 8, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft cream-yellow painterly light dots (matching reference image!)
  const creamDots: [number, number][] = [
    [356, 162], [336, 198], [386, 206], [312, 254], [362, 268], [418, 282],
    [282, 336], [344, 344], [438, 348], [234, 408], [312, 396], [392, 412],
    [474, 418], [182, 496], [268, 488], [358, 492], [444, 484], [526, 514],
    [138, 594], [224, 582], [308, 608], [404, 594], [496, 616], [588, 622],
  ];
  creamDots.forEach(([lx, ly]) => {
    const r = lit ? 20 : 12;
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, r);
    g.addColorStop(0, 'rgba(255, 243, 178, 0.92)');
    g.addColorStop(1, 'rgba(255, 243, 178, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2e09d';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 5.2, 4.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hand-painted red berry ornaments on gold stems
  const redOrnaments: [number, number][] = [
    [288, 246],
    [418, 224],
    [286, 336],
    [442, 372],
    [194, 524],
    [514, 622],
  ];
  redOrnaments.forEach(([ox, oy]) => {
    ctx.strokeStyle = '#e6c56e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy - 18);
    ctx.lineTo(ox, oy);
    ctx.stroke();

    ctx.fillStyle = '#d42622';
    ctx.beginPath();
    ctx.arc(ox, oy + 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 215, 210, 0.65)';
    ctx.beginPath();
    ctx.arc(ox - 3.5, oy + 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mini Nutcracker, Teddy Bear, Angel & Candy Cane (from reference image!)
  // Nutcracker 1 (upper right)
  ctx.fillStyle = '#cfa882';
  ctx.fillRect(398, 272, 16, 36);
  ctx.fillStyle = '#b4865c';
  ctx.fillRect(396, 260, 20, 14);
  // Nutcracker 2 (mid left)
  ctx.fillStyle = '#cfa882';
  ctx.fillRect(242, 412, 18, 42);
  ctx.fillStyle = '#b4865c';
  ctx.fillRect(240, 398, 22, 16);

  // Cute brown teddy bear ornament (right mid)
  ctx.fillStyle = '#b38360';
  ctx.beginPath();
  ctx.arc(492, 466, 15, 0, Math.PI * 2);
  ctx.arc(492, 492, 19, 0, Math.PI * 2);
  ctx.arc(480, 453, 6, 0, Math.PI * 2);
  ctx.arc(504, 453, 6, 0, Math.PI * 2);
  ctx.fill();

  // Cream & gold angel ornament (center low)
  ctx.fillStyle = '#f2e4bd';
  ctx.beginPath();
  ctx.moveTo(334, 494);
  ctx.lineTo(316, 548);
  ctx.lineTo(352, 548);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e7c37c';
  ctx.beginPath();
  ctx.arc(334, 488, 9, 0, Math.PI * 2);
  ctx.fill();

  // Striped candy cane (right lower branch)
  ctx.save();
  ctx.translate(572, 532);
  ctx.rotate(0.25);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 36);
  ctx.lineTo(0, 8);
  ctx.arc(10, 8, 10, Math.PI, 0, false);
  ctx.stroke();
  ctx.strokeStyle = '#d42622';
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.restore();

  // Hand-painted top Star of Bethlehem (lights up together with the desk lamp!)
  const starY = 82;
  if (lit) {
    const starGlow = ctx.createRadialGradient(360, starY, 6, 360, starY, 96);
    starGlow.addColorStop(0, 'rgba(255, 250, 212, 0.98)');
    starGlow.addColorStop(0.35, 'rgba(255, 232, 146, 0.65)');
    starGlow.addColorStop(0.75, 'rgba(255, 214, 110, 0.18)');
    starGlow.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(360, starY, 96, 0, Math.PI * 2);
    ctx.fill();

    // Long Bethlehem cross rays + diagonal sparkle rays
    ctx.save();
    ctx.translate(360, starY);
    for (let r = 0; r < 4; r++) {
      ctx.save();
      ctx.rotate((r * Math.PI) / 4);
      const len = r % 2 === 0 ? 74 : 48;
      const rayGrad = ctx.createLinearGradient(0, -len, 0, len);
      rayGrad.addColorStop(0, 'rgba(255, 248, 200, 0)');
      rayGrad.addColorStop(0.5, 'rgba(255, 248, 210, 0.95)');
      rayGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.strokeStyle = rayGrad;
      ctx.lineWidth = r % 2 === 0 ? 4.5 : 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(0, len);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Star silhouette
  const starFill = ctx.createRadialGradient(360, starY, 2, 360, starY, 32);
  if (lit) {
    starFill.addColorStop(0, '#fffdf2');
    starFill.addColorStop(0.55, '#ffe78a');
    starFill.addColorStop(1, '#ecc152');
  } else {
    starFill.addColorStop(0, '#ccb372');
    starFill.addColorStop(1, '#9f8548');
  }
  ctx.fillStyle = starFill;
  ctx.strokeStyle = lit ? '#fff5c8' : '#715b2e';
  ctx.lineWidth = lit ? 2.4 : 2.2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? (lit ? 32 : 28) : (lit ? 14 : 12.5);
    const x = 360 + Math.cos(a) * r;
    const y = starY + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wrapped gouache gift boxes under trunk (matching reference image!)
  // 1. Wide red parcel on far left with yellow ribbon
  ctx.fillStyle = '#cb2b26';
  ctx.beginPath();
  ctx.roundRect(102, 690, 130, 44, 6);
  ctx.fill();
  ctx.strokeStyle = '#efd268';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(104, 706);
  ctx.lineTo(230, 720);
  ctx.moveTo(166, 690);
  ctx.lineTo(168, 734);
  ctx.stroke();

  // 2. Large red square box under trunk with light-blue ribbon
  ctx.fillStyle = '#cf2e29';
  ctx.beginPath();
  ctx.roundRect(272, 668, 152, 92, 8);
  ctx.fill();
  ctx.strokeStyle = '#b4c9d6';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(348, 668);
  ctx.lineTo(348, 760);
  ctx.moveTo(272, 704);
  ctx.lineTo(424, 704);
  ctx.stroke();

  // 3. Small red cube in front-left with gold bow
  ctx.fillStyle = '#d3312b';
  ctx.beginPath();
  ctx.roundRect(222, 732, 82, 72, 8);
  ctx.fill();
  ctx.strokeStyle = '#e5c668';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(252, 728, 11, 6, -0.3, 0, Math.PI * 2);
  ctx.ellipse(272, 728, 11, 6, 0.3, 0, Math.PI * 2);
  ctx.stroke();

  // 4. Round pale-blue/white hatbox with red ribbon
  ctx.fillStyle = '#e4edf2';
  ctx.beginPath();
  ctx.arc(410, 764, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ca2b26';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(366, 742);
  ctx.quadraticCurveTo(410, 756, 452, 736);
  ctx.moveTo(412, 712);
  ctx.quadraticCurveTo(400, 762, 396, 814);
  ctx.stroke();

  // 5. Striped blue-and-yellow gift box on right
  ctx.fillStyle = '#cddbe3';
  ctx.beginPath();
  ctx.roundRect(454, 696, 134, 78, 8);
  ctx.fill();
  ctx.fillStyle = '#e7cc72';
  for (let s = 0; s < 4; s++) {
    ctx.fillRect(468 + s * 32, 696, 14, 78);
  }

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Hanging Ornament (Pink Ball, Red Ball, or Mistletoe with Bow) */
export function drawOrnament2D(
  id: 'pinkBall' | 'redBall' | 'mistletoe',
  anisotropy = 4,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(260, 280);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (id === 'pinkBall') {
    // Cap
    ctx.fillStyle = '#d4b06a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(112, 34, 36, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(130, 26, 10, 0, Math.PI * 2);
    ctx.stroke();

    // Dusty-pink watercolor sphere
    const grad = ctx.createRadialGradient(104, 118, 12, 130, 144, 92);
    grad.addColorStop(0, '#f3c3c6');
    grad.addColorStop(0.55, '#db9198');
    grad.addColorStop(1, '#ba6b74');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(130, 144, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swirl brush bands
    ctx.strokeStyle = 'rgba(255, 240, 238, 0.45)';
    ctx.lineWidth = 8;
    for (const ry of [104, 138, 174]) {
      ctx.beginPath();
      ctx.moveTo(56, ry);
      ctx.quadraticCurveTo(130, ry + 18, 204, ry - 4);
      ctx.stroke();
    }
  } else if (id === 'redBall') {
    ctx.fillStyle = '#d4b06a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(116, 48, 28, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(130, 40, 9, 0, Math.PI * 2);
    ctx.stroke();

    const grad = ctx.createRadialGradient(110, 118, 10, 130, 140, 74);
    grad.addColorStop(0, '#df6969');
    grad.addColorStop(0.55, '#bd4244');
    grad.addColorStop(1, '#8c282b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(130, 140, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Starlight speckles
    ctx.fillStyle = '#fde69a';
    for (const [sx, sy] of [
      [104, 118],
      [152, 130],
      [124, 168],
      [158, 160],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Mistletoe sprig + crimson ribbon bow
    ctx.strokeStyle = '#536c48';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(130, 62);
    ctx.lineTo(130, 224);
    ctx.stroke();

    const leaves: [number, number, number][] = [
      [102, 114, -0.6],
      [158, 118, 0.6],
      [94, 162, -0.85],
      [166, 164, 0.85],
      [108, 206, -0.45],
      [152, 208, 0.45],
    ];
    ctx.fillStyle = '#6f8c60';
    ctx.strokeStyle = '#384c30';
    ctx.lineWidth = 3;
    for (const [lx, ly, rot] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Pearl berries
    ctx.fillStyle = '#fbf7eb';
    ctx.strokeStyle = '#8b7b65';
    ctx.lineWidth = 2;
    for (const [bx, by] of [
      [118, 144],
      [142, 148],
      [130, 172],
      [116, 188],
      [144, 190],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Crimson ribbon bow
    ctx.fillStyle = '#bd4244';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    // Ribbon tails
    ctx.beginPath();
    ctx.moveTo(126, 62);
    ctx.lineTo(84, 128);
    ctx.lineTo(104, 126);
    ctx.lineTo(130, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(134, 62);
    ctx.lineTo(176, 128);
    ctx.lineTo(156, 126);
    ctx.lineTo(130, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bow loops
    ctx.beginPath();
    ctx.ellipse(104, 52, 28, 16, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(156, 52, 28, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(130, 56, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  return toTexture(c, anisotropy);
}

/** Builds a 2D Polaroid Frame Cluster texture with optional live user/webcam photo */
export function drawPolaroidCluster2D(
  frontImg: HTMLImageElement | null,
  backImg: HTMLImageElement | null,
  anisotropy = 4,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(360, 380);
  ctx.lineJoin = 'round';

  const drawSinglePolaroid = (
    cx: number,
    cy: number,
    rot: number,
    img: HTMLImageElement | null,
    tapeColor: string,
    fallbackVariant: 0 | 1,
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Shadow
    ctx.fillStyle = 'rgba(18, 28, 20, 0.34)';
    ctx.fillRect(-74, -88, 154, 184);

    // Polaroid card
    ctx.fillStyle = '#f6efe0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(-76, -92, 152, 182);
    ctx.strokeRect(-76, -92, 152, 182);

    // Inner photo square
    ctx.save();
    ctx.beginPath();
    ctx.rect(-62, -76, 124, 124);
    ctx.clip();

    if (img) {
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2;
      const sy = img.height > img.width ? (img.height - size) * 0.25 : (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, -62, -76, 124, 124);
      // Warm film tint
      ctx.fillStyle = 'rgba(255, 224, 184, 0.08)';
      ctx.fillRect(-62, -76, 124, 124);
    } else if (fallbackVariant === 0) {
      const g = ctx.createRadialGradient(0, -14, 10, 0, -14, 90);
      g.addColorStop(0, '#624136');
      g.addColorStop(1, '#261714');
      ctx.fillStyle = g;
      ctx.fillRect(-62, -76, 124, 124);
      ctx.fillStyle = '#e592a5';
      for (const [px, py, pr] of [
        [-14, -22, 14],
        [10, -26, 13],
        [-2, -38, 15],
        [-18, -6, 11],
        [16, -6, 12],
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const g = ctx.createLinearGradient(0, -76, 0, 48);
      g.addColorStop(0, '#1c2b42');
      g.addColorStop(1, '#3c2e26');
      ctx.fillStyle = g;
      ctx.fillRect(-62, -76, 124, 124);
      ctx.fillStyle = '#fde69a';
      ctx.beginPath();
      ctx.arc(28, -44, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d2c43';
      ctx.beginPath();
      ctx.arc(34, -48, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(74, 58, 47, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-62, -76, 124, 124);

    // Washi tape
    ctx.fillStyle = tapeColor;
    ctx.fillRect(-26, -102, 52, 18);

    ctx.restore();
  };

  drawSinglePolaroid(155, 135, -0.17, backImg, 'rgba(154, 180, 157, 0.86)', 1);
  drawSinglePolaroid(210, 224, 0.2, frontImg, 'rgba(218, 150, 162, 0.88)', 0);

  return toTexture(c, anisotropy);
}

/** 2D Illustrated Floppy-Eared Plush Bunny (draggable into the bed duvet!) */
export function drawPlushBunny2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(260, 320);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft shadow
  ctx.fillStyle = 'rgba(18, 28, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(130, 282, 58, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floppy bunny ears
  ctx.fillStyle = '#f7efe0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(92, 82, 22, 56, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(168, 82, 22, 56, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner pink ears
  ctx.fillStyle = '#eeb9c2';
  ctx.beginPath();
  ctx.ellipse(93, 86, 11, 36, -0.22, 0, Math.PI * 2);
  ctx.ellipse(167, 86, 11, 36, 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Plush body
  ctx.fillStyle = '#fbf4e7';
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.ellipse(130, 224, 48, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little bunny feet & arms
  ctx.beginPath();
  ctx.ellipse(92, 214, 16, 26, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(168, 214, 16, 26, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(104, 270, 18, 13, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(156, 270, 18, 13, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#fbf4e7';
  ctx.beginPath();
  ctx.ellipse(130, 144, 52, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(240, 152, 166, 0.65)';
  ctx.beginPath();
  ctx.ellipse(98, 154, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.ellipse(162, 154, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & sweet nose
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(111, 140, 4.2, 0, Math.PI * 2);
  ctx.arc(149, 140, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e58e9b';
  ctx.beginPath();
  ctx.ellipse(130, 148, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dusty rose neck ribbon bow
  ctx.fillStyle = '#d47c88';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(116, 188, 14, 8, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(144, 188, 14, 8, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(130, 188, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return toTexture(c, anisotropy);
}

/** 2D Cozy Illustrated Wall Calendar featuring 16.Dec 🎂 */
export function drawCalendar2D(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(300, 340);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft wall shadow behind calendar
  ctx.save();
  ctx.translate(154, 178);
  ctx.rotate(-0.04);
  ctx.fillStyle = 'rgba(18, 28, 20, 0.28)';
  ctx.beginPath();
  ctx.roundRect(-102, -112, 204, 232, 16);
  ctx.fill();

  // Hanging cord & brass pin
  ctx.strokeStyle = '#c9a66b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-48, -110);
  ctx.lineTo(0, -142);
  ctx.lineTo(48, -110);
  ctx.stroke();

  ctx.fillStyle = '#e6c373';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -142, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Paper card base (warm cream)
  ctx.fillStyle = '#fbf4e3';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-102, -112, 204, 224, 14);
  ctx.fill();
  ctx.stroke();

  // Top dusty-rose / holiday header strip
  ctx.fillStyle = '#cf6d79';
  ctx.beginPath();
  ctx.roundRect(-102, -112, 204, 52, [14, 14, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Spiral binding rings at top
  for (let i = -3; i <= 3; i++) {
    const rx = i * 24;
    ctx.fillStyle = '#4a3a2f';
    ctx.beginPath();
    ctx.arc(rx, -102, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e7d5b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rx, -112, 7, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  }

  // Month label "DEC" + mini holly accents
  ctx.fillStyle = '#fff9ee';
  ctx.font = 'bold 22px "Special Elite", "Courier Prime", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEC', 0, -82);

  // Subtle decorative horizontal divider lines
  ctx.strokeStyle = 'rgba(138, 114, 92, 0.25)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-82, 42);
  ctx.lineTo(82, 42);
  ctx.moveTo(-82, 74);
  ctx.lineTo(82, 74);
  ctx.stroke();

  // Golden birthday circle highlight behind 16.Dec
  ctx.fillStyle = 'rgba(251, 207, 232, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, -14, 68, 42, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d98c9a';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.ellipse(0, -14, 68, 42, -0.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Main handwritten / vintage "16.Dec" text
  ctx.fillStyle = '#4a3a2f';
  ctx.font = 'bold 42px "Special Elite", Georgia, serif';
  ctx.fillText('16.Dec', 0, -16);

  // Cute hand-painted Birthday Cake icon + emoji accent at bottom right/center
  // Cake base
  ctx.fillStyle = '#f8d7da';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-24, 52, 48, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Dripping cream frosting
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.moveTo(-25, 55);
  ctx.lineTo(25, 55);
  ctx.lineTo(25, 65);
  ctx.quadraticCurveTo(17, 73, 10, 65);
  ctx.quadraticCurveTo(2, 74, -6, 65);
  ctx.quadraticCurveTo(-15, 73, -25, 65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit candle on top of cake
  ctx.fillStyle = '#f6bd60';
  ctx.fillRect(-3.5, 36, 7, 17);
  ctx.strokeRect(-3.5, 36, 7, 17);

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(0, 29, 4.5, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7cc';
  ctx.beginPath();
  ctx.ellipse(0, 30, 2, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny celebration stars around date
  ctx.fillStyle = '#e0a94f';
  ctx.font = '15px sans-serif';
  ctx.fillText('✦', -68, -42);
  ctx.fillText('✦', 68, 12);
  ctx.fillText('🎂', 52, 68);

  ctx.restore();
  return toTexture(c, anisotropy);
}

const BASE_ASSETS = `${import.meta.env.BASE_URL}assets/aistudio`;

export const SCENE1_ASSET_URLS = {
  tree: `${BASE_ASSETS}/img_v3_0217s_9841cb0f-2ecc-4b9b-89a7-a822470ebf2g_f0c9ce13.png`,
  pinkStar: `${BASE_ASSETS}/image_025fbc2a.png`,
  redCreamBall: `${BASE_ASSETS}/image_c86ea912.png`,
  greenBotanicalBall: `${BASE_ASSETS}/image_f4e9c3b2.png`,
  crystal: `${BASE_ASSETS}/img_v3_0217s_33edb3f5-9082-4514-8560-95db804a584g_b3a6e08d.png`,
  pinkFloralBall: `${BASE_ASSETS}/image_2c387359.png`,
  robinWreath: `${BASE_ASSETS}/image_3fd612f0.png`,
  garland: `${BASE_ASSETS}/img_v3_0217s_b1e5fb8a-a488-42b6-9fa2-2c7fc4b0e51g_6ae5af9f.png`,
  guitar: `${BASE_ASSETS}/image_efc1c084.png`,
  bed: `${BASE_ASSETS}/image_6bc64289.png`,
  bunny: `${BASE_ASSETS}/img_v3_0217s_dddeac2a-e04a-4614-87f3-c423596fc75g_9f9fde4e.png`,
  lamp: `${BASE_ASSETS}/img_v3_0217s_98a5430a-f342-450e-922a-cc7135e3e3cg_fd78f275.png`,
} as const;

/**
 * Loads a PNG/JPG asset, automatically strips baked-in light/dark checkerboard
 * or grey margins (preserving true alpha PNGs as-is), crops tightly around the
 * illustration, and renders centered onto a clean canvas matching targetAspect.
 */
export function loadCutoutTextureFromUrl(
  url: string,
  targetAspect: number,
  anisotropy = 4,
  onReady: (tex: THREE.Texture) => void,
): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const w = Math.max(16, Math.round(img.width * scale));
    const h = Math.max(16, Math.round(img.height * scale));

    const workCanvas = document.createElement('canvas');
    workCanvas.width = w;
    workCanvas.height = h;
    const wctx = workCanvas.getContext('2d');
    if (!wctx) return;
    wctx.drawImage(img, 0, 0, w, h);

    const imgData = wctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const total = w * h;

    const getCornerStats = (cx: number, cy: number) => {
      const idx = (cy * w + cx) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      const luma = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      return { luma, sat, a };
    };

    const corners = [
      getCornerStats(2, 2),
      getCornerStats(w - 3, 2),
      getCornerStats(2, h - 3),
      getCornerStats(w - 3, h - 3),
    ];
    const hasNativeAlpha = corners.some((c) => c.a < 200);

    if (!hasNativeAlpha) {
      const avgLuma = corners.reduce((s, c) => s + c.luma, 0) / corners.length;
      const avgSat = corners.reduce((s, c) => s + c.sat, 0) / corners.length;
      const mode: 'dark' | 'greyFrame' | 'light' =
        avgLuma < 85 ? 'dark' : avgLuma < 175 && avgSat < 18 ? 'greyFrame' : 'light';

      const isBg = (p: number): boolean => {
        const i = p * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const luma = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (mode === 'dark') {
          return sat <= 16 && luma <= 88;
        }
        if (mode === 'greyFrame') {
          return sat <= 16 && luma >= 85;
        }
        return sat <= 5 && luma >= 220 && Math.abs(r - b) <= 4;
      };

      const cleared = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const trySeed = (p: number) => {
        if (cleared[p] || !isBg(p)) return;
        cleared[p] = 1;
        queue[tail++] = p;
      };

      for (let x = 0; x < w; x++) {
        trySeed(x);
        trySeed((h - 1) * w + x);
      }
      for (let y = 1; y < h - 1; y++) {
        trySeed(y * w);
        trySeed(y * w + (w - 1));
      }

      while (head < tail) {
        const p = queue[head++];
        const x = p % w;
        const y = (p - x) / w;
        if (x > 0) trySeed(p - 1);
        if (x < w - 1) trySeed(p + 1);
        if (y > 0) trySeed(p - w);
        if (y < h - 1) trySeed(p + w);
      }

      // Enclosed checkerboard cutout removal (e.g. bed iron bars, wreath ring, ornament loops)
      const visited = new Uint8Array(total);
      const compQueue = new Int32Array(total);
      for (let y = 2; y < h - 2; y++) {
        for (let x = 2; x < w - 2; x++) {
          const start = y * w + x;
          if (cleared[start] || visited[start] || !isBg(start)) continue;

          let cHead = 0;
          let cTail = 0;
          visited[start] = 1;
          compQueue[cTail++] = start;

          let hasDarkCore = false;
          let hasFlatGreyCell = false;
          let hasFlatWhiteCell = false;

          while (cHead < cTail) {
            const cp = compQueue[cHead++];
            const cx = cp % w;
            const cy = (cp - cx) / w;

            const ci = cp * 4;
            const cr = data[ci];
            const cg = data[ci + 1];
            const cb = data[ci + 2];
            const cluma = (cr + cg + cb) / 3;
            const csat = Math.max(cr, cg, cb) - Math.min(cr, cg, cb);

            if (cx > 1 && cx < w - 2 && cy > 1 && cy < h - 2) {
              const allNeighborsMatch =
                isBg(cp - 1) && isBg(cp + 1) && isBg(cp - w) && isBg(cp + w);
              if (allNeighborsMatch) {
                if (mode === 'dark' && cluma <= 76 && csat <= 14) {
                  hasDarkCore = true;
                } else if (mode !== 'dark' && csat <= 4) {
                  if (cluma >= 218 && cluma <= 246) hasFlatGreyCell = true;
                  if (cluma >= 249) hasFlatWhiteCell = true;
                }
              }
            }

            const pushN = (np: number) => {
              if (!cleared[np] && !visited[np] && isBg(np)) {
                visited[np] = 1;
                compQueue[cTail++] = np;
              }
            };
            if (cx > 0) pushN(cp - 1);
            if (cx < w - 1) pushN(cp + 1);
            if (cy > 0) pushN(cp - w);
            if (cy < h - 1) pushN(cp + w);
          }

          const shouldClear =
            mode === 'dark'
              ? cTail >= 28 && hasDarkCore
              : cTail >= 42 && hasFlatGreyCell && hasFlatWhiteCell;

          if (shouldClear) {
            for (let k = 0; k < cTail; k++) {
              cleared[compQueue[k]] = 1;
            }
          }
        }
      }

      // Apply transparency + 1px soft edge feathering on boundary anti-aliased fringe
      for (let p = 0; p < total; p++) {
        if (cleared[p]) {
          data[p * 4 + 3] = 0;
        }
      }
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (cleared[p]) continue;
          const touchesBg =
            cleared[p - 1] || cleared[p + 1] || cleared[p - w] || cleared[p + w];
          if (!touchesBg) continue;
          const i = p * 4;
          const luma = (data[i] + data[i + 1] + data[i + 2]) / 3;
          const sat = Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
          if (
            (mode === 'dark' && sat <= 18 && luma <= 95) ||
            (mode !== 'dark' && sat <= 14 && luma >= 205)
          ) {
            data[i + 3] = Math.round(data[i + 3] * 0.42);
          }
        }
      }

      wctx.putImageData(imgData, 0, 0);
    }

    // Tight crop around non-transparent content
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) {
      minX = 0;
      minY = 0;
      maxX = w - 1;
      maxY = h - 1;
    }

    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;

    const outBase = 768;
    const outW = targetAspect >= 1 ? outBase : Math.round(outBase * targetAspect);
    const outH = targetAspect >= 1 ? Math.round(outBase / targetAspect) : outBase;

    const [outCanvas, outCtx] = createCanvas(outW, outH);
    const padFactor = 0.94;
    const drawScale = Math.min((outW * padFactor) / cropW, (outH * padFactor) / cropH);
    const destW = cropW * drawScale;
    const destH = cropH * drawScale;
    const destX = (outW - destW) * 0.5;
    const destY = (outH - destH) * 0.5;

    outCtx.drawImage(workCanvas, minX, minY, cropW, cropH, destX, destY, destW, destH);
    onReady(toTexture(outCanvas, anisotropy));
  };
  img.src = url;
}

/** Loads a user-drawn PNG/JPG into a Three.js sRGB CanvasTexture */
export function loadCustomTextureFromUrl(
  url: string,
  anisotropy = 4,
  onReady: (tex: THREE.Texture) => void,
): void {
  loadCutoutTextureFromUrl(url, 1, anisotropy, onReady);
}

