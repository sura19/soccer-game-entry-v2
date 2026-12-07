// players.js — the footballers: where they stand, how they run, how tired
// they get, and how they win the ball back. Each player is one object with a
// role (GK/DF/MF/FW), a home spot in the formation, and stamina.
import { FORMATION, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';

export function createTeam(teamDef, side) {
  // side: -1 defends the left goal, +1 the right one. Formation spots are
  // mirrored for the team defending right.
  const SPREAD = { GK: 0, DF: 0.17, MF: 0.21, FW: 0.15 };
  const players = teamDef.roster.map((r) => {
    const spot = FORMATION[r.role];
    const along = side === -1 ? spot.along : 1 - spot.along;
    // The two players of a line straddle the centre of the pitch.
    const sameLine = teamDef.roster.filter((o) => o.role === r.role);
    const idx = sameLine.indexOf(r);
    const across = sameLine.length > 1
      ? 0.5 + (idx === 0 ? -SPREAD[r.role] : SPREAD[r.role])
      : 0.5;
    return {
      team: teamDef.key, num: r.num, name: r.name, role: r.role,
      homeX: PITCH.x0 + along * PITCH.w,
      homeY: PITCH.y0 + across * PITCH.h,
      x: 0, y: 0, vx: 0, vy: 0,
      faceX: side, faceY: 0,
      stamina: PLAYER.staminaMax,
      sprinting: false,
      tackleCooldown: 0,
      pressTimer: 0,   // how long this player has been harrying the carrier
      celebrate: 0,    // seconds left of a goal celebration
      dive: 0,         // goalkeeper dive: -1 up the pitch, +1 down, 0 none
      diveT: 0,
    };
  });
  for (const p of players) { p.x = p.homeX; p.y = p.homeY; }
  return { def: teamDef, key: teamDef.key, side, players };
}

export function teamPlayers(match, key) {
  return key === 'home' ? match.home.players : match.away.players;
}

export function goalkeeperOf(team) {
  return team.players.find((p) => p.role === 'GK');
}

// Move a player toward (tx, ty) at up to `speed`, with acceleration so runs
// start and stop like a person, not a cursor.
export function steerPlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const want = Math.min(speed, d * 6);
  const ax = (dx / d) * want, ay = (dy / d) * want;
  p.vx += (ax - p.vx) * Math.min(1, PLAYER.accel * dt / want);
  p.vy += (ay - p.vy) * Math.min(1, PLAYER.accel * dt / want);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speed) { p.vx = (p.vx / sp) * speed; p.vy = (p.vy / sp) * speed; }
  if (sp > 20) { p.faceX = p.vx / sp; p.faceY = p.vy / sp; }
}

export function stepPlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(PITCH.x0 + 8, Math.min(PITCH.x1 - 8, p.x));
  p.y = Math.max(PITCH.y0 + 8, Math.min(PITCH.y1 - 8, p.y));
  if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  if (p.celebrate > 0) p.celebrate -= dt;
  if (p.diveT > 0) {
    p.diveT -= dt;
    p.y += p.dive * 420 * dt; // a diving keeper throws himself across
    if (p.diveT <= 0) p.dive = 0;
  }
}

// Sprinting costs stamina; walking gets it back. Below 20 the legs go.
export function spendStamina(p, sprinting, dt) {
  p.sprinting = sprinting && p.stamina > 1;
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
}

export function playerSpeed(p) {
  let s = p.sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (p.stamina < 20) s *= 0.75; // gassed players jog
  if (p.role === 'GK') s *= 0.92;
  return s;
}

// The controlled player: nearest to the ball on the user's team, switching
// automatically when the ball moves on — but never mid-dribble.
export function pickControlled(match) {
  const ball = match.ball;
  const mine = match.home.players;
  if (ball.owner && ball.owner.team === 'home') return ball.owner;
  let best = match.controlled, bestD = Infinity;
  for (const p of mine) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// A loose ball is trapped by the first player close enough to it whose team
// is not already beaten to it; a fast ball can only be trapped by a
// team-mate, so shots whistle past outfield players.
export function trapBall(match, ballSpeed) {
  const ball = match.ball;
  if (ball.owner) return;
  const all = [...match.home.players, ...match.away.players];
  let best = null, bestD = Infinity;
  for (const p of all) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    const reach = p.role === 'GK' ? PLAYER.trapRadius + 8 : PLAYER.trapRadius;
    if (d < reach && d < bestD) {
      // The passer cannot re-trap his own pass the instant it leaves his
      // foot: without this, sideways passes are eaten on the spot.
      if (ball.noTrapT > 0 && p === ball.noTrap) continue;
      if (ballSpeed > 260 && ball.lastTouch !== p.team && p.role !== 'GK') continue;
      best = p; bestD = d;
    }
  }
  if (best) {
    ball.owner = best;
    ball.lastTouch = best.team;
    best.pressTimer = 0;
  }
}

export { MATCH, TEAMS, GOAL };
