// crowd.js — the stands: hundreds of supporters who watch the ball, jump
// when their side scores, and throw confetti when the net ripples.
import { mulberry32, range } from './random.js';

const SHIRT_COLORS = [
  '#e74c3c', '#f1c40f', '#ecf0f1', '#3498db', '#e67e22',
  '#9b59b6', '#1abc9c', '#fd79a8', '#fdcb6e', '#dfe6e9',
];

export function createCrowd(seed = 7) {
  const rng = mulberry32(seed);
  const fans = [];
  // Two stands: a deep one above the pitch, a shallower one below it.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 150; i++) {
      fans.push(makeFan(rng, 30 + i * 8.2 + range(rng, -3, 3), 12 + row * 13, 'top'));
    }
  }
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 140; i++) {
      fans.push(makeFan(rng, 40 + i * 8.6 + range(rng, -3, 3), 662 + row * 14, 'bottom'));
    }
  }
  // A pocket of home supporters behind the left goal, waving a banner.
  for (let i = 0; i < 26; i++) {
    fans.push(makeFan(rng, 14 + range(rng, -4, 4), 250 + i * 7, 'left'));
  }
  return { fans, excitement: 0.15, confetti: [] };
}

function makeFan(rng, x, y, stand) {
  return {
    x, y, stand,
    color: SHIRT_COLORS[Math.floor(rng() * SHIRT_COLORS.length)],
    skin: ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'][Math.floor(rng() * 4)],
    phase: rng() * Math.PI * 2,
    jump: rng(), // some fans jump higher than others
  };
}

// The crowd watches the ball: excitement rises on goals and near misses and
// settles back down as play goes on.
export function stepCrowd(crowd, match, dt) {
  const target = match.state === 'goal' ? 1
    : match.lastEvent === 'save' ? 0.7
    : 0.18;
  crowd.excitement += (target - crowd.excitement) * Math.min(1, dt * (target > crowd.excitement ? 6 : 0.5));
  if (match.lastEvent === 'save') match.lastEvent = null;

  for (const c of crowd.confetti) {
    c.vy += 260 * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    c.rot += c.vr * dt; c.life -= dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.life > 0 && c.y < 720);
}

export function burstConfetti(crowd, x, y, n = 90, rng = Math.random) {
  const colors = ['#f5c542', '#e74c3c', '#3498db', '#ecf0f1', '#2ecc71', '#9b59b6'];
  for (let i = 0; i < n; i++) {
    crowd.confetti.push({
      x: x + (rng() - 0.5) * 120, y: y + (rng() - 0.5) * 40,
      vx: (rng() - 0.5) * 260, vy: -80 - rng() * 220,
      rot: rng() * Math.PI * 2, vr: (rng() - 0.5) * 12,
      w: 5 + rng() * 5, h: 3 + rng() * 4,
      color: colors[Math.floor(rng() * colors.length)],
      life: 1.6 + rng() * 1.2,
    });
  }
}

// How high a fan is bouncing right now, in px: a jumping crowd is a crowd
// that has just seen the ball cross the line.
export function fanBounce(fan, crowd, time) {
  const e = crowd.excitement;
  if (e < 0.3) return Math.sin(time * 1.4 + fan.phase) * 0.6;
  return -Math.abs(Math.sin(time * 7 + fan.phase)) * (2 + e * 9 * fan.jump);
}
