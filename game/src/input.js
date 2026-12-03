import {
  freeze, quit, removeLast, selectLetter, selectTile, startRound, submitWord, togglePause,
} from './library.js';

export function bindInput(root, { getState, restart, paint }) {
  function action(name, button) {
    const state = getState();
    switch (name) {
      case 'start':
      case 'continue':
        startRound(state);
        break;
      case 'again':
        restart();
        break;
      case 'tile':
        selectTile(state, Number(button.dataset.id));
        break;
      case 'undo':
        removeLast(state);
        break;
      case 'submit':
        submitWord(state);
        break;
      case 'freeze':
        freeze(state);
        break;
      case 'pause':
        togglePause(state);
        break;
      case 'quit':
        quit(state);
        break;
    }
    paint();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (button) action(button.dataset.action, button);
  });

  root.addEventListener('cancel', event => {
    event.preventDefault();
    action('pause');
  }, true);

  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.defaultPrevented) return;
    const state = getState();
    const key = event.key;

    if (key === 'Escape' && (state.phase === 'play' || state.phase === 'paused')) {
      event.preventDefault();
      if (!event.repeat) action('pause');
      return;
    }

    if (key === 'Enter') {
      const nativeButton = event.target instanceof HTMLButtonElement &&
        event.target.dataset.action !== 'tile' && event.target.matches(':focus-visible');
      if (nativeButton) return;
      if (state.phase === 'paused') return;
      const enterActions = { title: 'start', play: 'submit', 'round-complete': 'continue', end: 'again' };
      event.preventDefault();
      if (!event.repeat) action(enterActions[state.phase]);
      return;
    }

    if (state.phase !== 'play') return;
    if (key === 'Backspace') {
      event.preventDefault();
      action('undo');
    } else if (/^[a-z]$/i.test(key)) {
      event.preventDefault();
      if (event.repeat) return;
      if (key.toLowerCase() === 'f' && !event.shiftKey) {
        action('freeze');
      } else {
        root.querySelector('#compose').focus({ preventScroll: true });
        selectLetter(state, key);
        paint();
      }
    }
  });
}
