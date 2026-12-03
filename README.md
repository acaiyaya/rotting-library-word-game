[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/acaiyaya/rotting-library-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/acaiyaya/rotting-library-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# The Rotting Library

You are the last librarian of a haunted library. Rescue words before the ink rots off the page.

Spell English words of three or more letters from a rack of nine tiles. When a tile's countdown ring runs out, it advances one letter (Z wraps to A). The third rot crumbles the tile. Rescuing a word replenishes its tiles and any crumbled slots.

There are five shelves, each lasting 60 seconds. The rot intervals are 6, 5, 4.5, 4, and 3.5 seconds. A word earns its length squared times 10. Using a tile with two seconds or less on its ring adds 50% to the base score. Consecutive rescues within eight seconds add 10 points per chain level. Freeze stops the rot for six seconds once per shelf. The shelf timer keeps running.

Click or type letters and press Enter to rescue. Backspace removes the last tile. Press Space to freeze and Esc to pause. The on-screen controls also work with a mouse.

Run `node serve.ts` and open http://localhost:8080. Use `?seed=1` for a repeatable run. The four staged screenshot scenes are title (`?shot=start&seed=1`), play (`?shot=play&seed=1`), shelf-complete (`?shot=shelf&seed=1`), and game-over (`?shot=end&seed=1`).

<sub>Entered on [make.fun](https://make.fun/?ref=5ttpknjz&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
