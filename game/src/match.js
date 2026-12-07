// match.js — the match itself: the clock, the halves, goals and celebrations,
// the score, the scorers list, and the stats a full-time screen is made of.
// It also owns the moments the two teams share: passes, shots and steals.
import { BALL, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { mulberry32 } from './random.js';
import { createBall, passBall, resetBall, shootBall, stepBall, ballSpeed } from './physics.js';
import { createTeam, pickControlled, playerSpeed, spendStamina, steerPlayer, stepPlayer, trapBall } from './players.js';
import { stepAiPlayer } from './team-ai.js';

export function createMatch(seed = 20261208) {
  const match = {
    seed,
    rng: mulberry32(seed),
    state: 'title', // title | kickoff | play | goal | halftime | fulltime
    stateT: 0,
    time: 0,        // real seconds since this match object was created
    carrierSince: 0, // match.time when the current carrier took the ball
    lastCarrier: null,
    half: 1,
    clockSec: 0,    // real seconds of play in this half; 1s = 1 match-minute
    score: { home: 0, away: 0 },
    scorers: [],    // {name, team, minute}
    stats: {
      shots: { home: 0, away: 0 },
      passes: { home: 0, away: 0 },
      completedPasses: { home: 0, away: 0 },
      possessionSec: { home: 0, away: 0 },
    },
    ball: createBall(),
    home: createTeam(TEAMS.home, -1),
    away: createTeam(TEAMS.away, 1),
    controlled: null,
    shotCharge: 0,      // 0..1 while the player holds Space
    charging: false,
    passFlash: null,    // {x1,y1,x2,y2,t} — the travelling pass, drawn dotted
    passTarget: null,   // the team-mate a pass is travelling to
    onSound: null,      // set by main.js: (name, arg) => void
    goalFlash: null,    // {team, name, minute} — the banner over a goal
    lastEvent: null,    // short text for the crowd to react to ('goal'|'save'|'post')
    paused: false,
    muted: false,
    events: [],         // commentary lines, newest last
  };
  match.controlled = match.home.players.find((p) => p.num === 8);
  return match;
}

function minuteOf(match) {
  return Math.min(90, Math.floor(match.clockSec) + (match.half === 2 ? 45 : 0));
}

export function clockText(match) {
  const m = Math.floor(match.clockSec);
  const s = Math.floor((match.clockSec - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function startKickoff(match) {
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
      p.stamina = PLAYER.staminaMax; p.celebrate = 0; p.dive = 0; p.diveT = 0;
    }
  }
  resetBall(match.ball);
  match.ball.owner = match.home.players.find((p) => p.num === 10);
  match.ball.lastTouch = 'home';
  match.controlled = match.ball.owner;
  match.state = 'kickoff';
  match.stateT = 0;
  match.shotCharge = 0; match.charging = false; match.passFlash = null;
}

export function startMatch(match) {
  match.score = { home: 0, away: 0 };
  match.scorers = [];
  match.stats = {
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    completedPasses: { home: 0, away: 0 },
    possessionSec: { home: 0, away: 0 },
  };
  match.half = 1; match.clockSec = 0; match.events = [];
  match.goalFlash = null; match.lastEvent = null;
  startKickoff(match);
}

function addEvent(match, text) {
  match.events.push(text);
  if (match.events.length > 4) match.events.shift();
}

// --- shared moments -------------------------------------------------------

function teamOf(match, key) { return key === 'home' ? match.home : match.away; }

function goalXForKey(key) {
  return key === 'home' ? PITCH.x1 : PITCH.x0; // home attacks right
}

// A pass from `from` to `to`: the ball travels, the flash draws its line.
export function doPass(match, from, to) {
  const lead = 0.35; // lead the receiver a little: a pass that travels
  const tx = to.x + to.vx * lead, ty = to.y + to.vy * lead;
  passBall(match.ball, tx, ty, BALL.passSpeed);
  match.ball.lastTouch = from.team;
  match.stats.passes[from.team]++;
  // The flash lives as long as the pass takes to arrive, plus a beat, so a
  // completed pass is counted when the receiver actually takes it.
  const travel = Math.hypot(tx - from.x, ty - from.y) / BALL.passSpeed;
  match.passFlash = { x1: from.x, y1: from.y, x2: tx, y2: ty, t: travel + 0.35, to };
  match.passTarget = to;
  match.ball.noTrap = from;
  match.ball.noTrapT = 0.4;
  if (match.onSound) match.onSound('pass');
}

// The AI's pass and shot go through the same moments; see aiPass/aiShoot
// below and bindAi() at the bottom of this file.

export function aiPass(match, from, to) {
  doPass(match, from, to);
}

// A shot from `from` toward the goal it attacks. `power` 0..1; the aim pulls
// toward the far post when the shooter drifts up or down.
export function doShoot(match, from, power) {
  const gx = goalXForKey(from.team);
  const aimY = PITCH.cy + (from.y - PITCH.cy) * 0.35 + (match.rng() - 0.5) * 26;
  shootBall(match.ball, gx, aimY, power);
  match.ball.lastTouch = from.team;
  match.ball.noTrap = from;
  match.ball.noTrapT = 0.4;
  match.stats.shots[from.team]++;
  match.charging = false; match.shotCharge = 0;
  if (match.onSound) match.onSound('kick', power);
  // The keeper reads the shot and throws himself at it.
  const keeper = teamOf(match, from.team === 'home' ? 'away' : 'home')
    .players.find((p) => p.role === 'GK');
  const dy = aimY - keeper.y;
  keeper.dive = dy >= 0 ? 1 : -1;
  keeper.diveT = 0.55;
}

export function aiShoot(match, from) {
  doShoot(match, from, 0.55 + match.rng() * 0.4);
}

// --- goals, halves, full time ---------------------------------------------

function onGoal(match, scoringTeam, scorer) {
  const minute = minuteOf(match);
  match.score[scoringTeam]++;
  if (scorer) match.scorers.push({ name: scorer.name, team: scoringTeam, minute });
  match.goalFlash = { team: scoringTeam, name: scorer ? scorer.name : '', minute };
  match.lastEvent = 'goal';
  match.state = 'goal';
  match.stateT = 0;
  addEvent(match, `GOOOL! ${scorer ? scorer.name : ''} (${minute}')`);
  for (const p of teamOf(match, scoringTeam).players) p.celebrate = MATCH.goalCelebrationSec;
}

function endHalf(match) {
  if (match.half === 1) {
    match.half = 2; match.clockSec = 0;
    match.state = 'halftime'; match.stateT = 0;
    addEvent(match, 'Peluit babak pertama — istirahat sejenak.');
  } else {
    match.state = 'fulltime'; match.stateT = 0;
    addEvent(match, 'Peluit akhir! Pertandingan selesai.');
  }
}

// --- the frame -------------------------------------------------------------

export function stepMatch(match, input, dt) {
  if (match.paused) return;
  match.stateT += dt;
  match.time += dt;

  if (match.state === 'title') {
    idlePlayers(match, dt);
    return;
  }
  if (match.state === 'kickoff' && match.stateT >= MATCH.kickoffBannerSec) {
    match.state = 'play';
  }
  if (match.state === 'goal' && match.stateT >= MATCH.goalCelebrationSec) {
    startKickoff(match);
  }
  if (match.state === 'halftime' && match.stateT >= MATCH.halftimePauseSec) {
    startKickoff(match);
  }
  if (match.state === 'fulltime') {
    idlePlayers(match, dt);
    return;
  }
  if (match.state !== 'play' && match.state !== 'goal') {
    idlePlayers(match, dt);
    return;
  }

  // The clock only runs while the ball is in play.
  if (match.state === 'play') {
    match.clockSec += dt * MATCH.minutesPerSecond;
    if (match.clockSec >= MATCH.halfMinutes) { endHalf(match); return; }
  }

  const ball = match.ball;
  const me = match.controlled;
  const carrier = ball.owner;
  const myBall = carrier && carrier.team === 'home';

  // How long the carrier has held the ball: the AI will not pass the
  // instant it is touched — it shapes a move first.
  if (carrier !== match.lastCarrier) {
    match.lastCarrier = carrier;
    match.carrierSince = match.time;
  }
  match.heldFor = match.time - match.carrierSince;

  // Possession, by the second.
  if (carrier) match.stats.possessionSec[carrier.team] += dt;

  // --- the user's player --------------------------------------------------
  if (me && match.state === 'play') {
    const move = input.moveVector();
    const sprinting = input.down('sprint') && (move.x !== 0 || move.y !== 0);
    spendStamina(me, sprinting, dt);
    const speed = playerSpeed(me);
    if (move.x !== 0 || move.y !== 0) {
      steerPlayer(me, me.x + move.x * 100, me.y + move.y * 100, speed, dt);
    } else {
      me.vx *= 0.85; me.vy *= 0.85;
    }

    // Space charges a shot; release lets it fly. The power bar shows above
    // the player while charging, so the risk is visible before the kick.
    if (myBall && carrier === me) {
      if (input.down('shoot')) {
        match.charging = true;
        match.shotCharge = Math.min(1, match.shotCharge + dt / 0.9);
      } else if (match.charging) {
        doShoot(match, me, 0.25 + match.shotCharge * 0.75);
      }
    } else {
      match.charging = false; match.shotCharge = 0;
    }

    // X passes to the team-mate best placed in the direction the player is
    // moving (or facing); a mouse click passes toward the clicked spot's
    // nearest team-mate instead — shaping a move, not chasing the ball.
    if (input.wasPressed('pass')) {
      if (myBall && carrier === me) {
        const target = bestPassTarget(match, me);
        if (target) doPass(match, me, target);
      }
    }
    const click = input.takeClick();
    if (click && myBall && carrier === me) {
      const target = nearestTeammateTo(match, me, click.x, click.y);
      if (target) doPass(match, me, target);
    }
    const touchAction = input.takeTouchAction();
    if (touchAction === 'pass' && myBall && carrier === me) {
      const target = bestPassTarget(match, me);
      if (target) doPass(match, me, target);
    }
    if (touchAction === 'shoot' && myBall && carrier === me) {
      doShoot(match, me, 0.7);
    }

    // Z lunges at the ball when defending: a short burst, a small stamina
    // price, and a steal if the lunge lands on the carrier.
    if (input.wasPressed('tackle') && !myBall && carrier && me.tackleCooldown <= 0) {
      me.tackleCooldown = 0.9;
      spendStamina(me, false, 0);
      me.stamina = Math.max(0, me.stamina - 8);
      const dx = ball.x - me.x, dy = ball.y - me.y;
      const d = Math.hypot(dx, dy) || 1;
      me.vx = (dx / d) * 420; me.vy = (dy / d) * 420;
      if (d < PLAYER.tackleRange + 14) {
        ball.owner = me; ball.lastTouch = 'home';
        addEvent(match, `${me.name} merebut bola!`);
      }
    }
  }

  // --- the rest of the home team -------------------------------------------
  for (const p of match.home.players) {
    if (p === me) continue;
    stepAiPlayer(match, match.home, p, myBall, carrier, dt);
  }
  // --- the away team --------------------------------------------------------
  for (const p of match.away.players) {
    stepAiPlayer(match, match.away, p, !myBall && !!carrier, carrier, dt);
  }

  // Pressing wins the ball: a defender glued to the carrier for half a
  // second takes it. The carrier's team-mates can shield by being close.
  if (carrier) {
    const foes = carrier.team === 'home' ? match.away.players : match.home.players;
    for (const f of foes) {
      if (f.role === 'GK') continue;
      if (Math.hypot(f.x - carrier.x, f.y - carrier.y) < PLAYER.tackleRange) {
        f.pressTimer += dt;
        if (f.pressTimer > 0.9) {
          ball.owner = f; ball.lastTouch = f.team;
          f.pressTimer = 0;
          addEvent(match, `${f.name} merebut bola dari ${carrier.name}!`);
          break;
        }
      } else {
        f.pressTimer = 0;
      }
    }
  }

  // --- the ball -------------------------------------------------------------
  for (const p of [...match.home.players, ...match.away.players]) stepPlayer(p, dt);
  const goal = stepBall(ball, dt);
  if (goal) {
    const scoringTeam = goal === 'goal-home' ? 'home' : 'away';
    const scorer = ball.lastTouch === scoringTeam
      ? [...match.home.players, ...match.away.players]
        .filter((p) => p.team === scoringTeam)
        .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0]
      : null;
    onGoal(match, scoringTeam, scorer);
    return;
  }
  trapBall(match, ballSpeed(ball));

  // A pass that arrives counts as completed.
  if (match.passFlash) {
    match.passFlash.t -= dt;
    if (match.passFlash.t <= 0) {
      const arrived = ball.owner === match.passFlash.to;
      if (arrived) match.stats.completedPasses[match.passFlash.to.team]++;
      match.passFlash = null;
      match.passTarget = null;
    }
  }

  // The controlled player follows the ball; never switch mid-dribble.
  match.controlled = pickControlled(match);
}

function idlePlayers(match, dt) {
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      p.vx *= 0.9; p.vy *= 0.9;
      stepPlayer(p, dt);
    }
  }
  if (match.state === 'title' || match.state === 'fulltime') {
    stepBall(match.ball, dt);
  }
}

// The best pass target: team-mates ahead of the carrier in the direction the
// player is moving or facing, scored by progress and openness. A lane with a
// defender standing in it is not a pass, it is a turnover: targets behind a
// defender in the lane are penalised hard.
function bestPassTarget(match, carrier) {
  const mates = match.home.players.filter((p) => p !== carrier && p.role !== 'GK');
  const foes = match.away.players;
  const dirX = carrier.faceX, dirY = carrier.faceY;
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - carrier.x, dy = m.y - carrier.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 50 || dist > 640) continue;
    const ahead = (dx * dirX + dy * dirY) / dist; // 1 = straight ahead
    const progress = dx * 1.0; // up the pitch counts too
    let score = ahead * 220 + progress * 0.4 - dist * 0.2 + (m.role === 'FW' ? 25 : 0);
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

function nearestTeammateTo(match, carrier, x, y) {
  let best = null, bestD = Infinity;
  for (const m of match.home.players) {
    if (m === carrier || m.role === 'GK') continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < bestD) { bestD = d; best = m; }
  }
  return best;
}

// Exposed for team-ai.js: the AI's pass and shot go through the same moments.
export function bindAi(match) {
  match.aiPass = (from, to) => aiPass(match, from, to);
  match.aiShoot = (from) => aiShoot(match, from);
}

export { GOAL, PITCH, TEAMS };
