# wearwords

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kittisora/wearwords/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kittisora/wearwords/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Wearwords** is a word game on a typewriter that wears out. Every letter you type files a notch
off its key, and a key with no notches left cracks for the rest of the page. Long words score big
(length × length), gold keys and red line stamps double them, and a page with all ten lines filled
doubles again, so the game is a race between greed and your vowels: once A, E and O have cracked,
the hunt is on for RHYTHM, CRYPT, GYM and PSST. It runs in desktop Chrome from static files, with
no libraries, no network and no install.

![Line 6 of a page: GHOST has just snapped three keys and CHIMNEY is being typed for a stamp](screenshots/1-play.jpg)

## How to play

1. **Type a word** of 3 or more letters and press Enter (or pull the STRIKE lever) to strike it
   onto the next line of the page.
2. **Every letter wears its key** one notch. Keys start with three notches (some typewriters have a
   worn or a fresh key or two); a key with none left cracks and types nothing more this page.
3. **Score = length × length.** A word that uses a gold key scores double, per gold key. Three lines
   carry a red stamp (NO E, ENDS IN Y, DOUBLE LETTER, ONE VOWEL, 7+ LETTERS…): meet it and the line
   doubles.
4. **Fill all ten lines and the whole page doubles.** A meter counts how many dictionary words your
   worn keys can still type; if it reaches zero, the keyboard has given out and the page ends.

Controls: A–Z type, Backspace erases, Enter strikes, Tab asks for a hint (three a page, and only
words that still leave room to finish the page), ? shows the rules, Esc opens the menu. Everything
also works with the mouse: click the keys, the lever and the buttons.

## What is in it

- **The twist made visible.** Each keycap shows its notches as pips; the letters of the word being
  typed light up the pips they will spend, keys on their last notch turn orange, and cracked keys
  split, grey out and refuse their letter with a clunk.
- **Feedback on every move.** A live preview of the score as you type, a reason for every refused
  letter or word (cracked key, no notch left for a second E, not in the dictionary, already on the
  page), and a strike report with the score's sum and the keys that snapped.
- **A different machine every page.** Each typewriter number rolls its own gold keys, worn and fresh
  keys and stamped lines; retype the same number to beat your score on it.
- **Its own dictionary.** About 11,800 words, from base word lists written for this game
  (game/data) and spelled out into plurals, verb endings and comparisons by `game/src/wordForms.js`.
- **Typewriter sounds** synthesised with Web Audio: key clacks (duller on worn keys), the lever's
  ratchet and bell, and the crack of a key breaking.
- **An end-of-page sheet**: the finished page, the total (doubled for a full page), a title from Ink
  Smudger to Poet Laureate, the best word, stamps met, a map of the worn keyboard and a word you
  could still have typed. The browser keeps your best page.

| Screenshot | Shows |
| --- | --- |
| `1-play.jpg` | Line 6: GHOST snapped O, S and T; CHIMNEY is being typed for the NO REPEATS stamp |
| `2-howto.jpg` | The title sheet: the rules, each with a picture, and the controls |
| `3-late.jpg` | Line 8: most vowels cracked, a hint showing, a second E refused |
| `4-end.jpg` | The finished page: ten lines, full page ×2, the worn keyboard |

## Run it

```sh
# Node 22.18 or later, nothing to install. Play: serve game/ and open http://localhost:8080
node serve.ts
# The make.fun hand-in: copies game/ and screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Development tools (not part of the hand-in): `node tools/playtest.mjs` plays a page start to finish
in headless Chrome with real key presses and clicks, `node tools/capture-shots.mjs` takes the
screenshots from the game's own `?shot=` scenes, and `node tools/simulate.mjs` plays hundreds of
pages with bots to tune the notches, scoring and titles.

## Layout

- `game/index.html`, `game/style.css`: the page and its look.
- `game/src/`: the rules (`pageGame.js`, `keyWear.js`, `scoring.js`, `stamps.js`,
  `typewriterRoll.js`, `pagePlanner.js`), the dictionary (`dictionary.js`, `wordForms.js`), the
  screen (`controller.js` and `ui/`), sound (`audio.js`), input (`input.js`), saved records
  (`records.js`) and the screenshot scenes (`shots.js`).
- `game/data/`: the word lists.

---

<sub>Entered on [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
