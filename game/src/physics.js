// physics.js — the ball: how it rolls, flies, bounces off the frame of the
// goal and drops back to the grass. Height (z) is real here: a shot rises,
// its shadow stays on the ground, and the ball grows as it climbs.
import { BALL, GOAL, PITCH } from './config.js';

export function createBall() {
  return {
    x: PITCH.cx, y: PITCH.cy, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null,        // the player dribbling it, or null while it travels
    lastTouch: null,    // team key that touched it last
    noTrap: null,       // the passer, who cannot re-trap his own pass at once
    noTrapT: 0,         // seconds left of that protection
    trail: [],          // recent {x, y, z} spots, drawn as a motion trail
    spin: 0,
  };
}

export function resetBall(ball, x = PITCH.cx, y = PITCH.cy) {
  ball.x = x; ball.y = y; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null; ball.trail.length = 0;
  ball.noTrap = null; ball.noTrapT = 0;
}

// Kick the ball along the ground toward (tx, ty) at `speed`.
export function passBall(ball, tx, ty, speed) {
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed; ball.vy = (dy / d) * speed;
  ball.vz = 0; ball.owner = null;
}

// A shot: fast, rising, aimed at a point on the goal line.
export function shootBall(ball, tx, ty, power) {
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = BALL.shotMinSpeed + power * (BALL.shotMaxSpeed - BALL.shotMinSpeed);
  ball.vx = (dx / d) * speed; ball.vy = (dy / d) * speed;
  ball.vz = 180 + power * 420; // the harder the shot, the higher it rises
  ball.owner = null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Step the ball one frame. Returns 'goal-home' | 'goal-away' when the ball
// crosses a goal line inside the mouth and under the bar, else null.
export function stepBall(ball, dt) {
  if (ball.noTrapT > 0) ball.noTrapT -= dt;
  if (ball.owner) {
    // Dribbling: the ball rides at its owner's feet.
    ball.x = ball.owner.x + ball.owner.faceX * 17;
    ball.y = ball.owner.y + ball.owner.faceY * 17;
    ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    if (ball.z > 0) ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    const damp = Math.exp(-(ball.z > 0 ? BALL.airDrag : BALL.groundFriction) * dt);
    ball.vx *= damp; ball.vy *= damp;
    if (Math.abs(ball.vx) < 4) ball.vx = 0;
    if (Math.abs(ball.vy) < 4) ball.vy = 0;
    ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  }

  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  const top = PITCH.cy - GOAL.halfMouth, bottom = PITCH.cy + GOAL.halfMouth;

  // Goal lines: inside the mouth and under the bar is a goal; the woodwork
  // and the net frame bounce the ball back. Home attacks right, away left.
  if (ball.x - BALL.radius < PITCH.x0) {
    if (ball.y > top && ball.y < bottom && ball.z < GOAL.crossbarZ) return 'goal-away';
    if (ball.y > top - 6 && ball.y < bottom + 6 && ball.z >= GOAL.crossbarZ) {
      ball.vz = -Math.abs(ball.vz) * 0.5; // off the crossbar
    }
    ball.x = PITCH.x0 + BALL.radius;
    if (ball.vx < 0) ball.vx = -ball.vx * 0.55;
  }
  if (ball.x + BALL.radius > PITCH.x1) {
    if (ball.y > top && ball.y < bottom && ball.z < GOAL.crossbarZ) return 'goal-home';
    if (ball.y > top - 6 && ball.y < bottom + 6 && ball.z >= GOAL.crossbarZ) {
      ball.vz = -Math.abs(ball.vz) * 0.5;
    }
    ball.x = PITCH.x1 - BALL.radius;
    if (ball.vx > 0) ball.vx = -ball.vx * 0.55;
  }

  // Touchlines bounce the ball back in: arcade rules, the game never stops.
  if (ball.y - BALL.radius < PITCH.y0) {
    ball.y = PITCH.y0 + BALL.radius;
    if (ball.vy < 0) ball.vy = -ball.vy * 0.6;
  }
  if (ball.y + BALL.radius > PITCH.y1) {
    ball.y = PITCH.y1 - BALL.radius;
    if (ball.vy > 0) ball.vy = -ball.vy * 0.6;
  }
  return null;
}
