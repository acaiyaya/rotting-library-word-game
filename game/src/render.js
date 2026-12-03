import {
  CHAIN_WINDOW_SECONDS, RACK_SIZE, ROT_INTERVALS, ROUND_SECONDS, ROUNDS, SAVE_WINDOW_SECONDS, SHELF_NAMES,
} from './config.js';
import { selectedWord } from './library.js';

const points = new Intl.NumberFormat('en-US');
const book = '<span class="book-icon" aria-hidden="true"></span>';
const seal = '<span class="seal-icon" aria-hidden="true"><i></i><b></b></span>';
const pips = '<span class="pips" aria-hidden="true"><i></i><i></i><i></i></span>';

function header(action = '') {
  return `<header class="masthead">
    <div class="wordmark">${book}<span>The Rotting Library</span></div>
    ${action}
  </header>`;
}

function specimen(letter, seconds, tone, fill, rots) {
  return `<div class="tile specimen" data-tone="${tone}" data-rots="${rots}" style="--rot-fill:${fill}%">
    <div class="tile-ring"><span>${letter}</span></div>
    <span class="tile-time">${seconds}s</span>
    ${pips}
  </div>`;
}

const rotation = `Every ring counts down. At zero the letter advances (Z wraps to A). The third rot crumbles the tile.`;
const shelfTimes = ROT_INTERVALS.join(' / ');

function controls() {
  return `<div class="controls">
    <span>Click or type letters</span>
    <span><kbd>Enter</kbd> Rescue</span>
    <span><kbd>Backspace</kbd> Undo</span>
    <span><kbd>Space</kbd> Freeze</span>
    <span><kbd>Esc</kbd> Pause</span>
  </div>`;
}

function titleView() {
  return `${header()}
    <main class="title-view">
      <section class="intro" aria-labelledby="title">
        <div class="intro-copy">
          <p class="eyebrow"><span class="diamond"></span>A word game against the rot</p>
          <h1 id="title">The Rotting<br><em>Library</em></h1>
          <p class="intro-description">You are the last librarian. Rescue words from the pages before their letters rot away.</p>
          <button class="button primary start-button" data-action="start">Start</button>
        </div>
        <div class="specimen-panel" role="img" aria-label="Example. A rots into B, then C, then crumbles on the third rot.">
          <div class="specimen-frame" aria-hidden="true">
            <div class="specimen-mark">${seal}</div>
            <div class="specimen-heading">How a letter rots</div>
            <div class="specimen-row">
              ${specimen('A', '5.0', 'safe', 84, 0)}
              <span class="specimen-arrow"></span>
              ${specimen('B', '3.2', 'warm', 54, 1)}
              <span class="specimen-arrow"></span>
              ${specimen('C', '0.8', 'urgent', 14, 2)}
            </div>
            <p>At zero, the letter advances (Z wraps to A). On the third rot, it crumbles.</p>
          </div>
        </div>
      </section>
      <section class="handbook paper" aria-labelledby="how-to">
        <h2 id="how-to">How to play</h2>
        <div class="rule-grid">
          <div><h3>Rescue a word</h3><p>Make words of <strong>3+ letters</strong> from nine tiles, using each tile once. A rescue refills the letters you used and any crumbled slots.</p></div>
          <div><h3>Beat the rot</h3><p><strong>5 shelves · 60s each.</strong> Rot speeds up each shelf (${shelfTimes}s). Freeze the rot for 6s once per shelf.</p></div>
          <div><h3>Save it at the last second</h3><p>Score <strong>10 × length²</strong>. A tile with 2s or less gives <strong>+50%</strong>. Rescues within 8s chain for +10 per level.</p></div>
        </div>
        ${controls()}
      </section>
    </main>`;
}

function rackButton(index) {
  return `<button class="tile" type="button" data-action="tile" data-slot="${index}" aria-pressed="false">
    <span class="tile-ring"><span class="tile-letter"></span></span>
    <span class="tile-time"></span>
    ${pips}
    <span class="tile-order" aria-hidden="true"></span>
    <span class="debris" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
  </button>`;
}

function ledger() {
  return `<aside class="ledger paper" aria-labelledby="ledger-title">
    <div class="ledger-heading">
      ${seal}<div><h2 id="ledger-title">Rescued words</h2><p id="ledger-count">0 rescued</p></div>
    </div>
    <div class="ledger-labels"><span>Word</span><span>Points</span></div>
    <p class="ledger-empty" id="ledger-empty">Your rescued words will appear here.</p>
    <ol id="ledger-list" class="ledger-list" aria-label="Rescued words, newest first"></ol>
  </aside>`;
}

function shelfLabel(state) {
  return `Shelf ${state.round} / ${ROUNDS} — <span class="shelf-name">${state.shelfName}</span>`;
}

function shelfProgress(round) {
  return `<ol class="shelf-progress" role="list" aria-label="Shelf progress">
    ${SHELF_NAMES.map((name, index) => {
      const complete = index + 1 < round;
      const current = index + 1 === round;
      return `<li class="shelf-step${complete ? ' is-complete' : ''}"${current ? ' aria-current="step"' : ''}>
        <span class="shelf-marker" aria-hidden="true"></span>
        <span>${name}${complete ? '<span class="visually-hidden">, complete</span>' : ''}</span>
      </li>`;
    }).join('')}
  </ol>`;
}

function playView(state) {
  return `${header('<button class="button quiet pause-button" data-action="pause"><i aria-hidden="true"></i> Pause <kbd>Esc</kbd></button>')}
    <main class="play-view" aria-label="The Rotting Library game">
      <section class="game-board" aria-label="Current shelf">
        <div class="hud">
          <div class="shelf-stat">
            <span class="stat-label" id="shelf-number">${shelfLabel(state)}</span>
            <strong class="clock" id="round-clock"></strong>
            <div class="time-track" id="round-progress" role="progressbar" aria-label="Shelf time remaining" aria-valuemin="0" aria-valuemax="60">
              <div id="time-fill"></div>
            </div>
          </div>
          <div class="score-stat"><span class="stat-label">Score</span><strong id="score"></strong></div>
          <button class="button freeze-button" data-action="freeze" aria-keyshortcuts="Space">
            <span class="freeze-icon" aria-hidden="true"></span>
            <span><strong id="freeze-title">Freeze</strong><small id="freezes-left"></small></span>
            <kbd>Space</kbd>
          </button>
        </div>
        <section class="rack-area" aria-labelledby="rack-title">
          <div class="rack-heading">
            <h1 id="rack-title" tabindex="-1">Letter rack</h1>
            <span id="rot-rate"></span>
          </div>
          <p class="rot-rule">${rotation}</p>
          <div class="rack" id="rack" aria-label="Nine letter slots">
            ${Array.from({ length: RACK_SIZE }, (_, index) => rackButton(index)).join('')}
          </div>
        </section>
        <div class="compose" id="compose" tabindex="-1">
          <div class="compose-word">
            <span class="stat-label">Current word</span>
            <div class="word-display" id="current-word" aria-live="polite"></div>
          </div>
          <div class="compose-actions">
            <button class="button quiet undo-button" data-action="undo">Undo</button>
            <button class="button primary rescue-button" data-action="submit">Rescue word <kbd>Enter</kbd></button>
          </div>
        </div>
        <div class="message" id="message" role="status"></div>
        <div class="board-foot">
          <span><i class="save-icon"></i> Last-second save <strong>+50%</strong> at 2s or less</span>
          <span id="chain-status">Chain · Rescue again within 8s</span>
        </div>
      </section>
      ${ledger()}
      <footer class="play-controls">${controls()}</footer>
      ${shelfProgress(state.round)}
    </main>
    <dialog class="pause-dialog paper" aria-labelledby="pause-title">
      ${seal}
      <h2 id="pause-title">Shelf paused</h2>
      <p>Your clock and letter rings will resume when you return.</p>
      <button class="button primary" data-action="pause" autofocus>Resume</button>
      <button class="button leave-button" data-action="quit">End game</button>
    </dialog>`;
}

function roundView(state) {
  return `${header()}
    <main class="interlude">
      <section class="round-card paper" aria-labelledby="round-title">
        ${seal}
        <p class="eyebrow">Shelf complete</p>
        <h1 id="round-title">Shelf ${state.round} — ${state.shelfName}</h1>
        <div class="round-totals">
          <div><strong>${points.format(state.lastRound.words)}</strong><span>Words rescued</span></div>
          <div><strong>+${points.format(state.lastRound.points)}</strong><span>Shelf points</span></div>
          <div><strong>${points.format(state.score)}</strong><span>Total score</span></div>
        </div>
        <p><strong>Next: ${SHELF_NAMES[state.round]}</strong><br>
          Letters rot every ${ROT_INTERVALS[state.round]} seconds. Your Freeze is replenished.</p>
        <button class="button primary" data-action="continue">Continue <kbd>Enter</kbd></button>
      </section>
    </main>`;
}

function endView(state, best) {
  const longest = state.longestWord
    ? `<strong>${state.longestWord.word}</strong><small>${state.longestWord.word.length} letters</small>`
    : '<strong>None yet</strong>';
  const bestWord = state.bestWord
    ? `<strong>${state.bestWord.word}</strong><small>+${points.format(state.bestWord.points)} points</small>`
    : '<strong>None yet</strong>';

  return `${header()}
    <main class="end-view">
      <section class="closing paper" aria-labelledby="end-title">
        ${seal}
        <p class="eyebrow">${shelfLabel(state)}</p>
        <h1 id="end-title">The library closes</h1>
        <div class="closing-score">
          <span class="stat-label">Total score</span>
          <strong>${points.format(state.score)}</strong>
        </div>
        <div class="closing-stats">
          <div><span class="stat-label">Words rescued</span><strong>${state.rescued.length}</strong></div>
          <div><span class="stat-label">Longest word</span>${longest}</div>
          <div><span class="stat-label">Best word</span>${bestWord}</div>
          <div><span class="stat-label">Best score</span><strong>${points.format(best)}</strong></div>
        </div>
        <button class="button primary" data-action="again">Play Again</button>
      </section>
      ${ledger()}
    </main>`;
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function setAttribute(element, name, value) {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

function restartAnimation(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

function renderTile(button, tile, order, interval, frozen) {
  const previousId = button.dataset.id;
  const previousRots = button.dataset.rots;
  const time = Math.ceil(Math.max(0, tile.remaining - 1e-8) * 10) / 10;
  const fraction = Math.min(1, tile.remaining / interval);
  button.dataset.id = tile.id;
  button.dataset.rots = tile.rots;
  button.dataset.tone = tile.remaining <= SAVE_WINDOW_SECONDS + 1e-8 ? 'urgent' : fraction <= 0.66 ? 'warm' : 'safe';
  button.style.setProperty('--rot-fill', `${fraction * 100}%`);
  button.classList.toggle('is-crumbled', tile.crumbled);
  button.classList.toggle('is-frozen', frozen);
  button.disabled = tile.crumbled;
  setAttribute(button, 'aria-pressed', String(order > 0));
  setAttribute(button, 'aria-label', tile.crumbled ? 'Crumbled tile' :
    `${tile.letter}, ${Math.ceil(time)} seconds to rot, ${tile.rots} of 3 rots`);
  setText(button.querySelector('.tile-letter'), tile.crumbled ? '' : tile.letter);
  setText(button.querySelector('.tile-time'), tile.crumbled ? 'Lost' : `${time.toFixed(1)}s`);
  setText(button.querySelector('.tile-order'), order ? String(order) : '');

  if (previousId && previousId !== String(tile.id)) restartAnimation(button, 'tile-arrives');
  else if (previousRots && previousRots !== String(tile.rots)) {
    restartAnimation(button, tile.crumbled ? 'tile-crumbles' : 'tile-rots');
  }
}

export function refreshLedgerHint(root) {
  // Keep the staged play and end frames identical to their existing captures.
  if (root.dataset.shot) return;
  const list = root.querySelector('#ledger-list');
  if (!list) return;

  const scrollTop = list.scrollTop;
  let hint = root.querySelector('#ledger-hint');
  if (hint) hint.hidden = true;
  if (list.scrollHeight <= list.clientHeight) {
    list.removeAttribute('aria-describedby');
    return;
  }

  if (!hint) {
    list.insertAdjacentHTML('afterend', '<p class="ledger-hint" id="ledger-hint">Scroll for more</p>');
    hint = root.querySelector('#ledger-hint');
  }
  hint.hidden = false;
  list.scrollTop = scrollTop;

  // Measure complete rows from the newest entry, even when the list is scrolled.
  const visibleBottom = list.getBoundingClientRect().top - list.scrollTop + list.clientHeight;
  let visible = 0;
  for (const row of list.children) {
    if (row.getBoundingClientRect().bottom > visibleBottom + 0.5) break;
    visible++;
  }
  setText(hint, `Showing ${visible} of ${list.childElementCount} · Scroll for more`);
  setAttribute(list, 'aria-describedby', 'ledger-hint');
}

function renderLedger(root, state) {
  const count = state.rescued.length;
  const list = root.querySelector('#ledger-list');
  if (list.childElementCount === count) return;
  setText(root.querySelector('#ledger-count'), `${count} rescued`);
  root.querySelector('#ledger-empty').hidden = count > 0;
  list.tabIndex = 0;
  const isAtTop = list.scrollTop < 3;
  const scroll = list.scrollTop;
  const extraHeight = list.scrollHeight;

  for (const entry of state.rescued.slice(list.childElementCount)) {
    const badges = entry.lastSecondSave || entry.chain
      ? `<small>${entry.lastSecondSave ? 'Last-second save' : ''}${entry.chain && entry.lastSecondSave ? ' · ' : ''}${entry.chain ? `Chain ${entry.chain}` : ''}</small>`
      : '';
    list.insertAdjacentHTML('afterbegin', `<li${entry.lastSecondSave ? ' class="saved-word"' : ''}>
      <div><strong>${entry.word}</strong>${badges}</div><span>+${points.format(entry.points)}</span>
    </li>`);
  }
  refreshLedgerHint(root);
  if (!isAtTop) list.scrollTop = scroll + list.scrollHeight - extraHeight;
}

function renderPlay(root, state) {
  const seconds = Math.ceil(Math.max(0, state.remaining - 1e-8));
  const frozen = state.freezeRemaining > 0;
  const freezeTime = Math.ceil(Math.max(0, state.freezeRemaining - 1e-8));
  const clockText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  setText(root.querySelector('#round-clock'), clockText);
  const progress = root.querySelector('#round-progress');
  setAttribute(progress, 'aria-valuenow', String(seconds));
  progress.classList.toggle('low-time', seconds <= 10);
  root.querySelector('#time-fill').style.width = `${state.remaining / ROUND_SECONDS * 100}%`;
  setText(root.querySelector('#score'), points.format(state.score));
  setText(root.querySelector('#rot-rate'), `Rot every ${state.rotInterval}s`);
  setText(root.querySelector('#freeze-title'), frozen ? `Frozen · ${freezeTime}s` : 'Freeze');
  setText(root.querySelector('#freezes-left'), `${state.freezesLeft} / 1 left`);
  const freezeButton = root.querySelector('[data-action="freeze"]');
  freezeButton.classList.toggle('freeze-active', frozen);
  freezeButton.disabled = state.freezesLeft === 0;

  root.querySelectorAll('.rack .tile').forEach((button, index) => {
    const tile = state.rack[index];
    renderTile(button, tile, state.selected.indexOf(tile.id) + 1, state.rotInterval, frozen);
  });

  const word = selectedWord(state);
  const display = root.querySelector('#current-word');
  setText(display, word || 'Select letters');
  display.classList.toggle('placeholder', !word);
  root.querySelector('[data-action="undo"]').disabled = !word;
  root.querySelector('[data-action="submit"]').disabled = !word;

  const message = root.querySelector('#message');
  if (message.dataset.id !== String(state.notice.id)) {
    message.dataset.id = state.notice.id;
    message.dataset.tone = state.notice.tone;
    setText(message, state.notice.text);
    if (state.notice.tone === 'invalid') restartAnimation(display, 'shake');
  }
  const chainTime = state.lastRescueAt === null ? 0 :
    Math.max(0, CHAIN_WINDOW_SECONDS - (ROUND_SECONDS - state.remaining - state.lastRescueAt));
  setText(root.querySelector('#chain-status'), chainTime > 0
    ? `Chain ${state.chain} · ${Math.ceil(chainTime)}s to extend`
    : 'Chain · Rescue again within 8s');
  renderLedger(root, state);

  const dialog = root.querySelector('.pause-dialog');
  if (state.phase === 'paused' && !dialog.open) dialog.showModal();
  if (state.phase === 'play' && dialog.open) dialog.close();
}

export function render(root, state, best = 0) {
  const scene = state.phase === 'paused' ? 'play' : state.phase;
  if (root.dataset.scene !== scene) {
    const wasPlaying = root.dataset.scene === 'play';
    root.dataset.scene = scene;
    if (scene === 'title') root.innerHTML = titleView();
    if (scene === 'play') root.innerHTML = playView(state);
    if (scene === 'round-complete') root.innerHTML = roundView(state);
    if (scene === 'end') root.innerHTML = endView(state, best);

    const focus = scene === 'play' ? root.querySelector('#rack-title') : root.querySelector('.primary');
    if (scene === 'play' || wasPlaying) focus?.focus({ preventScroll: true });
  }
  if (scene === 'play') renderPlay(root, state);
  if (scene === 'end') renderLedger(root, state);
}
