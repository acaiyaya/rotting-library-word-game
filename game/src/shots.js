import { ROUND_SECONDS } from './config.js';
import { freeze, rackLetters, rotPriority, selectLetter, startRound, step, submitWord } from './library.js';
import { findWordFromLetters } from './words.js';

const RESCUE_TIMES = [2.7, 5.15, 9, 13.6, 18.4, 22.5, 27, 31.5, 36, 40.5, 45, 49.5, 54, 58.5];

function rescue(library) {
  const word = findWordFromLetters(rackLetters(library), library.rack.map(rotPriority));
  if (word) submitWord(library, word);
}

export function stageShot(name, library) {
  if (name === 'play' || name === 'shelf') {
    startRound(library);
    const stopAt = name === 'play' ? 25 : ROUND_SECONDS;
    let previous = 0;
    for (const time of RESCUE_TIMES) {
      if (time >= stopAt) break;
      step(library, time - previous);
      rescue(library);
      previous = time;
    }
    step(library, stopAt - previous);
  }

  if (name === 'play') {
    const nextWord = findWordFromLetters(rackLetters(library), library.rack.map(rotPriority));
    if (nextWord) {
      for (const letter of nextWord.slice(0, 2)) selectLetter(library, letter);
    }
  }

  if (name === 'end') {
    while (startRound(library)) {
      let previous = 0;
      for (const time of [3, 9, 19, 31, 46]) {
        step(library, time - previous);
        rescue(library);
        previous = time;
        if (time === 9) freeze(library);
      }
      step(library, ROUND_SECONDS - previous);
    }
  }

  return library;
}
