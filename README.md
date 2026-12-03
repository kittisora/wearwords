# wearwords

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kittisora/wearwords/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kittisora/wearwords/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Wearwords** is a word game on a typewriter that wears out. Every letter you type files a notch
off its key, and a key with no notches left cracks. A cracked key still prints, as a pale ghost
and for free, but only straight under the same letter on the line above. So once the keys start
to go, you build each word by sliding it along the line until its dead letters sit under their
twins, and the page fills with rhyming columns: GATHERING, PERCHING, LURCHING, MARCHING. Three
pages make a manuscript, and an editor wants more from every page. It runs in desktop Chrome from
static files, with no libraries, no network and no install.

![Page 2: MARCHING slides under LURCHING, five of its letters printing as ghosts from cracked keys](screenshots/1-play.jpg)

## How to play

1. **Type a word** of 3 or more letters and press Enter (or pull the STRIKE lever) to strike it
   onto the next line of the page.
2. **Every letter wears its key** one notch. Keys start with three notches (some typewriters have a
   worn or a fresh key or two); a key with none left **cracks**.
3. **Cracked keys print ghosts**: pale, free, and only in a column where the line above shows the
   same letter. The carriage slides by itself to line a ghost up (or slide it with ← and →), the
   line shows in pale blue where each ghost could go, and the keyboard lights the cracked keys the
   line above can still serve. Every word must strike at least one live key.
4. **Score = inked letters × inked letters.** Ghosts score nothing themselves; they let a word
   through that the worn keys could not type alone. Fill all ten lines and the page doubles.
5. **Three pages, one editor.** The editor wants 300 from page 1, 350 from page 2 and 400 from
   page 3; a page that falls short gets the manuscript rejected. Between pages every key is mended,
   but a key that cracked comes back a notch short, so cracks you can avoid on page 1 pay off on
   page 3.

Controls: A–Z type, ← → slide the carriage, Backspace erases, Enter strikes, Tab asks for a hint
(three a page, and only words that still leave room to finish the page), ? shows the rules, Esc
opens the menu. Everything also works with the mouse: click the keys, the lever and the buttons.

## What is in it

- **The twist made visible.** Each keycap shows its notches as pips (and a red × for each notch a
  crack took for good); the word being typed lights the pips it will spend, keys on their last
  notch turn orange, cracked keys split and grey out, and those the line above offers glow blue as
  GHOST keys. Ghost letters print pale blue, joined to their twins above by a dotted thread.
- **Feedback on the page itself, before you commit.** A pencil note under the line being typed
  says what striking the word would do: its score (3 × 3 = 9), its free ghosts, the keys it would
  crack and how many words would be left to type. Or it says why a letter, a slide or a word was
  refused (a cracked key with no twin above, no notch left for a second E, not in the dictionary,
  already in the manuscript). Each struck line keeps tags for its ghosts and the keys it cracked.
- **Pressure you can see.** The editor's card shows the quota, the page so far, what a full page
  would make it and how much more the lines left must bring; a sparkline tracks how many dictionary
  words the worn keys can still type, line by line across the whole manuscript.
- **The rules always in view**: four lines beside the page, and the full sheet with pictures on ?.
- **A different machine every time.** Each typewriter number rolls its own worn and fresh keys;
  retype the same number to beat your score on it.
- **Its own dictionary.** About 11,800 words, from base word lists written for this game
  (game/data) and spelled out into plurals, verb endings and comparisons by `game/src/wordForms.js`.
- **Typewriter sounds** synthesised with Web Audio: key clacks (duller on worn keys), the hollow tap
  of a ghost, the lever's ratchet and bell, and the crack of a key breaking.
- **The editor's verdicts**: an ACCEPTED sheet between pages with the keys coming back scarred, and
  a last sheet stamped PUBLISHED or REJECTED with the three pages side by side, a title from Ink
  Smudger to Poet Laureate and the run of words left. The browser keeps your best manuscript.

| Screenshot | Shows |
| --- | --- |
| `1-play.jpg` | Page 2, line 6: MARCHING slides under LURCHING with five ghost letters, its preview naming the keys it would crack; the editor's quota, the words-left sparkline and the rules |
| `2-howto.jpg` | The title sheet: the four rules, each with a picture, the score and the controls |
| `3-late.jpg` | Page 3, line 9: twelve keys cracked, 95 words left, 13 points still needed from two lines, a cracked T refused on the page |
| `4-end.jpg` | The last sheet: three accepted pages, PUBLISHED |

## Run it

```sh
# Node 22.18 or later, nothing to install. Play: serve game/ and open http://localhost:8080
node serve.ts
# The make.fun hand-in: copies game/ and screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Development tools (not part of the hand-in): `node tools/playtest.mjs` plays a whole manuscript in
headless Chrome with real key presses and clicks, `node tools/capture-shots.mjs` takes the
screenshots from the game's own `?shot=` scenes, and `node tools/simulate.mjs` plays manuscripts
with bots to tune the notches, the quotas and the titles.

## Layout

- `game/index.html`, `game/style.css`: the page and its look.
- `game/src/`: the rules (`manuscript.js`, `pageGame.js`, `ghostPrint.js`, `keyWear.js`,
  `scoring.js`, `typewriterRoll.js`, `pagePlanner.js`), the dictionary
  (`dictionary.js`, `wordForms.js`), the screen (`controller.js` and `ui/`), sound (`audio.js`),
  input (`input.js`), saved records (`records.js`) and the screenshot scenes (`shots.js`).
- `game/data/`: the word lists.

---

<sub>Entered on [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
