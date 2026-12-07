// render.js — everything the eye sees: the players and their kits, the ball
// with its shadow and trail, the scoreboard and clock, the banners, and the
// title and full-time screens. Nothing here changes the game, only shows it.
import { BALL, GOAL, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { clockText } from './match.js';
import { drawBoards, drawPitch, drawStands, roundRect } from './pitch.js';

function teamColor(teamKey) {
  return TEAMS[teamKey];
}

export function drawPlayer(ctx, p, isControlled, time) {
  const team = teamColor(p.team);
  const r = PLAYER.radius;
  const bob = p.celebrate > 0 ? -Math.abs(Math.sin(time * 9)) * 7 : 0;
  const x = p.x, y = p.y + bob;

  // Shadow on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.85, r * 0.95, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();

  // A celebrating scorer throws his arms up.
  if (p.celebrate > 0) {
    ctx.strokeStyle = team.shirt;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - 2); ctx.lineTo(x - r * 1.5, y - r * 1.6);
    ctx.moveTo(x + r * 0.7, y - 2); ctx.lineTo(x + r * 1.5, y - r * 1.6);
    ctx.stroke();
  }

  // The kit: a shirt-coloured disc with a trim ring, shorts below, and the
  // number big enough to read at a glance.
  ctx.fillStyle = team.shorts;
  ctx.beginPath(); ctx.arc(x, y + r * 0.62, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
  // Direction tick: where the player is facing.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + p.faceX * (r - 3), y + p.faceY * (r - 3));
  ctx.lineTo(x + p.faceX * (r + 4), y + p.faceY * (r + 4));
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), x, y + 0.5);
  ctx.textBaseline = 'alphabetic';

  // The keeper wears gloves: two pale dots at his sides.
  if (p.role === 'GK') {
    ctx.fillStyle = '#f5f0e1';
    ctx.beginPath(); ctx.arc(x - r - 1, y + 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r + 1, y + 2, 3, 0, Math.PI * 2); ctx.fill();
  }

  // The controlled player: a gold ring, a name tag, and a stamina bar.
  if (isControlled) {
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.font = 'bold 12px sans-serif';
    const label = `${p.num} ${p.name}`;
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(10,14,10,0.78)';
    roundRect(ctx, x - w / 2, y - r - 26, w, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#f5c542';
    ctx.fillText(label, x, y - r - 13);
    // Stamina bar under the player: green to red as the legs go.
    const bw = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - bw / 2, y + r + 7, bw, 5);
    ctx.fillStyle = p.stamina > 50 ? '#2ecc71' : p.stamina > 20 ? '#f5c542' : '#e74c3c';
    ctx.fillRect(x - bw / 2 + 1, y + r + 8, (bw - 2) * (p.stamina / 100), 3);
  }
}

export function drawBall(ctx, ball) {
  // The motion trail: the ball reads at speed because you can see where it
  // has been, not just where it is.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const a = (i / ball.trail.length) * 0.45;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z, BALL.radius * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the grass; the ball rises above it.
  const h = ball.z;
  const shrink = Math.max(0.45, 1 - h / 260);
  ctx.fillStyle = `rgba(0,0,0,${(0.32 * shrink).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.9, BALL.radius * shrink, BALL.radius * 0.45 * shrink, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself grows as it climbs, so a rising shot reads as rising.
  const br = BALL.radius * (1 + h / 320);
  const by = ball.y - h;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, by, br, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(ball.x, by, br - 0.7, 0, Math.PI * 2); ctx.stroke();
  // Patches, rotating with the spin.
  ctx.fillStyle = '#20242a';
  const a = ball.spin;
  ctx.beginPath(); ctx.arc(ball.x + Math.cos(a) * br * 0.45, by + Math.sin(a) * br * 0.45, br * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x - Math.cos(a + 1.2) * br * 0.45, by - Math.sin(a + 1.2) * br * 0.45, br * 0.22, 0, Math.PI * 2); ctx.fill();
}

function drawPassFlash(ctx, match) {
  const f = match.passFlash;
  if (!f) return;
  const alpha = Math.max(0, Math.min(1, f.t / 0.55));
  ctx.save();
  ctx.strokeStyle = `rgba(245,197,66,${(0.9 * alpha).toFixed(2)})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
  ctx.setLineDash([]);
  // The receiver is ringed so the pass can be read before it arrives.
  if (f.to) {
    ctx.strokeStyle = `rgba(245,197,66,${(0.9 * alpha).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(f.to.x, f.to.y, PLAYER.radius + 6, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawShotPower(ctx, match) {
  if (!match.charging || !match.controlled) return;
  const p = match.controlled;
  const w = 64, h = 9;
  const x = p.x - w / 2, y = p.y - PLAYER.radius - 34;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#2ecc71'); grad.addColorStop(0.6, '#f5c542'); grad.addColorStop(1, '#e74c3c');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * match.shotCharge, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEMBAKAN', p.x, y - 5);
}

export function drawScoreboard(ctx, match) {
  const w = 470, h = 64, x = (VIEW.w - w) / 2, y = 6;
  ctx.fillStyle = 'rgba(8,12,8,0.88)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('WKF', x + 78, y + 23);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('KPU', x + w - 78, y + 23);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${match.score.home} - ${match.score.away}`, x + w / 2, y + 27);
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '11px sans-serif';
  ctx.fillText('WARUNG KOPI FC', x + 78, y + 42);
  ctx.fillText('KAMPUNG UNITED', x + w - 78, y + 42);
  // Half and clock share one line under the score, so nothing overlaps.
  const halfLabel = match.state === 'title' ? 'DERBY KAMPUNG'
    : match.half === 1 ? 'BABAK 1' : match.state === 'halftime' ? 'ISTIRAHAT' : 'BABAK 2';
  const clock = match.state === 'fulltime' ? '90:00' : clockText(match);
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${halfLabel}  ·  ${clock}`, x + w / 2, y + 58);
  ctx.textAlign = 'left';
}

function banner(ctx, title, sub, y = 100) {
  const w = 620, h = sub ? 96 : 66;
  const x = (VIEW.w - w) / 2;
  ctx.fillStyle = 'rgba(8,12,8,0.82)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(title, VIEW.w / 2, y + (sub ? 46 : 44));
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(sub, VIEW.w / 2, y + 76);
  }
  ctx.textAlign = 'left';
}

export function drawTitleScreen(ctx, match, time) {
  ctx.fillStyle = 'rgba(6,10,6,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('DERBY KAMPUNG', VIEW.w / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Warung Kopi FC  vs  Kampung United', VIEW.w / 2, 292);
  ctx.fillStyle = '#f5c542';
  ctx.font = '20px sans-serif';
  ctx.fillText('Siapa yang pulang bawa kopi terakhir?', VIEW.w / 2, 326);
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tekan ENTER untuk kick-off', VIEW.w / 2, 396);
  }
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / panah — gerak      X — umpan      Spasi (tahan) — tembak      Shift — sprint', VIEW.w / 2, 452);
  ctx.fillText('Z — tekel      Klik — umpan ke titik      R — ulang      P — jeda      M — suara', VIEW.w / 2, 478);
  ctx.fillStyle = '#f5c542';
  ctx.font = '15px sans-serif';
  ctx.fillText('2 × 45 menit • 7 lawan 7 • stamina, umpan, pressing, dan tembakan melambung', VIEW.w / 2, 516);
  ctx.textAlign = 'left';
}

export function drawFulltime(ctx, match) {
  ctx.fillStyle = 'rgba(6,10,6,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const homeWon = match.score.home > match.score.away;
  const draw = match.score.home === match.score.away;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('PELUIT AKHIR', VIEW.w / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`WARUNG KOPI FC  ${match.score.home} - ${match.score.away}  KAMPUNG UNITED`, VIEW.w / 2, 248);
  ctx.fillStyle = '#f5c542';
  ctx.font = '20px sans-serif';
  ctx.fillText(
    draw ? 'Imbang — kopi terakhir dibagi dua.'
      : homeWon ? 'Warung Kopi FC menang — kopi terakhir aman di tangan kampung.'
      : 'Kampung United menang — warung kopi tutup lebih awal malam ini.',
    VIEW.w / 2, 288,
  );
  // Scorers.
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  let y = 332;
  if (match.scorers.length === 0) {
    ctx.fillStyle = '#cfd8dc';
    ctx.fillText('Tidak ada gol — pertahanan kedua tim terlalu rapat.', VIEW.w / 2, y);
    y += 30;
  } else {
    for (const s of match.scorers) {
      const teamName = s.team === 'home' ? 'WKF' : 'KPU';
      ctx.fillText(`${s.name} (${teamName}) — ${s.minute}'`, VIEW.w / 2, y);
      y += 28;
    }
  }
  // Stats: shots, pass accuracy, possession.
  y += 14;
  const st = match.stats;
  const possTotal = Math.max(1, st.possessionSec.home + st.possessionSec.away);
  const possHome = Math.round((st.possessionSec.home / possTotal) * 100);
  const acc = (t) => st.passes[t] === 0 ? '—' : `${Math.round((st.completedPasses[t] / st.passes[t]) * 100)}%`;
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '17px sans-serif';
  ctx.fillText(`Tembakan   ${st.shots.home} - ${st.shots.away}      Akurasi umpan   ${acc('home')} - ${acc('away')}      Penguasaan bola   ${possHome}% - ${100 - possHome}%`, VIEW.w / 2, y);
  // Always visible: the way back into another match.
  ctx.fillStyle = '#2ec4b6';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Tekan R untuk main lagi', VIEW.w / 2, y + 56);
  ctx.textAlign = 'left';
}

export function drawHintBar(ctx) {
  // A slim strip inside the bottom stand: the controls, always visible,
  // never clipped by the edge of the screen.
  const y = 690, h = 24;
  ctx.fillStyle = 'rgba(8,12,8,0.72)';
  roundRect(ctx, 250, y, VIEW.w - 500, h, 12); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD gerak  •  X umpan  •  Spasi tembak (tahan)  •  Shift sprint  •  Z tekel  •  Klik umpan ke titik', VIEW.w / 2, y + 17);
  ctx.textAlign = 'left';
}

export function drawTouchButtons(ctx, isTouch) {
  if (!isTouch) return;
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#f5c542';
  roundRect(ctx, VIEW.w - 150, VIEW.h - 140, 120, 56, 12); ctx.fill();
  roundRect(ctx, VIEW.w - 150, VIEW.h - 74, 120, 56, 12); ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEMBAK', VIEW.w - 90, VIEW.h - 104);
  ctx.fillText('UMPAN', VIEW.w - 90, VIEW.h - 38);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// The commentary line under the scoreboard: what just happened.
export function drawEvents(ctx, match) {
  if (match.events.length === 0) return;
  ctx.textAlign = 'center';
  ctx.font = '13px sans-serif';
  const text = match.events[match.events.length - 1];
  const w = ctx.measureText(text).width + 28;
  // The line sits in the bottom stand, clear of the boards and the pitch.
  const y = 656;
  ctx.fillStyle = 'rgba(8,12,8,0.66)';
  roundRect(ctx, (VIEW.w - w) / 2, y, w, 22, 11); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, VIEW.w / 2, y + 15);
  ctx.textAlign = 'left';
}

export function render(ctx, match, crowd, time, isTouch) {
  drawStands(ctx, crowd, time);
  drawBoards(ctx);
  drawPitch(ctx);

  // Players, far side first so near-side players overlap correctly.
  const all = [...match.home.players, ...match.away.players]
    .sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p, p === match.controlled && match.state === 'play', time);
  drawPassFlash(ctx, match);
  drawBall(ctx, match.ball);
  drawShotPower(ctx, match);

  // Confetti falls over everything when the crowd erupts.
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }

  if (match.state === 'title') drawTitleScreen(ctx, match, time);
  else if (match.state === 'kickoff') banner(ctx, 'KICK-OFF!', `${TEAMS.home.name} vs ${TEAMS.away.name}`);
  else if (match.state === 'goal' && match.goalFlash) {
    const t = match.goalFlash.team === 'home' ? TEAMS.home : TEAMS.away;
    banner(ctx, 'GOOOL!', `${t.name} — ${match.goalFlash.name} ${match.goalFlash.minute}'`);
  } else if (match.state === 'halftime') {
    banner(ctx, 'ISTIRAHAT', `Skor sementara ${match.score.home} - ${match.score.away}`);
  } else if (match.state === 'fulltime') {
    drawFulltime(ctx, match);
  }

  if (match.paused) banner(ctx, 'JEDA', 'Tekan P untuk lanjut', 300);

  // Scoreboard and commentary stay bright above the dimming overlays.
  drawScoreboard(ctx, match);
  drawEvents(ctx, match);
  drawHintBar(ctx);
  drawTouchButtons(ctx, isTouch);
}
