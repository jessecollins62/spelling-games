# Spelling Game Show: Design

A browser-based set of spelling games for a young learner. Everything runs as plain static files: no build step, no server, no dependencies. Open `index.html` in a browser to play.

> **Keep this file current.** When you add a game, change scoring, change the word list format, or fix a known issue, update the matching section here.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app: styles, the eleven games, the Progress tab, tab switching, and the word-list menus. One file, roughly 3,900 lines. |
| `words.js` | Word list data (`WORD_LISTS`) and the `fd()` decoy helper. Loaded by both HTML pages. Edit this to add or change lists; the HTML does not need to change. |
| `meanings.js` | Kid-friendly meanings (`MEANINGS`) for the 987 LMB words that don't have one in `words.js`. Loaded after `words.js` by `index.html`; it fills in `meaning` only where a word has none. Used as Crossword clues. |
| `dictionary.js` | The English word list (`DICTIONARY`, public-domain ENABLE list with rude words removed) that Word Blitz uses to check bonus words. Big (1.7 MB), so `index.html` loads it only when Word Blitz is opened. |
| `puzzles.js` | Riddles (`RIDDLES`) and emoji pictures (`PICTURES`) for Escape Room clues, keyed by lowercase word. Loaded after `meanings.js` by `index.html`. |
| `progress.js` | Progress tracking (`progress`): saves every finished game in `localStorage`, sends it to a Google Sheet if one is connected, and draws the 📊 Progress tab. Loaded after the shared helpers by `index.html`. |
| `sheet-script.gs` | The Google Apps Script that receives games and adds them as rows in the parent's Google Sheet. Not used by the page itself; pasted into the sheet's Apps Script editor. |
| `SHEET-SETUP.md` | Step-by-step setup for the Google Sheet (make the sheet, paste the script, deploy it as a web app, paste the link into the Progress tab). |
| `print.html` | A printable black-and-white "DECODE" worksheet (Code Breaker on paper) for any list, plus a page of cipher keys. |
| `LMB-reference.md` | Where the Lindamood-Bell / Seeing Stars word lists come from and how pages map to lists. |
| `LMB-words-image/` | Photos of the 10 Seeing Stars source pages (Star Words 1–1000). Local only: left out of git by `.gitignore` because they are copyrighted. |

## Code, hosting, and publishing

- **Repo:** https://github.com/jessecollins62/spelling-games (public). This replaced the old Netlify uploads.
- **Live site:** https://jessecollins62.github.io/spelling-games/ (GitHub Pages, served straight from the `main` branch; no build step). The worksheet is at `/print.html`.
- **`main` = what's live.** Anything pushed to `main` goes live within a minute or two.
- **Workflow:** make changes on a local branch (e.g. `dev`), test by opening `index.html` in a browser, then merge into `main` and push to publish.
- `.gitignore` keeps `.DS_Store` and `LMB-words-image/` (copyrighted book photos) out of the repo.

## Word lists (`words.js`)

`WORD_LISTS` is an array of `{ name, words }`. The page has **two list menus**: **School lists** (every list whose name doesn't start with "LMB") and **LMB lists**, each in array order. On load, the game page starts on the **last list used in this browser**; with none saved, it starts on **LMB 31** (see List picker below).

Each word entry:

```js
{ word: "street",
  decoys: ["streat", "streit"],          // Curtain: two fake misspellings (not real words)
  meaning: "A road in a town ...",       // Blaster and Crossword: kid-friendly meaning that doesn't use the word
  lookalikes: ["stress", "strait", "streak"] }  // Blaster: real words spelled similarly
```

Only `word` and `decoys` are required. `meaning` and `lookalikes` are optional; Blaster skips words without both, and Crossword skips words without a `meaning`.

**Meaning rules** (for `words.js` and `meanings.js`): short and kid-friendly, and never containing the word itself. For little words that are hard to define (`the`, `of`), use a fill-in-the-blank sentence with `___` for the word ("Put ___ dog outside."). Don't start a meaning with a digit, since the Crossword clue list puts the clue number right before it.

### Current lists

1. **School lists:** **Long E list**, **Long A list**, **Long O list**, **Long U list**, and **R controlled vowels**: 20 words each, hand-written with decoys, meanings, and lookalikes. These work in all eleven games.
2. **LMB 1 – LMB 100**: 10 words each, all 1,000 Seeing Stars words in order. `word` plus auto-generated `decoys: fd("...")` in `words.js`, with meanings from `meanings.js` (13 LMB words also appear in the Long lists and use those meanings). They work in every game except Blaster (no lookalikes). See `LMB-reference.md`; the next series would start at LMB 101.

### `fd(word)`: auto decoys

Makes two misspellings for lists without hand-written decoys:

1. Swap vowels (a→e, e→a, i→e, o→u, u→o), up to two times, left to right.
2. If it still needs one, double the first consonant in the middle of the word (`water` → `watter`).
3. If still short, pad with `word + "s"` or `word + "e"`.

These are simple. Sometimes they make a real word (e.g. `I` → `E`, `Is`), and they never use spelling patterns like ee/ea or silent letters the way the hand-written decoys do.

## App structure (`index.html`)

Order in the file:

1. **`<style>`**: all CSS.
2. **Markup**: title, tab bar (`#tabs`), word-list menus (`#listSchool`, `#listLMB`), then one container per game (`#curtainGame`, `#scrambleGame`, `#decodeGame`, `#morseGame`, `#blasterGame`, `#crosswordGame`, `#wordguessGame`, `#wordblitzGame`, `#wordhuntGame`, `#escapeGame`, `#memoryGame`). Each game has three panels: start, in-game, and end. Then `#progressGame` (the 📊 Progress tab).
3. **`words.js`**, **`meanings.js`**, and **`puzzles.js`**, then a **shared helpers** script:
   - `$(id)`: shorthand for `getElementById`.
   - `WORDS`: the active list's `words` array. All games read from it.
   - `shuffle(array)`: returns a shuffled copy.
   - `speak(text)` / `canSpeak`: browser text-to-speech (Web Speech API) at rate 0.85.
   Then **`progress.js`** (see "Progress tracking" below).
4. **One script/module per game**. Each is an IIFE (`const curtain = (function () { ... })()`) that keeps its own state and returns `{ stop }`.
5. **Tab switching**: the `GAMES` table maps each game to its tab button, panel, and `stop()`. Switching tabs calls `stop()` on every game you're leaving, which sends it back to its start screen. The Progress tab is in `GAMES` too (its `stop` does nothing); opening it redraws it and hides the list menus.
6. **List menus**: two `<select>`s (`MENUS`): School lists and LMB lists (`isLMB` = name starts with "LMB"). Each starts with a "Pick a list" option. Picking a list in one menu sets the other back to "Pick a list" (`chooseList`, `showListInMenus`); choosing "Pick a list" by itself changes nothing. Choosing a list sets `WORDS`, saves the list's **name** in `localStorage` (key `spellingGames.list`), and calls `stop()` on every game. On load, the saved name is used if it matches a list; otherwise `DEFAULT_LIST` (`LMB 31`), or the first list if that's missing. Saving by name means adding or reordering lists doesn't change his choice. Storage reads and writes are wrapped in `try`, so a blocked-storage browser just falls back to the default. `print.html` has its own picker and doesn't use the saved list.
7. **Arrow keys**: ↑/↓ move to the previous/next list in the menu being used (they stop at its ends) whenever no round is being played (start and end screens). During a round they do nothing. Each `GAMES` entry's `round` field names its in-round panel, which is how the page tells.

### The game module pattern

Each game follows the same pattern, so a new game should too:

- `newGame()` / `startGame()`: shuffle `WORDS`, reset score, show the in-game panel, show the first word.
- `showWord()` / `startRound()`: set up one word.
- `win()`: add points, wait about 1 second (or advance right away on **Enter**), then go to the next word or `finish()`.
- `finish()` / `endGame()`: show the end panel with score and, where it applies, best score/time and words to practice.
- Call `progress.begin('<game>')` when a round starts and `progress.record('<game>', {...})` in `finish()` (see "Progress tracking"). Nothing else is needed: the Progress tab and the Google Sheet take the game's name from its tab button.
- `stop()`: clear timers, stop the animation loop or speech, and go back to the start panel.
- Then add an entry to `GAMES`, a tab button, and a container with start/game/end panels.

Every game uses the whole active list in random order. Pointer events (`pointerdown`) are used throughout so mouse and touch both work.

**High scores and best times live only in memory.** They reset when the page reloads (only the chosen list and the progress history are saved in `localStorage`).

## The games

### 🎭 Curtain Game: pick the right spelling

- The word is spoken aloud. Three curtains appear: the correct spelling plus the two `decoys`, in random order.
- Tapping a curtain opens it. Wrong: a cow 🐮 "Oops!" and try again. Right: a trophy and points.
- Scoring: **1000 / 500 / 250** for a right answer on the 1st / 2nd / 3rd try.
- A first-try answer also shows a random cute animal scene (`SCENES`).
- Moves on 1.5 seconds after a right answer.
- End screen: score out of the maximum, session high score, and "Words to practice" (any word not right on the first try).
- If the browser can't speak, the word is shown as text instead ("Spell: ...").

### 🔤 Word Scramble: unscramble the letters

- The word is spoken. Its letters appear shuffled in a tray (always actually scrambled). The player moves them into a row of empty slots.
- Ways to move letters:
  - **Drag** a tile to a slot. Dropping on a filled slot swaps the two letters (within `SWAP_RADIUS` = 50px).
  - **Tap** a tile to send it to the next empty slot.
  - **Type** letters on the keyboard; **Backspace/Delete** returns the last placed letter.
- When every slot is filled, it checks the answer. Wrong shakes the row; right scores **1000**.
- A timer runs for the whole game. The end screen shows total time and the session best time.
- Buttons: 🔊 Hear the word, 🔄 Reset (starts the game over).
- Words are lowercased, so capitalized words like "Easter" work.

### 🔐 Code Breaker: decode a secret word

- The start screen has a row of code buttons (`#dcCodes`): **🎲 Mix of all codes** (the default) or one single code. In Mix, each word gets a random cipher. With a single code, every word uses that one. The buttons are built from the `CIPHERS` table, so a new cipher gets a button automatically. The choice (`code`) is kept across restarts, tab switches, and list changes, and resets on reload.
- The ciphers:
  - **Morse code**: dots and dashes.
  - **Pigpen cipher**: grid and X shapes, with dots for the second half (SVG).
  - **Phone cipher**: keypad digit plus an arrow for which letter on that key (↙ ↓ ↘ ⇓ = 1st–4th).
  - **Atbash**: the reversed alphabet (a↔z, b↔y, ...).
  - **Greek Square code** (a standard Polybius square): each letter is shown as two numbers, row then column, like `11` for A, `22` for G, `55` for Z. The square is 5×5 with rows A–E, F–K, L–P, Q–U, V–Z. **I and J share 2-4**, so a J word still needs J typed; that's part of the spelling. The key is the square as a ruled grid with column numbers across the top and row numbers down the side, and the shared square labeled `i/j` (`SQUARE`, `greekOf`, `greekKey`; cipher id `greek`).
- A key for the current cipher is shown below the puzzle.
- The player **types** letters into the answer boxes. Backspace removes the last letter; tapping a box clears it.
- Anything that isn't a letter a–z (the apostrophe in `don't`, `I'll`, ...) is **filled in already**: it shows in its place with no code symbol and no box. It is skipped when typing, and Backspace and tapping can't remove it (the `given` array).
- Full and correct scores **1000**; wrong shakes and lets them fix it.
- No speech in this game; the point is to decode.
- Ciphers are defined in the `CIPHERS` table (`name`, `symbol(ch)`, `key()`). **The same cipher code is copied into `print.html`**, so a change to one should be made in both.

### 📡 Morse Maker: spell the word in Morse code

- Code Breaker in reverse. The word is shown in English ("Send this word: turtle", with 🔊 to hear it), with one column per letter: the letter on top and a box for its Morse code underneath.
- He types **`.`** for a dot and **`-`** for a dash (`_`, `–`, and `—` also count as a dash); they're drawn as dots and dashes in the current letter's box. **Space** (or Enter) finishes the letter and checks it. **Backspace/Delete** removes the last dot or dash. On-screen buttons (• — space ⌫) do the same for tablets.
- Each letter is checked when he presses space: right turns it green and moves to the next letter; wrong shakes, clears that letter, and says "That's not the code for "b"." Space with nothing typed says to type dots and dashes first. Up to 5 symbols per letter (`MAX_SYMBOLS`).
- Anything that isn't a letter (the apostrophe in `don't`) is shown but skipped. Capitals are fine (`Easter`).
- The Morse key (from Code Breaker) is shown below; **🙈 Hide the key** hides it for a challenge.
- Scoring (`POINTS`): **1000** for a word with no wrong letters, **500** if any letter had to be fixed. After a word: "📡 Message sent!", then it moves on after about 1 second (or right away with space or Enter). End screen: score out of the maximum and "Words to practice".
- Uses `decoder.MORSE` and `decoder.CIPHERS.morse.key()`, so the Morse table lives only in Code Breaker.


### ☄️ Blaster: shoot the word that matches the meaning

- Shows a word's `meaning` (with a 🔊 button to read it aloud). Up to four asteroids fall slowly, labeled with the correct word and up to three `lookalikes`.
- The player shoots the right asteroid:
  - **Mouse/touch**: the ship follows the pointer; click/tap fires toward that spot.
  - **Keyboard**: ← → move, **Space** fires straight up, **Enter** skips the wait after a hit.
- Wrong asteroid flashes red ("Not this one!"); right one blows up all asteroids and scores.
- Scoring: **1000 / 500 / 250** by shot number, like Curtain. End screen shows the high score and words to practice.
- Asteroids that fall off the bottom come back from the top.
- Drawn on a 900×520 `<canvas>` with a `requestAnimationFrame` loop (`update` + `draw`).
- Only uses words that have both `meaning` and `lookalikes`. If the list has none, the start screen says so and the game won't start.

### ✏️ Crossword: a puzzle built from the list

- Each Start (or 🔄 New puzzle) builds a new crossword from the list's words. The clues are their `meaning`s. Words need at least two letters, so `I` and `a` are left out. Apostrophes are left out of the grid (`don't` → `dont`), and those clues end with "(no apostrophe)".
- **Moving around:**
  - **Click/tap a square** to pick the word going through it. A square used by two words keeps the current direction; clicking the same square again switches to the other word. Clicking a clue in the list picks that word.
  - **→ / ←** go to the next / previous clue: all Across clues in number order, then all Down clues in number order, then back around to the first Across. (↑/↓ do nothing during a puzzle.)
  - **Type** letters to fill the current word; the cursor moves forward and skips squares already solved. **Backspace/Delete** clears the current square, or the one before it.
- When all of a word's squares are filled, it's checked. Right: it turns green, locks, and scores. Then the game moves to the next unsolved clue. Wrong: it flashes red and counts a try. A crossing word that becomes right because of locked letters is credited without a try being counted.
- Scoring: **1000 / 500 / 250** by wrong tries before getting the word. End screen: score out of the maximum, and "Words to practice" (any word that had a wrong try).
- The clue bar shows the current clue, with **🔊 Clue** (reads it aloud, saying "blank" for `___`) and **🔊 Word** (says the answer word).
- **How the puzzle is built** (`build`, `layout`, `fits`, `spots`):
  - Words are placed one at a time, each crossing a word already in the grid. A new letter may not touch a parallel word (`fits`), so every run of letters in the grid is exactly one word.
  - Each try **starts from a random word in the list**, then goes longest-first with some shuffling. 300 tries (`ATTEMPTS`) are made, half of them choosing spots more randomly, and the best is kept: fewest separate groups, then fewest bonus words, then the smallest grid.
  - **Bonus words:** if some words can't cross anything (common with very short words like `of` and `up`), 80 more tries (`BONUS_ATTEMPTS`) may add bonus words from other lists. Candidates come from the same series first (LMB with LMB), nearest **earlier** lists first, then later ones, then other series. Only meanings-having, letters-only words of 3–6 letters are used. The 60 nearest candidates (`BONUS_LOOK`) are compared, and the one that frees up the most stuck words is used. Bonus clues end with "(bonus word)" and score like any other word.
  - If even that fails, a word starts a separate small group one empty row or column away. In testing, every list connected into one puzzle; about 13 of 102 lists use bonus words, and the 2–3 letter lists (LMB 1–4) need several.
  - Building takes about 20 ms per puzzle.
- Squares are 28–46 px depending on puzzle size; the clue lists sit beside the grid on wide screens and below it on narrow ones.

### 🟩 Word Guess: find the secret word

- A guessing game in the style of Mastermind. The secret word is a word from the active list, shown as one empty box per letter ("Secret word: 5 letters"). Words in random order, the whole list. Words with an apostrophe (`don't`) are left out.
- The player types **any letters** (they don't have to make a real word) of any length (up to 15 letters, `MAX_LEN`), shorter or longer than the secret word, and presses **Enter**. Typing works on the keyboard or by tapping the **Letters** panel on the right (with ⌫ Delete and Enter ✓ buttons), so it also works on a tablet.
- Each guess stays on the board with its letters colored (`mark`):
  - **Green**: the right letter in the right spot.
  - **Yellow**: in the word, but in a different spot.
  - **Grey**: not in the word.
  - A letter is only colored as many times as it is in the secret word. Greens are counted first, then yellows left to right, so with `globe` the guess `geese` shows only its last `e` as green.
- A green letter also fills in that box of the secret word.
- **💡 Clue** fills in one more secret box, picked at random from the boxes not found yet. Up to 2 per word (`MAX_CLUES`). It greys out when no clues are left, or when only one box is still empty (so a clue never gives away the whole word). Clue boxes look the same as boxes found with a green.
- In the Letters panel, letters already guessed that aren't in the word at all are greyed out. They can still be typed.
- Unlimited guesses. A guess that was already tried shakes and doesn't count.
- When the word is found, the message says how many guesses it took and the word is spoken. **Next word ➜** (or Enter) moves on. **🏳️ Show me the word** gives up: it reveals the word and adds it to "Words to practice".
- No points. The end screen shows how many words were found, the number of guesses for each (and clues used, if any), and words to practice.

### ⚡ Word Blitz: find spelling words hidden in a set of letters

(Called Word Hunt until November 2026; its code still uses the `wh` prefix for element ids, and the module is `wordBlitz`.)


- Each game picks **about 8 letters** that spell some of the list's words (`chooseQuiz`, `buildQuiz`). Start from a random list word, then keep adding the word that needs the fewest new letters, until there are 8. This is done 40 times (`TRIES`) and one of the better results (at least 75% as many words as the best) is picked at random, so each game is different. If 8 letters can't spell at least 3 list words (`MIN_WORDS`), 9 are allowed (`LETTER_LIMITS`). The quiz is every list word those letters can spell. In testing, most quizzes have 3–5 words (the 20-word Long lists: about 3–7). 🔄 New letters picks a new set.
- The letters show at the top, once each, A to Z to start. **🔀 Shuffle** mixes them into a new order (always different from the current one), which can help spot words. Letters can be used as many times as needed. Letters can be typed or tapped. Typing a letter that isn't there shows "There's no "z" in your letters."
- The goal is to type every quiz word and press **Enter**. Apostrophes and capitals are dropped for typing (`dont` finds `don't`, `easter` finds `Easter`), but the list shows the word as written.
- On the right, **Spelling words** lists the quiz words in alphabetical order. Words not found yet show their first letter, then one blank for each other letter (`f____`), so he knows how each missing word starts and how long it is.
- Any other real word of at least 3 letters (`MIN_BONUS`) goes on the **⭐ Bonus words** list, shown alphabetically. A word counts as real if it's in `dictionary.js` or on any list.
- A guess that's already found, too short for a bonus, or not a real word shakes with a message, then clears after about 1 second. Typing (or Delete) right away starts fresh.
- A found spelling word is spoken. When all are found, the message says so, and he can keep hunting bonus words.
- **Score:** 1 point per letter (`addPoints`). A spelling-list word counts double, and a word longer than 5 letters (`LONG`) counts double too. Both together is ×4 (`balloon` = 7 × 4 = 28). The message shows the points, like "+28 (×4)". The top bar shows spelling words found / total, bonus words, total words found, and the score.
- **🏁 I'm done** ends the game at any time. The end screen shows the score, total words found, spelling words found out of the total, the bonus words, and any quiz words not found as "Words to practice".
- **Dictionary:** `dictionary.js` holds the public-domain ENABLE word list (about 172,600 lowercase words, 1.7 MB, about 450 KB as sent by GitHub Pages), with about 200 rude words removed. It is loaded only when the Word Blitz tab is opened (a `<script>` added on the fly, so it also works when `index.html` is opened as a file). A guess made while it is still loading is checked when it finishes. If it can't load (offline), only the list's own words count.


### 🔍 Word Hunt: a big word search

- Every word on the list is hidden in one big grid (`build`, `place`). Words go across, down, or slanting down-right (`DIRS`, never backwards), and may cross where letters match. Longest words are placed first at random spots; if they don't all fit after 40 tries, the grid grows by one. Empty squares get random letters. Apostrophes and capitals are dropped in the grid (`dont`, `easter`); the list shows the word as written. Grids come out about 9×9 to 11×11 for 10-word lists and 14×14 to 15×15 for 20-word lists; squares shrink (26–44 px) to fit.
- **Words to find**, on the right, lists every word alphabetically from the start. Found words turn green with a line through them and a ✓.
- He clicks the letters of a word in order; they turn orange, and the last one gets an outline. **Clicking the last letter again checks the word.** Clicking an earlier picked letter goes back to it, and ✖ Clear my letters starts over.
- Right means the picked letters are in a straight line with no gaps (`inLine`, any direction) and spell a word not found yet: its squares turn green, it's crossed off, and the word is spoken. Anything else says **"Try again!"** (or "You already found ..."), shakes, and clears the picked letters.
- A timer runs. Finding every word wins; the end screen shows the time and the fastest time for this list this session (in memory). 🔄 New puzzle makes a new grid. No points.


### 🚪 Escape Room: search, decode clues, open word locks, escape

- **Two rooms**, drawn as pictures (`ROOMS`): **The Living Room** (striped wallpaper, window, red rug) and **The Secret Attic** (sloped roof, round window, blue rug). Both have a drawn **bookshelf** with three shelves. Each room has about 21 clickable things, each showing its name (`s` = size as % of the room's width; sizes use `cqw` so the room scales).
- **Things move every game.** Each thing has a kind of spot (`at`): `wall` (painting, calendar, coat, old map), `shelf` (small things on the bookshelf: books, vase, clock, piggy bank, diary, magic hat, candle, ...), `back` (big furniture against the wall: piano, couch, TV, dresser, ...), or `front` (on the floor: box, suitcase, basket, ...). `buildRoom` shuffles each kind among that kind's spots in `SPOTS`. The door, rug, and cobweb have fixed `x`/`y`; the window and bookshelf are drawn in `decor` and stay put.
- **The rug** is clickable (look under it). It's drawn with CSS instead of an emoji and comes first, so things on the floor sit on top of it. The list is shuffled; the first half of the words go in room 1, the rest in room 2.
- **Word locks:** each word goes on a random lockable thing (`lock: true`; 12 per room, so up to 12 words per room). A locked thing shows 🔒. Clicking it opens a pop-up with a word lock: one dial per letter. He types (or taps the on-screen letters) to spell the word; it's checked when full. Wrong spelling shakes; the right word for a *different* lock says so. Right: 🔓 "Click!", the word is spoken, and what's inside is shown. Apostrophes are filled in already.
- **Clue chains** (`buildRoom`): the room's locks are split into 1–3 chains (3 for 7+ words, 2 for 3–6). The first clue of each chain hides in a random **free** thing (painting, books, rug, couch cushions, ...; 8 per room). Searching it ("You look under the couch cushions...") finds the clue. Each lock holds the next clue in its chain, and the last lock holds a **piece of the door key**. Free things with nothing say something like "A spider waves hello. 🕷️".
- **Where to look next** (`nudge`): whenever he finds nothing (an empty spot, a spot already searched, an unlocked thing, or an opened lock), a 💡 line suggests what to do: if a clue is still hidden, a hint about one of its spots (each free thing has a `nudge`, like "under something soft you sit on"); if he has clues he hasn't used, a reminder to check the 📒 notebook; once he has all the key pieces, "Try the door 🚪".
- **Clues** (`makeClue`) say which lock they open, either with a mini picture of it or in words ("something that goes tick-tock", from each thing's `hint`), 50/50. The puzzle is one of: 🧩 **riddle** (`RIDDLES`), 🖼️ **picture** (`PICTURES`), 📜 **note** (the meaning), 🔎 **word search** (a small grid with the word hidden once across or down; tap letters to highlight), 🔐 **secret code** (a random Code Breaker cipher, with a 🔑 Show the key button; uses `decoder.CIPHERS`), or 🔀 **scrambled** letters. Within a room, the types are used about equally. Riddles and notes have 🔊 Read it.
- **📒 Clue notebook** beside the room keeps every clue found in this room, unsolved first; opened ones shrink to "✅ word opened the clock". The lock pop-up also lists the unsolved clues.
- **💡 Hint** in a lock: first the first letter shows faintly on its dial (he still types it), then the word is spoken.
- **The door** 🚪 needs all the key pieces (one per chain). Then "The key fits!" leads to room 2, and from room 2 it's the escape.
- **Different every game:** which words go on which locks, which free things hide the starting clues, the chains, the clue types, the hint style, the word search grids, and the ciphers are all random.
- A timer runs for the whole game. The end screen shows the time, the fastest escape for this list this session (in memory), hints used, and "Words to practice" (any lock with a hint or a misspelling). No points.


### 🃏 Memory: flip a card, remember the word, type it

- One face-down card per word (duplicates and letter-less words dropped), in a new random order each game. Cards are 150×100 and wrap, so 20 words make a 5×4 board.
- Click a card: it flips up, the word is read aloud, and it becomes the **picked** card (green outline). Only one card is up at a time; clicking another flips the first back down.
- Click the picked card again to flip it back down, then type the word (keyboard or the on-screen QWERTY pad, which includes `'`) and press **Enter**. Typing does nothing until the card is face down; the message says why.
- Right (letters compared without apostrophes or capitals): the card shrinks away and leaves an empty space, so the other cards keep their places. 1000 pts if it's the first try for that card, 500 after a miss. Wrong: the typed letters shake, and the next key starts fresh. He can peek again as often as he likes.
- Clearing the board ends the game: time, fastest time for that list (this session only), score, and "Words to practice" (cards with a wrong try).
- The flip is a quick squeeze (`scaleX(0)`) that swaps which face is shown (`display`), not a 3D turn, so the word can never show through the back of a card. `flip()` reads the card's state when the swap happens, so fast double clicks end on the right side.

## Progress tracking (`progress.js`, 📊 Progress tab)

- **What's saved:** one record per *finished* game (quitting partway or switching lists records nothing):
  `{ id, when, list, game, words, correct, missed, score, seconds, details, sent }`, stored as a JSON array in `localStorage` key `spellingGames.progress`.
  - `progress.begin(game)` marks when a round started (for `seconds`). `progress.record(game, { words, missed, correct?, score?, details? })` saves it. `correct` defaults to `words - missed.length`. `missed` is lowercased and de-duplicated.
  - `missed` per game: Curtain and Blaster = not right on the first try; Scramble and Code Breaker = at least one wrong check; Morse Maker = fixed a letter; Crossword = any wrong try; Word Guess = gave up; Word Blitz = list words not found; Escape Room = locks needing a hint or a wrong try; Memory = any wrong try; Word Hunt = none (you can't finish without finding them all).
  - `details`: Word Guess (average guesses, clues used), Word Blitz (bonus words), Escape Room (hints).
- **Progress tab:** totals (games, words practiced, % right with no mistakes, minutes), the most-missed words in the last 30 games, tables by list and by game, and the 25 most recent games. Buttons: **Download as a spreadsheet** (CSV of everything) and **Erase saved progress**.
- **Google Sheet:** the parent's own sheet runs `sheet-script.gs` as a web app (setup in `SHEET-SETUP.md`). Its `/exec` link is pasted into the Progress tab and saved in `localStorage` key `spellingGames.sheetUrl`, so it's never in the public repo. Each browser needs it pasted once.
  - After each game, and on page load and when the browser comes back online, unsent games are POSTed one at a time (`mode: 'no-cors'`, `text/plain` JSON body) and marked `sent`. The reply can't be read, so "sent" means the request went out. Saving a link marks every game unsent so a new sheet gets the full history.
  - The script skips any `id` it already has, so a resend makes no duplicate rows. It adds a row to the **Games** tab: Date, List, Game, Words, Correct, % correct, Words to practice, Score, Minutes, Details, ID. Text that starts with `= + - @` gets a leading `'` so it never runs as a formula.

## Printable worksheet (`print.html`)

- Title "DECODE". Pick a list, then **Shuffle again** or **Print**.
- Every word on the list gets a row of cipher symbols with blank lines to write under. Ciphers are spread about evenly across the words.
- Apostrophes (any non-letter) are printed in place instead of encoded, matching the game.
- Page 2 ("KEYS") shows the key for each cipher used.
- Black and white only: colored fills become outlines, and Morse is drawn as SVG so it prints even when browsers skip background colors.
- On the KEYS page, the phone keypad and Greek square sit side by side so all five keys fit on one page.
- The layout is two columns of ten rows, designed for 20-word lists. LMB lists (10 words) fill one column.

## Known issues and limits

- **Word Scramble with apostrophes**: 14 LMB words have one (`don't`, `I'll`, ...). The `'` tile can be dragged or tapped, but not typed. (Code Breaker and the worksheet fill it in for you; Scramble could do the same.)
- **High scores reset on reload** (in memory only).
- **Progress lives in one browser** unless the Google Sheet is connected. Clearing browser data erases it (the sheet keeps its copy).
- **`fd()` decoys are weak** for very short words and sometimes make real words.
- **Blaster doesn't work with LMB lists** (they have meanings now, but no lookalikes).
- **Typing needs a keyboard** in Code Breaker and Crossword. On an iPad or phone without a keyboard there's no on-screen letter pad yet (Word Guess, Word Blitz, Escape Room, and Memory have one; Word Hunt is all clicking).
- **Cipher code is duplicated** between `index.html` and `print.html`.

## Adding a word list

1. Add a `{ name, words: [...] }` entry to `WORD_LISTS` in `words.js`. To make it the default for browsers with nothing saved, change `DEFAULT_LIST` in `index.html`.
2. For all the games, give each word `decoys`, `meaning`, and `lookalikes`. For a quick list, use `decoys: fd("word")` and put meanings in `meanings.js` (Crossword then works; Blaster won't be available without lookalikes).
3. Optionally, add riddles or emoji pictures for the new words to `puzzles.js` (Escape Room clues use the meaning, a word search, a code, or a scramble when there are none).
4. Reload `index.html`; the new list appears in the picker.
