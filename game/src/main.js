// main.js — the game loop: read input, step the match, draw the frame.
// It also wires the sounds to the moments (kick-off whistle, goal cheer) and
// the ?shot= parameter to the scripted moments in shots.js.
import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { burstConfetti, createCrowd, stepCrowd } from './crowd.js';
import { createInput } from './input.js';
import { bindAi, createMatch, startKickoff, startMatch, stepMatch } from './match.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = createInput(canvas);
const audio = createAudio();
const crowd = createCrowd(7);
const match = createMatch(20261208);
bindAi(match);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 1) || 1;
match.onSound = (name, arg) => {
  if (name === 'pass') audio.pass();
  else if (name === 'kick') audio.kick(arg);
};
if (shotName) {
  applyShot(match, crowd, shotName, shotSeed);
  // A posed shot is a still: the match clock and the crowd hold their pose.
  match.paused = false;
} else {
  startKickoff(match);
  match.state = 'title';
}

let last = performance.now();
let time = 0;
let prevState = match.state;
let prevHalf = match.half;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  // Fit the 1280x720 game into the window, letterboxed, without stretching.
  const scale = Math.min(canvas.clientWidth / VIEW.w, canvas.clientHeight / VIEW.h);
  if (canvas.width !== Math.round(VIEW.w * scale) || canvas.height !== Math.round(VIEW.h * scale)) {
    canvas.width = Math.max(2, Math.round(VIEW.w * scale));
    canvas.height = Math.max(2, Math.round(VIEW.h * scale));
  }
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);

  if (input.wasPressed('confirm') && match.state === 'title') {
    audio.unlock();
    audio.whistle(false);
    startMatch(match);
    announce('Kick-off! Warung Kopi FC melawan Kampung United.');
  }
  if (input.wasPressed('restart')) {
    audio.unlock();
    startMatch(match);
    announce('Pertandingan dimulai lagi dari awal.');
  }
  if (input.wasPressed('pause') && match.state !== 'title' && match.state !== 'fulltime') {
    match.paused = !match.paused;
    announce(match.paused ? 'Jeda.' : 'Lanjut.');
  }
  if (input.wasPressed('mute')) {
    match.muted = !match.muted;
    audio.setMuted(match.muted);
  }

  const wasPaused = match.paused;
  if (!match.paused) stepMatch(match, input, dt);
  if (!wasPaused) stepCrowd(crowd, match, dt);
  input.endFrame();

  // Sounds follow the moments, once each.
  if (match.state !== prevState) {
    if (match.state === 'goal') {
      audio.cheer();
      audio.whistle(true);
      burstConfetti(crowd, match.ball.x, match.ball.y - 60, 90);
      announce(`Gol! Skor ${match.score.home} - ${match.score.away}.`);
    } else if (match.state === 'halftime') {
      audio.whistle(true);
      announce('Istirahat babak pertama.');
    } else if (match.state === 'fulltime') {
      audio.whistle(true);
      announce(`Peluit akhir. Skor akhir ${match.score.home} - ${match.score.away}.`);
    } else if (match.state === 'kickoff' && prevState !== 'title') {
      audio.whistle(false);
    }
    prevState = match.state;
  }
  if (match.half !== prevHalf) prevHalf = match.half;

  render(ctx, match, crowd, time, input.isTouch);
  requestAnimationFrame(frame);
}

// Expose the match for debugging and for the screenshot driver.
window.__match = match;
window.__crowd = crowd;
requestAnimationFrame(frame);
