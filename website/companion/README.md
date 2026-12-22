# Kahani Keepers · Listening Companion template

A web companion for each book that moves one step per scroll. Every scene fills the screen and runs its own animation, story cards loop on their own, and each scene's recording fades in when you arrive and out when you leave. The words light up as they're spoken.

```
companion/
  engine/                  shared by every book: don't edit per book
    kk-companion.js        scroll engine, audio, scenes, stages
    kk-companion.css       layout + all animation
    kk-ornaments.js        vine band, hex frames, comma, cassette, tree tiles
  sound/                   shared by every book
    bed-1.mp3 … bed-3.mp3  background music pool
Each book lives at its own address, e.g. ../kt_anantharama_sarma/av/:
    index.html             copy as-is (loads the engine from /companion/engine/)
    book.js                ← all content, colours and fonts
    media/                 ← the clips (see media/README.md)
```

## New book in four steps

1. Copy `kt_anantharama_sarma/av/` to the new book's address, e.g. `<family-name>/av/`.
2. In `book.js`, change `theme` (colours and two Google Fonts) to match the book's InDesign file.
3. Replace `chapters` with the new book's pieces: scene types are listed below.
4. Drop clips into `media/`, named to match each `media.src`.

It publishes with the main site at that address. Mark an unfinished chapter `draft: true` to keep it off the page.

`home: { href, logo, label }` adds a logo button in the top-right corner back to the book's landing page (the sound button moves below it).

## Theme

| Key | Used for |
| --- | --- |
| `paper`, `ink`, `muted` | page, body text, secondary text |
| `band` | chapter-opener band (the book's chapter colour) |
| `ornament` | vine, family tree, road trees |
| `deep` | hex fills, comma, tree labels, player |
| `onDeep` | text on `deep` |
| `accent` | rules, frames, kickers, progress rings |
| `fontText`, `fontScript` | body face and the script used for chapter numerals |

## Chapter

```js
{ id: 'ch1', number: 'One', scenes: [ … ] }
```
Each chapter flows straight into its first scene, which shows the chapter name ("Chapter One", or `label` like "Preface") and that scene's `title` at the top. For an old-style gold-band title page instead, add `opener: true, title: 'Line one\nline two', intro: 'One line under the band.'`.

Leave out `number` and set `label: 'Preface'` for a preface or epilogue.

## Scene types

| `type` | What it does | Key fields |
| --- | --- | --- |
| `listen` | Full-screen stage + captions; story cards loop on their own; its clip plays while you're on it | `piece`, `title`, `media`, `stage`, `cards`, `transcript` |
| `prose` | A short column of companion text with a drop cap (`dropcap: false` for none) | `kicker`, `body[]` |
| `tree` | Family tree that grows as you scroll | `nodes[]` with `id`, `label` ("A & B" for couples), `parents[]` |
| `accordion` | Gold panels unfold like a fold-out page, then a card | `kicker`, `heading`, `body[]`, `quote`, `quoteBy` |

### `media`
`{ kind: 'audio' | 'video', type: 'speech' | 'music' | 'mixed', src, duration, speaker, source, status: 'have' | 'check' }`
`type` tells the background music what to do (see Sound). `mixed` follows the transcript: cues with `style: 'music'` count as music, everything else as speech.
`duration` is only used until the real file loads. If a file is missing, the page keeps time on its own so captions and animation still run.

### `transcript`
`[{ t: seconds, text, w?: [word start times], style?: 'voice' | 'music' | 'note', mark?: 'name', fill?: true }]`
Words light up across each cue (`music` and `note` cues show whole). With `fill: true` the cue fills with red, left to right, until the next cue (used over a long silence). A `mark` can trigger a stage effect (the journey stage uses `mark: 'cool'`).

### Stages (`listen.stage.type`)

| Stage | Look | Fields |
| --- | --- | --- |
| `frame` | Ornate hexagon; its border fills as progress; lines appear at times | `lines[{ text, at, spell?, big? }]` |
| `journey` | Parallax road; trees turn to hill pines at a `mark: 'cool'` cue | `from`, `to`, `distance` |
| `claws` | A written document, torn by claw marks | `year`, `document`, `documentBy`, `slashAt` |
| `lyrics` | Song lines, transliteration over translation, swinging bell | `lines[{ ta, en } | { quote, by }]`, `captions: false` |
| `comma` | The book's great green comma with a quote; optional counter | `quote`, `quoteSub`, `quoteAt`, `counter{ from, to, count, label }` |
| `cassette` | Cassettes whose reels turn and tape winds with the clip | `tapes[{ label, sub }]`, `flower` |
| `portrait` | Video inside a hexagon mask (for video pieces) | `poster` |
| `photo` | A real photograph as a print that drifts slowly closer, or a film made from it (`video`, played in step with the clip); petals fall and names appear on cue | `src` or `video` + `poster`, `aspect[w, h]`, `move` (the camera move the film was made with, so names ride along; each tag then has a depth `z`), `focusZ`, `caption`, `focus[x, y]`, `zoom`, `petals` (a cue `mark`), `petalsFrom[x, y]`, `spot` (a `mark`), `tags[{ label, sub, x, y, ring, mark or at (seconds), subMark, nameX, nameY, align, slide[dx, dy] (the name glides that far by the end of the clip), slideOver }]` (all positions in % of the picture) |

### Adding a one-off stage for a book
Load a small script after `kk-companion.js`:
```js
KK.registerStage('kite', (el, cfg) => {
  el.innerHTML = '<div class="kite">…</div>';
  return { update(st) { /* st.ps, st.time, st.prog, st.idx, st.playing */ } };
});
```

## Scroll and sound behaviour
- **One scroll = one step.** A wheel gesture, arrow key, space or page key moves exactly one step; touch uses native scroll-snap with a stop at every step. Every scene is one step.
- **Cards loop by themselves:** each rises quickly from below (motion-blurred), slows right down about 78% of the way down the screen, drifts for 24 seconds to about 22% from the top, then leaves upward as the next one rises. This repeats until you scroll on. Timings are in `CARD` at the top of the card code in `kk-companion.js`.
- Scene animation (the band dropping, the tree growing, the jeep driving) runs on its own time once you arrive, not tied to the scroll.
- **Sound:** the cover's Begin button (or any first tap or key press) allows audio, which browsers require. After that, each scene's clip fades in on arrival and fades out as you leave, one after another. The only control is the mute button at the top right.
- Respects `prefers-reduced-motion`.

## Sound

Four layers, all configured in `book.js → sound` (every key optional):

```js
sound: {
  bed: ['bed-1.mp3', 'bed-2.mp3', 'bed-3.mp3'], // one picked at random per visit; give one name to fix it
  bedCrossfade: 0, // seconds; e.g. 60 = the track restarts 60 s before its end and fades in as the end fades out
  levels: { bed: 0.32, duck: 0.7, clip: 1, ambience: 0.35, sfx: 0.5 },
  fade: { duck: 2, music: 1.4, back: 2.2 },     // seconds
  sfx: { page: 'media/page.mp3' },                // optional; there are no effects unless you add them
}
```

| Layer | What it does |
| --- | --- |
| **Background music** (`bed`) | Always looping once sound is on. Under a **speech** clip it dips to `duck` × `bed`. Under a **music** clip it fades out while the clip fades in, then fades back in when the clip ends or you leave. |
| **Spoken-word clips** | `media.type: 'speech'`. |
| **Music clips** | `media.type: 'music'`, or `'mixed'` for music-then-talk clips (the bhajan). |
| **Effects** (`sfx`) | `begin` (Begin button), `page` (each step), `chapter` (chapter band arrives), `card` (each story card rises), `unfold` (fold-out panels), `tick` (mute button), `end` (closing card). |
| **Scene ambience** | Optional per scene: `ambience: 'media/road.mp3'` or `{ src, level }`. Loops quietly under that scene only and fades with it. |

- Plain file names (`bed-2.mp3`) come from the shared `companion/sound/` folder. Paths starting `media/` are the book's own folder.
- To use your own background music, replace `sound/bed-1.mp3`, `bed-2.mp3` and `bed-3.mp3`, keeping the names. Any length works, since they loop. Or point `bed` at one file in the book's `media/` folder (KTA Sarma uses `media/magic.mp3` with `bedCrossfade: 60`).
- Everything runs through one Web Audio mix, so fades and ducking also work on iPhones. Sound pauses when the tab is hidden.

## Stand-in clips
`tools/make_placeholder_clips.py` (repo root, macOS) makes the spoken and sung clips with the system voices and synthesised music. It prints each cue's start time to paste into `book.js`.
`tools/make_placeholder_sounds.py` makes the three placeholder background tracks.
All of these are stand-ins: replace them with real files of the same names.

## Preview locally
```bash
python3 -m http.server 8123 --directory website
```
Then open http://localhost:8123/kt_anantharama_sarma/av/
