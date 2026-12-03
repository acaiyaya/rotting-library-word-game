import { bindInput } from './input.js';
import { createLibrary, startRound, step, togglePause } from './library.js';
import { refreshLedgerHint, render } from './render.js';
import { stageShot } from './shots.js';

const FRAME_STEP = 1 / 60;
const BEST_KEY = 'rotting-library-best';
const params = new URLSearchParams(location.search);
const requestedShot = params.get('shot');
const shot = ['start', 'play', 'shelf', 'end'].includes(requestedShot) ? requestedShot : null;
const seedString = params.get('seed');
const seed = seedString !== null && Number.isFinite(Number(seedString)) ? Number(seedString) : shot ? 1 : Date.now();
const root = document.querySelector('#library');
let library = createLibrary(seed);
let best = shot ? 0 : loadBest();

function loadBest() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function paint() {
  if (library.phase === 'end' && library.score > best) {
    best = library.score;
    if (!shot) {
      try {
        localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // The current session still retains the record if storage is unavailable.
      }
    }
  }
  render(root, library, best);
}

function restart() {
  library = createLibrary(seedString !== null || shot ? seed : Date.now());
  startRound(library);
}

if (shot) {
  root.dataset.shot = shot;
  stageShot(shot, library);
  paint();
  requestAnimationFrame(() => {
    paint();
    window.__shotReady = true;
  });
} else {
  bindInput(root, { getState: () => library, restart, paint });
  window.addEventListener('resize', () => refreshLedgerHint(root));

  let previous = null;
  let accumulator = 0;
  function frame(now) {
    if (library.phase === 'play' && previous !== null) {
      accumulator += Math.min((now - previous) / 1000, 0.25);
      while (accumulator >= FRAME_STEP) {
        step(library, FRAME_STEP);
        accumulator -= FRAME_STEP;
      }
      paint();
    } else {
      accumulator = 0;
    }
    previous = now;
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && library.phase === 'play') {
      togglePause(library);
      paint();
    }
  });
  paint();
  requestAnimationFrame(frame);
}
