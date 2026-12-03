export function createRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const LETTER_WEIGHTS = [
  ['A', 9], ['B', 2], ['C', 4], ['D', 4], ['E', 13], ['F', 2], ['G', 3],
  ['H', 4], ['I', 8], ['J', 1], ['K', 2], ['L', 5], ['M', 3], ['N', 7],
  ['O', 8], ['P', 3], ['Q', 1], ['R', 7], ['S', 7], ['T', 8], ['U', 4],
  ['V', 1], ['W', 2], ['X', 1], ['Y', 2], ['Z', 1],
];
const WEIGHTED_LETTERS = LETTER_WEIGHTS.map(([letter, weight]) => letter.repeat(weight)).join('');

export function pickLetter(rng) {
  return WEIGHTED_LETTERS[Math.floor(rng() * WEIGHTED_LETTERS.length)];
}
