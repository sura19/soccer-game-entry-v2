// team-ai.js — how a team plays without the ball in its hands: holding a
// shape, pressing the carrier, covering the goal, and — when the AI has the
// ball — building a move instead of chasing it.
import { BALL, GOAL, PITCH, PLAYER } from './config.js';
import { ballSpeed } from './physics.js';
import { goalkeeperOf, playerSpeed, steerPlayer } from './players.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Where a player wants to be when their team does NOT have the ball: their
// formation spot, shifted toward the ball so the team stays compact.
export function defensiveSpot(p, ball, attackDir) {
  const shift = (ball.x - PITCH.cx) * 0.32 * attackDir;
  const yShift = (ball.y - PITCH.cy) * 0.28;
  return {
    x: clamp(p.homeX + shift, PITCH.x0 + 20, PITCH.x1 - 20),
    y: clamp(p.homeY + yShift, PITCH.y0 + 20, PITCH.y1 - 20),
  };
}

// Where a player wants to be when their team HAS the ball: push up, spread
// wide, and offer a passing lane ahead of the carrier.
export function attackingSpot(p, ball, attackDir) {
  const push = p.role === 'FW' ? 0.16 : p.role === 'MF' ? 0.10 : 0.04;
  const x = clamp(p.homeX + attackDir * push * PITCH.w + (ball.x - PITCH.cx) * 0.25,
    PITCH.x0 + 20, PITCH.x1 - 20);
  const y = clamp(p.homeY + (ball.y - PITCH.cy) * 0.15, PITCH.y0 + 20, PITCH.y1 - 20);
  return { x, y };
}

function goalXFor(team) {
  // The goal this team attacks.
  return team.side === -1 ? PITCH.x1 : PITCH.x0;
}

function ownGoalX(team) {
  return team.side === -1 ? PITCH.x0 : PITCH.x1;
}

// Pick a pass target for an AI carrier: the team-mate furthest up the pitch
// with a reasonably clear lane, preferring one ahead of the ball. A defender
// standing in the lane kills the pass.
export function choosePassTarget(match, team, carrier, ball) {
  const mates = team.players.filter((p) => p !== carrier && p.role !== 'GK');
  const foes = team.key === 'home' ? match.away.players : match.home.players;
  const gx = goalXFor(team);
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const progress = (m.x - ball.x) * (gx > PITCH.cx ? 1 : -1);
    const dist = Math.hypot(m.x - ball.x, m.y - ball.y);
    if (dist < 60 || dist > 620) continue;
    let score = progress * 1.6 - dist * 0.25 + (m.role === 'FW' ? 30 : 0);
    const lane = closestFoeInLane(foes, carrier, m);
    if (lane < 25) score -= 400;
    else if (lane < 45) score -= 150;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// How close the nearest opponent comes to the line from `from` to `to`.
function closestFoeInLane(foes, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len2 = dx * dx + dy * dy || 1;
  let best = Infinity;
  for (const f of foes) {
    let t = ((f.x - from.x) * dx + (f.y - from.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = from.x + t * dx, py = from.y + t * dy;
    best = Math.min(best, Math.hypot(f.x - px, f.y - py));
  }
  return best;
}

// One AI-controlled player, one frame. `hasBall` says whether this player's
// team owns the ball; `carrier` is the ball's owner (either team).
export function stepAiPlayer(match, team, p, hasBall, carrier, dt) {
  const ball = match.ball;
  const gx = goalXFor(team);
  const ogx = ownGoalX(team);

  // Run onto an incoming pass addressed to this player: a pass only counts
  // when the receiver meets it, so the receiver chases the ball's line.
  if (!ball.owner && match.passTarget === p && ball.lastTouch === p.team) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (ballSpeed(ball) > 60 || d < 120) {
      steerPlayer(p, ball.x + ball.vx * 0.2, ball.y + ball.vy * 0.2, playerSpeed(p), dt);
      return;
    }
  }

  if (p.role === 'GK') {
    // The keeper guards his line, shuffling with the ball, and dives at
    // shots: a dive is triggered by the match when a shot is struck.
    const tx = ogx + (team.side === -1 ? 16 : -16);
    const ty = clamp(PITCH.cy + (ball.y - PITCH.cy) * 0.32,
      PITCH.cy - 70, PITCH.cy + 70);
    steerPlayer(p, tx, ty, playerSpeed(p) * 0.9, dt);
    return;
  }

  if (carrier === p) {
    // With the ball: dribble up the pitch in your own lane, pass when
    // pressed or when a team-mate is free ahead, shoot when close enough
    // to smell the goal. A carrier holds the ball a beat before passing —
    // panic passes are not a move.
    const distGoal = Math.hypot(gx - p.x, PITCH.cy - p.y);
    const pressed = nearestOpponent(match, team, p, 45);
    if (distGoal < 250 && Math.abs(p.y - PITCH.cy) < 150) {
      match.aiShoot(p, gx);
      return;
    }
    if ((pressed && match.heldFor > 0.5)
      || (distGoal < 420 && match.heldFor > 1.2 && match.rng() < 0.02)) {
      const target = choosePassTarget(match, team, p, ball);
      if (target) { match.aiPass(p, target); return; }
    }
    const dir = gx > p.x ? 1 : -1;
    const ty = clamp(PITCH.cy + (p.homeY - PITCH.cy) * 0.35, PITCH.y0 + 30, PITCH.y1 - 30);
    steerPlayer(p, p.x + dir * 140, ty, playerSpeed(p), dt);
    return;
  }

  if (hasBall) {
    // Team-mates make runs: get open ahead of the ball.
    const spot = attackingSpot(p, ball, team.def.attackDir);
    steerPlayer(p, spot.x, spot.y, playerSpeed(p) * 0.85, dt);
    return;
  }

  // Defending: the two nearest outfielders press the carrier, the rest hold
  // their shape and cut the passing lanes.
  const pressers = team.players
    .filter((q) => q.role !== 'GK')
    .sort((a, b) =>
      Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))
    .slice(0, 2);
  if (pressers.includes(p)) {
    steerPlayer(p, ball.x, ball.y, playerSpeed(p) * (p.stamina > 25 ? 1.04 : 0.9), dt);
    // Harrying the carrier for a while wins the ball: pressing is a skill,
    // not a magnet — the steal lands in match.js.
    if (carrier && Math.hypot(p.x - carrier.x, p.y - carrier.y) < PLAYER.tackleRange) {
      p.pressTimer += dt;
    } else {
      p.pressTimer = 0;
    }
  } else {
    const spot = defensiveSpot(p, ball, team.def.attackDir);
    steerPlayer(p, spot.x, spot.y, playerSpeed(p) * 0.8, dt);
  }
}

export function nearestOpponent(match, team, p, maxDist) {
  const foes = team.key === 'home' ? match.away.players : match.home.players;
  let best = null, bestD = maxDist;
  for (const f of foes) {
    const d = Math.hypot(f.x - p.x, f.y - p.y);
    if (d < bestD) { bestD = d; best = f; }
  }
  return best;
}

export { BALL, GOAL };
