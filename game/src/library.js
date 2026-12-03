import {
  CHAIN_SCORE_PER_LEVEL, CHAIN_WINDOW_SECONDS, CRUMBLE_AFTER, FREEZE_SECONDS,
  FREEZES_PER_ROUND, MIN_WORD_LENGTH, RACK_SIZE, ROT_INTERVALS, ROUND_SECONDS,
  ROUNDS, SAVE_MULTIPLIER, SAVE_WINDOW_SECONDS, SHELF_NAMES, WORD_SCORE_MULTIPLIER,
} from './config.js';
import { createRandom, pickLetter } from './random.js';
import { findWordFromLetters, isWord, matchWordToLetters } from './words.js';

const EPSILON = 1e-8;
const OPENERS = ['SHELF', 'CRANE', 'PLATE', 'CLOAK', 'TRACE', 'CROWN', 'STONE', 'CHARM'];
const REFILL_WORDS = ['INK', 'PEN', 'ASH', 'ROT', 'OWL', 'TEA', 'MAP', 'RED'];
const INVALID_MESSAGE = "Not in the library's dictionary — try another word.";

export function createLibrary(seed = 1) {
  return {
    seed: seed >>> 0,
    rng: createRandom(seed),
    phase: 'title',
    round: 0,
    shelfName: null,
    remaining: 0,
    rotInterval: ROT_INTERVALS[0],
    freezeRemaining: 0,
    freezesLeft: 0,
    rack: [],
    selected: [],
    nextTileId: 1,
    score: 0,
    rescued: [],
    bestWord: null,
    longestWord: null,
    lastRound: null,
    chain: 0,
    lastRescueAt: null,
    notice: { id: 0, text: '', tone: '' },
  };
}

function announce(state, text, tone = '') {
  state.notice = { id: state.notice.id + 1, text, tone };
}

function freshTile(state, letter = pickLetter(state.rng)) {
  return {
    id: state.nextTileId++,
    letter,
    remaining: state.rotInterval,
    rots: 0,
    crumbled: false,
  };
}

function choose(items, rng) {
  return items[Math.floor(rng() * items.length)];
}

function startingRack(state) {
  const letters = Array.from(choose(OPENERS, state.rng));
  while (letters.length < RACK_SIZE) letters.push(pickLetter(state.rng));
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters.map(letter => freshTile(state, letter));
}

export function startRound(state) {
  if (state.phase !== 'title' && state.phase !== 'round-complete') return false;
  if (state.round >= ROUNDS) return false;

  state.round++;
  state.shelfName = SHELF_NAMES[state.round - 1];
  state.phase = 'play';
  state.remaining = ROUND_SECONDS;
  state.rotInterval = ROT_INTERVALS[state.round - 1];
  state.freezesLeft = FREEZES_PER_ROUND;
  state.freezeRemaining = 0;
  state.rack = startingRack(state);
  state.selected = [];
  state.chain = 0;
  state.lastRescueAt = null;
  announce(state, 'Choose three or more letters to rescue a word.');
  return true;
}

export function endRound(state) {
  if (state.phase !== 'play') return false;
  const words = state.rescued.filter(entry => entry.round === state.round);
  state.lastRound = {
    words: words.length,
    points: words.reduce((sum, entry) => sum + entry.points, 0),
  };
  state.remaining = 0;
  state.freezeRemaining = 0;
  state.selected = [];
  state.phase = state.round === ROUNDS ? 'end' : 'round-complete';
  return true;
}

export function togglePause(state) {
  if (state.phase === 'play') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'play';
}

export function quit(state) {
  if (state.phase !== 'paused') return false;
  state.phase = 'end';
  state.selected = [];
  state.freezeRemaining = 0;
  return true;
}

export function freeze(state) {
  if (state.phase !== 'play' || state.freezesLeft === 0) return false;
  state.freezesLeft--;
  state.freezeRemaining = FREEZE_SECONDS;
  announce(state, `Rot is frozen for ${FREEZE_SECONDS} seconds. The shelf clock keeps moving.`, 'frozen');
  return true;
}

export function step(state, dt) {
  if (state.phase !== 'play' || !Number.isFinite(dt) || dt <= 0) return;
  const elapsed = Math.min(dt, state.remaining);
  const frozen = Math.min(elapsed, state.freezeRemaining);
  const rotTime = elapsed - frozen;
  state.freezeRemaining = Math.max(0, state.freezeRemaining - frozen);
  if (state.freezeRemaining <= EPSILON) state.freezeRemaining = 0;
  state.remaining = Math.max(0, state.remaining - elapsed);

  let crumbled = false;
  let selectedRot = false;
  for (const tile of state.rack) {
    if (tile.crumbled || rotTime <= 0) continue;
    tile.remaining -= rotTime;
    while (tile.remaining <= EPSILON && !tile.crumbled) {
      tile.rots++;
      tile.letter = String.fromCharCode(65 + (tile.letter.charCodeAt(0) - 64) % 26);
      if (state.selected.includes(tile.id)) selectedRot = true;
      if (tile.rots >= CRUMBLE_AFTER) {
        tile.crumbled = true;
        tile.remaining = 0;
        state.selected = state.selected.filter(id => id !== tile.id);
        crumbled = true;
      } else {
        tile.remaining += state.rotInterval;
      }
    }
  }

  if (crumbled && state.rack.every(tile => tile.crumbled)) {
    announce(state, 'All nine tiles crumbled. The next shelf opens when the clock runs out.', 'danger');
  } else if (crumbled) {
    announce(state, 'A tile crumbled. Rescue a word to refill the empty slots.', 'danger');
  } else if (selectedRot) {
    announce(state, 'A letter in your word just changed. Check your spelling.', 'danger');
  }

  if (state.remaining <= EPSILON) endRound(state);
}

export function rackLetters(state) {
  return state.rack.map(tile => tile.crumbled ? '' : tile.letter);
}

export function rotPriority(tile) {
  if (tile.crumbled) return 0;
  return (tile.remaining <= SAVE_WINDOW_SECONDS + EPSILON ? 2 : 0) +
    (1 - tile.remaining / ROT_INTERVALS[0]);
}

export function selectTile(state, id) {
  if (state.phase !== 'play') return false;
  const tile = state.rack.find(candidate => candidate.id === id);
  if (!tile || tile.crumbled) return false;

  const selectedIndex = state.selected.indexOf(id);
  if (selectedIndex === -1) state.selected.push(id);
  else state.selected.splice(selectedIndex, 1);
  if (state.notice.tone === 'invalid') announce(state, 'Adjust your word, then try again.');
  return true;
}

export function selectLetter(state, letter) {
  if (state.phase !== 'play' || typeof letter !== 'string' || !/^[a-z]$/i.test(letter)) return false;
  const key = letter.toUpperCase();
  const match = state.rack
    .filter(tile => !tile.crumbled && tile.letter === key && !state.selected.includes(tile.id))
    .sort((a, b) => a.remaining - b.remaining)[0];
  if (match) return selectTile(state, match.id);

  const alreadyUsed = state.rack.some(tile => !tile.crumbled && tile.letter === key);
  announce(state, alreadyUsed ? 'Every copy of that letter is already in your word.' : 'That letter is not on the rack.');
  return false;
}

export function removeLast(state) {
  if (state.phase === 'play' && state.selected.length) {
    state.selected.pop();
    if (state.notice.tone === 'invalid') announce(state, 'Adjust your word, then try again.');
  }
}

export function selectedWord(state) {
  return state.selected.map(id => state.rack.find(tile => tile.id === id).letter).join('');
}

function reject(state, reason, message) {
  announce(state, message, 'invalid');
  return { accepted: false, reason, score: 0 };
}

function refill(state, rescuedTiles) {
  const vacancies = [];
  state.rack = state.rack.map((tile, index) => {
    if (!tile.crumbled && !rescuedTiles.includes(tile)) return tile;
    vacancies.push(index);
    return freshTile(state);
  });

  if (!findWordFromLetters(rackLetters(state))) {
    // The rescued word always frees at least three slots for a new foothold.
    const starter = choose(REFILL_WORDS, state.rng);
    for (let i = 0; i < starter.length; i++) state.rack[vacancies[i]].letter = starter[i];
  }
}

export function submitWord(state, word = selectedWord(state)) {
  if (state.phase !== 'play') return { accepted: false, reason: 'inactive', score: 0 };
  if (typeof word !== 'string') return reject(state, 'dictionary', INVALID_MESSAGE);
  const normalized = word.trim().toLowerCase();
  if (normalized.length < MIN_WORD_LENGTH) {
    return reject(state, 'too-short', 'A word needs at least three letters.');
  }
  if (!isWord(normalized)) return reject(state, 'dictionary', INVALID_MESSAGE);

  let usedTiles;
  if (normalized === selectedWord(state).toLowerCase()) {
    usedTiles = state.selected.map(id => state.rack.find(tile => tile.id === id));
  } else {
    const slots = matchWordToLetters(normalized, rackLetters(state), state.rack.map(rotPriority));
    if (!slots) return reject(state, 'missing-letters', 'That word needs letters that are missing from the rack.');
    usedTiles = slots.map(index => state.rack[index]);
  }

  const elapsed = ROUND_SECONDS - state.remaining;
  const inChain = state.lastRescueAt !== null && elapsed - state.lastRescueAt <= CHAIN_WINDOW_SECONDS + EPSILON;
  state.chain = inChain ? state.chain + 1 : 0;
  state.lastRescueAt = elapsed;

  const base = normalized.length ** 2 * WORD_SCORE_MULTIPLIER;
  const lastSecondSave = usedTiles.some(tile => tile.remaining <= SAVE_WINDOW_SECONDS + EPSILON);
  const saveBonus = lastSecondSave ? base * SAVE_MULTIPLIER : 0;
  const chainBonus = state.chain * CHAIN_SCORE_PER_LEVEL;
  const points = base + saveBonus + chainBonus;
  const entry = { word: normalized, round: state.round, points, base, saveBonus, chainBonus, chain: state.chain, lastSecondSave };
  state.rescued.push(entry);
  state.score += points;
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = entry;
  if (!state.longestWord || normalized.length > state.longestWord.word.length) state.longestWord = entry;
  state.selected = [];
  refill(state, usedTiles);

  const chainMessage = chainBonus ? ` · Chain ${state.chain} (+${chainBonus})` : '';
  const title = lastSecondSave ? 'LAST-SECOND SAVE' : 'Word rescued';
  announce(state, `${title} · ${normalized.toUpperCase()} +${points}${chainMessage}`, lastSecondSave ? 'save' : 'success');
  return { ...entry, accepted: true, score: points };
}
