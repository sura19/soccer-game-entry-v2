// pitch.js — the ground the game is played on: mowed stripes, marked areas,
// two goals with nets, corner flags, and the boards that frame it all.
import { BOARDS, GOAL, PITCH, VIEW } from './config.js';
import { fanBounce } from './crowd.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStands(ctx, crowd, time) {
  // The ground under the stands: dark green terraces.
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, 0, VIEW.w, 86);
  ctx.fillRect(0, 648, VIEW.w, VIEW.h - 648);
  ctx.fillStyle = '#173d22';
  ctx.fillRect(0, 60, VIEW.w, 4);
  ctx.fillRect(0, 648, VIEW.w, 4);

  // The fans themselves, each a head and shoulders, bouncing with the game.
  for (const fan of crowd.fans) {
    const bounce = fanBounce(fan, crowd, time);
    const y = fan.y + bounce;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, y + 3, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fan.skin;
    ctx.beginPath();
    ctx.arc(fan.x, y - 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Raised arms when the crowd erupts.
    if (crowd.excitement > 0.55) {
      ctx.strokeStyle = fan.skin;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fan.x - 4, y + 1); ctx.lineTo(fan.x - 7, y - 7);
      ctx.moveTo(fan.x + 4, y + 1); ctx.lineTo(fan.x + 7, y - 7);
      ctx.stroke();
    }
  }

  // The home end's banner, held up behind the left goal.
  ctx.save();
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(6, 330, 34, 56);
  ctx.fillStyle = '#7e271e';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WKF', 23, 352);
  ctx.fillText('KOPI', 23, 366);
  ctx.fillText('PANAS', 23, 378);
  ctx.restore();
}

export function drawBoards(ctx) {
  const strips = [
    { y: 64, h: 22 },   // above the pitch
    { y: 630, h: 18 },  // below the pitch
  ];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strips.forEach((strip, si) => {
    let x = 0;
    let i = si * 2;
    while (x < VIEW.w) {
      const text = BOARDS[i % BOARDS.length];
      const w = 200 + (text.length % 3) * 24;
      ctx.fillStyle = i % 2 === 0 ? '#f5f0e1' : '#20242a';
      ctx.fillRect(x, strip.y, w, strip.h);
      ctx.fillStyle = i % 2 === 0 ? '#7e271e' : '#f5c542';
      ctx.font = `bold ${strip.h - 6}px sans-serif`;
      ctx.fillText(text, x + w / 2, strip.y + strip.h / 2 + 0.5);
      x += w;
      i++;
    }
  });
  ctx.textBaseline = 'alphabetic';
}

export function drawPitch(ctx) {
  const { x0, y0, x1, y1, cx, cy } = PITCH;
  // Mowed stripes, alternating light and dark green.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9b4f' : '#358a45';
    ctx.fillRect(x0 + (i * PITCH.w) / stripes, y0, PITCH.w / stripes + 1, PITCH.h);
  }
  // A soft vignette so the middle of the play reads first.
  const glow = ctx.createRadialGradient(cx, cy, 80, cx, cy, 720);
  glow.addColorStop(0, 'rgba(255,255,255,0.05)');
  glow.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = glow;
  ctx.fillRect(x0, y0, PITCH.w, PITCH.h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;

  // Boundary, halfway line, centre circle and spot.
  ctx.strokeRect(x0, y0, PITCH.w, PITCH.h);
  ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y1); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

  // Penalty areas, six-yard boxes, arcs and spots, both ends.
  for (const side of [-1, 1]) {
    const gx = side === -1 ? x0 : x1;
    const dir = -side; // into the pitch
    const boxW = 150, boxH = 300, sixW = 62, sixH = 170;
    ctx.strokeRect(Math.min(gx, gx + dir * boxW), cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(Math.min(gx, gx + dir * sixW), cy - sixH / 2, sixW, sixH);
    // The D.
    ctx.beginPath();
    ctx.arc(gx + dir * boxW, cy, 62, side === -1 ? -Math.PI / 3 : Math.PI * 0.66, side === -1 ? Math.PI / 3 : Math.PI * 1.34);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath(); ctx.arc(gx + dir * 108, cy, 4, 0, Math.PI * 2); ctx.fill();
    // Corner arcs.
    const cyTop = y0, cyBot = y1;
    ctx.beginPath(); ctx.arc(gx, cyTop, 12, side === -1 ? 0 : Math.PI / 2, side === -1 ? Math.PI / 2 : Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx, cyBot, 12, side === -1 ? -Math.PI / 2 : Math.PI, side === -1 ? 0 : Math.PI * 1.5); ctx.stroke();
  }

  // Corner flags.
  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 2;
  for (const [fx, fy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 14); ctx.stroke();
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.moveTo(fx, fy - 14); ctx.lineTo(fx + 10, fy - 10); ctx.lineTo(fx, fy - 6); ctx.closePath(); ctx.fill();
  }

  drawGoals(ctx);
}

function drawGoals(ctx) {
  const { x0, y0, x1, y1, cy } = PITCH;
  const top = cy - GOAL.halfMouth, bottom = cy + GOAL.halfMouth;
  for (const side of [-1, 1]) {
    const gx = side === -1 ? x0 : x1;
    const nx = gx + side * GOAL.depth; // outer edge of the net
    // Net: white mesh on a dark backing, so the goal reads at a glance.
    ctx.fillStyle = 'rgba(10,14,10,0.55)';
    ctx.fillRect(Math.min(gx, nx), top, GOAL.depth, bottom - top);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    for (let y = top; y <= bottom; y += 10) {
      ctx.beginPath(); ctx.moveTo(Math.min(gx, nx), y); ctx.lineTo(Math.max(gx, nx), y); ctx.stroke();
    }
    for (let x = Math.min(gx, nx); x <= Math.max(gx, nx); x += 9) {
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, top); ctx.lineTo(nx, top); ctx.lineTo(nx, bottom); ctx.lineTo(gx, bottom);
    ctx.stroke();
  }
}

export { roundRect };
