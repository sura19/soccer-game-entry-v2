// shots.js — scripted moments for screenshots: the same game, posed at its
// best. Each shot sets up a real match state (players, ball, clock, score)
// so the picture is a render of the game itself, not a drawing of one.
// The game plays normally without a ?shot= parameter.
import { BALL, GOAL, PITCH } from './config.js';
import { burstConfetti } from './crowd.js';
import { startKickoff, startMatch } from './match.js';
import { mulberry32 } from './random.js';

function place(match, teamKey, num, x, y) {
  const team = teamKey === 'home' ? match.home : match.away;
  const p = team.players.find((q) => q.num === num);
  if (!p) return null;
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  return p;
}

function scatterOthers(match, rng) {
  // Everyone not placed by hand stands somewhere sensible, inside the pitch,
  // spread around their own half rather than piled on each other.
  for (const team of [match.home, match.away]) {
    for (const p of team.players) {
      const placed = p.x !== p.homeX || p.y !== p.homeY;
      if (placed) continue;
      const left = team.key === 'home';
      const base = left ? PITCH.x0 + 130 : PITCH.x1 - 130;
      p.x = Math.max(PITCH.x0 + 24, Math.min(PITCH.x1 - 24, base + (rng() - 0.5) * 460));
      p.y = PITCH.y0 + 60 + rng() * (PITCH.h - 120);
      p.vx = 0; p.vy = 0;
    }
  }
}

export function applyShot(match, crowd, name, seed) {
  const rng = mulberry32(seed);
  const cx = PITCH.cx, cy = PITCH.cy;

  if (name === 'kickoff') {
    // The cover: both teams in formation, ball on the spot, 0-0, 00:00.
    startMatch(match);
    match.state = 'kickoff';
    match.stateT = 0.4;
    match.ball.owner = match.home.players.find((p) => p.num === 10);
    return;
  }

  if (name === 'pass') {
    // A move taking shape: the ball travelling on a dotted line to a
    // team-mate ahead, the receiver ringed, clock running, 0-0.
    startMatch(match);
    match.state = 'play';
    match.clockSec = 28 + 19 / 60;
    const carrier = place(match, 'home', 8, cx - 180, cy + 40);
    const receiver = place(match, 'home', 10, cx + 130, cy - 90);
    place(match, 'home', 9, cx + 260, cy + 60);
    place(match, 'home', 6, cx - 320, cy - 110);
    place(match, 'away', 7, cx + 10, cy - 160);
    place(match, 'away', 10, cx + 60, cy + 120);
    place(match, 'away', 3, cx + 320, cy - 60);
    scatterOthers(match, rng);
    match.ball.owner = carrier;
    match.ball.lastTouch = 'home';
    match.controlled = carrier;
    match.passFlash = {
      x1: carrier.x, y1: carrier.y,
      x2: receiver.x, y2: receiver.y,
      t: 0.9, to: receiver,
    };
    match.ball.x = carrier.x + 60; match.ball.y = carrier.y - 30;
    match.ball.vx = 300; match.ball.vy = -140;
    match.ball.owner = null;
    match.events = ['Joko mengumpan ke Darto — serangan dibangun dari tengah.'];
    return;
  }

  if (name === 'goal') {
    // The goal: the net ripples, the scorer celebrates, the crowd jumps and
    // confetti falls, 1-0 on the board at 47:06.
    startMatch(match);
    match.state = 'goal';
    match.stateT = 0.6;
    match.score.home = 1;
    match.clockSec = 47 + 6 / 60;
    match.half = 2;
    const scorer = place(match, 'home', 9, PITCH.x1 - 190, cy - 40);
    scorer.celebrate = 2.0;
    scorer.faceX = -1; scorer.faceY = 0;
    place(match, 'home', 10, PITCH.x1 - 320, cy + 90);
    place(match, 'home', 8, cx + 40, cy - 120);
    place(match, 'away', 1, PITCH.x1 - 30, cy + 60); // keeper, beaten
    const keeper = match.away.players.find((p) => p.role === 'GK');
    keeper.dive = 1; keeper.diveT = 0.4;
    place(match, 'away', 3, PITCH.x1 - 260, cy + 130);
    place(match, 'away', 7, cx - 60, cy + 80);
    scatterOthers(match, rng);
    match.ball.x = PITCH.x1 - 12; match.ball.y = cy + 18; match.ball.z = 4;
    match.ball.owner = null;
    match.ball.trail = [
      { x: PITCH.x1 - 200, y: cy + 60, z: 26 },
      { x: PITCH.x1 - 150, y: cy + 45, z: 22 },
      { x: PITCH.x1 - 100, y: cy + 32, z: 14 },
      { x: PITCH.x1 - 55, y: cy + 24, z: 8 },
    ];
    match.goalFlash = { team: 'home', name: 'Sari', minute: 47 };
    match.scorers = [{ name: 'Sari', team: 'home', minute: 47 }];
    match.stats.shots.home = 5; match.stats.shots.away = 3;
    match.stats.passes.home = 42; match.stats.completedPasses.home = 36;
    match.stats.passes.away = 31; match.stats.completedPasses.away = 24;
    crowd.excitement = 1;
    burstConfetti(crowd, PITCH.x1 - 100, cy - 60, 110, rng);
    burstConfetti(crowd, cx, cy - 80, 60, rng);
    match.events = ['GOOOL! Sari (47\') — Warung Kopi FC memimpin!'];
    return;
  }

  if (name === 'fulltime') {
    // The end: the final whistle, the score, the scorers and the stats.
    startMatch(match);
    match.state = 'fulltime';
    match.stateT = 0.5;
    match.score.home = 2; match.score.away = 1;
    match.clockSec = 45;
    match.half = 2;
    match.scorers = [
      { name: 'Joko', team: 'home', minute: 23 },
      { name: 'Sari', team: 'home', minute: 61 },
      { name: 'Tono', team: 'away', minute: 74 },
    ];
    match.stats.shots.home = 11; match.stats.shots.away = 8;
    match.stats.passes.home = 96; match.stats.completedPasses.home = 81;
    match.stats.passes.away = 88; match.stats.completedPasses.away = 70;
    match.stats.possessionSec.home = 52; match.stats.possessionSec.away = 38;
    const scorer = place(match, 'home', 9, cx + 60, cy + 30);
    scorer.celebrate = 2.0;
    place(match, 'home', 8, cx - 120, cy - 60);
    place(match, 'away', 10, cx + 180, cy - 90);
    scatterOthers(match, rng);
    match.ball.x = cx; match.ball.y = cy; match.ball.z = 0;
    match.ball.owner = null;
    match.events = ['Peluit akhir! Warung Kopi FC menang 2-1.'];
    return;
  }
}

export { BALL, GOAL };
