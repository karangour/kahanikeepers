/* ─────────────────────────────────────────────────────────────────────────
 * KTA Sarma · Book 1 · Listening Companion content
 * This is the ONLY file that changes per book (plus the media/ folder).
 * See ../README.md for every field.
 *
 * Transcripts below are provisional: they use the book's quotes as the
 * likely words on tape. Replace each `transcript` with the real timings
 * once the clip is found (t = seconds from the start of the clip).
 * ───────────────────────────────────────────────────────────────────────── */
window.KK_BOOK = {
  meta: {
    eyebrow: 'Kahani Keepers',
    title: 'K.T. Anantharama Sarma',      // \n = line break
    subtitle: 'An audio-visual\ncompanion to the book',
    note: 'The real voices from the interviews behind the book, brought to life in sound and motion.',
    pageTitle: 'KTA Sarma · An audio-visual companion',
      },

  // The K in the top-right corner goes back to this book's home page (the book and this companion).
  home: { href: '../', logo: '../book/img/k.png', label: 'Kahani Keepers: this book\'s home' },

  // Captions: 'full' writes the whole transcript out in grey and darkens each word as it is
  // spoken; 'line' shows one sentence at a time. A scene can override it with its own `captions`.
  captions: 'full',

  /* Sound. Everything here is optional: leave a key out to use the template default.
   * bed: one is picked at random per visit from this pool (or give one file to fix it).
   * Plain names come from the shared companion/sound/ folder; media/… is this book's folder. */
  sound: {
    bed: 'media/magic.mp3?v=2', // ?v= forces browsers to fetch a replaced file
    bedCrossfade: 60, // loop: the start fades in over the last 60 s
    // bed: ['bed-1.mp3', 'bed-2.mp3', 'bed-3.mp3'],
    levels: { bed: 0.32, duck: 0.7, sfx: 0.5, ambience: 0.35 }, // duck 0.7 = music 30% down under speech
    fade: { duck: 2, back: 2.2 }, // seconds: eases down over 2 s as a voice comes in
    // No sound effects or scene ambience: just the clips over the music.
  },

  theme: {
    paper: '#fbf8f1',
    ink: '#24302a',
    muted: '#6f6a5c',
    band: '#cfac7a',     // chapter band (the book's gold)
    ornament: '#76622c', // vine, tree, frames on paper
    deep: '#1b3a2b',     // the book's forest green
    onDeep: '#e9d6a8',   // text on green
    accent: '#a9822f',   // gold lines, rings
    fontText: 'Cormorant Garamond',
    fontScript: 'Pinyon Script',
  },

  chapters: [
    /* ── PREFACE ─────────────────────────────────────────────────────── */
    {
      id: 'preface',
      label: 'Preface',
      title: 'This is\nthat book',
      intro: 'Before it was a book, it was a drive to college.',
      scenes: [
        {
          type: 'listen',
          piece: 1,
          title: 'Travelling through Darjeeling',
          media: {
            kind: 'audio', type: 'speech', src: 'media/01-darjeeling.mp3', duration: 73.6,
            speaker: 'Narayani', source: 'Interview, 2 Nov 2026', status: 'have',
          },
          stage: { type: 'journey', from: 'Home', to: 'Madras Christian College', distance: '20 km' },
          transcript: [
            { t: 0.0, text: 'And my dad’s factory… he was running a business, and he had a factory, and that was kind of closer to the college that I went to.', w: [0,0.22,0.38,0.84,1.24,1.56,1.8,2.08,2.24,2.48,2.76,2.88,3,3.1,3.36,3.86,4.14,4.38,4.6,5.08,5.78,6.06,6.2,6.56,6.84,6.94,7.14] },
            { t: 7.4, text: 'And he would go by jeep. He had a, you know, the Mahindra Armada, I don’t know if you remember them.', w: [7.4,8.06,8.2,8.34,8.58,8.72,9,9.18,9.3,9.42,9.82,10.02,10.54,11.08,12.06,12.32,12.96,13.02,13.1,13.16,13.36] },
            { t: 13.72, text: 'So he would offer to drop me, and then we would go through a certain route, which would have a lot of these long trees.', w: [13.72,13.9,14.18,14.36,14.6,14.8,15.12,15.38,15.88,16.16,16.56,16.8,17.1,17.36,17.54,17.84,18.78,19.04,19.18,19.4,19.6,19.88,20.1,20.4,21.24] },
            { t: 21.7, text: 'It was like a forest area, like, not really a forest forest area, because that’s not Chennai, you know, right?', w: [21.7,21.96,22.06,22.24,22.36,22.66,22.98,23.34,23.68,24.02,24.44,24.78,25.1,25.36,25.6,25.92,26.08,26.44,26.6,26.76] },
            { t: 26.94, text: 'But it was like a mini forest area. And then they were like, you know, the weather used to be a little cooler around that space.', w: [26.94,27.84,27.98,28.08,28.34,28.42,28.64,29.04,29.36,29.82,30.06,30.26,30.38,30.56,30.78,31.34,31.62,31.98,32.22,32.44,32.52,32.66,32.9,33.56,33.9,34.16] },
            { t: 34.54, text: 'And so my dad used to say,', w: [34.54,35.28,35.44,35.72,35.98,36.24,36.46] },
            { t: 36.6, text: '“This is looking like Darjeeling to me,”', w: [36.6,36.78,36.92,37.24,37.5,38.02,38.3], mark: 'cool', style: 'voice' },
            { t: 38.48, text: 'and things like that, because the road was also like, it would go winding.', w: [38.48,38.76,39.12,39.38,39.52,39.68,39.8,40,40.2,40.44,40.68,40.82,40.96,41.14] },
            { t: 41.54, text: 'And every time we go on the jeep, he would share some anecdote or some story,', w: [41.54,42.32,42.58,42.96,43.16,43.34,43.5,43.6,43.94,44.16,44.32,44.62,44.94,45.56,46.1,46.32] },
            { t: 46.82, text: 'and every day was an experience.', w: [46.82,47.14,47.74,48,48.16,48.34] },
            { t: 48.74, text: 'I used to tell him that one day, maybe, you know, I will write a book about you, and I will tell you about the journey that we are having.', w: [48.74,49.22,49.52,49.72,49.92,50.1,50.26,50.5,50.8,51.16,51.54,51.74,52.04,52.22,52.48,52.62,52.8,53.1,55.1,55.26,55.26,55.26,55.26,55.26,55.26,55.26,55.26,55.36,55.5,55.66] },
            { t: 56.0, text: 'But almost every day for those three years, my dad dropped me at college.', w: [56,56.68,57.12,57.5,57.9,58.22,58.44,58.68,59,59.3,59.58,59.9,60.12,60.28] },
            { t: 60.62, text: 'And every day we would keep talking, conversing.', w: [60.62,61.44,61.9,62.18,62.42,62.56,62.78,63.22] },
            { t: 64.02, text: 'It’s like a solid 45-minute, one-hour ride, okay?', w: [64.02,64.58,64.74,64.9,65.58,66.26,66.94,67.52] },
            { t: 67.92, text: 'So we had like a lot of time, and just the two of us in the vehicle, and we would just discuss everything in life.', w: [67.92,68.38,68.58,68.68,68.84,68.96,69.18,69.32,69.6,69.78,69.96,70.14,70.32,70.5,70.7,70.82,70.92,71.22,71.56,71.68,71.86,72.08,72.4,72.84,73.16] },
          ],
        },
      ],
    },

    /* ── CHAPTER ONE ─────────────────────────────────────────────────── */
    {
      id: 'ch1',
      number: 'One',
      title: 'K stands for\nKalayamputhur',
      intro: 'A storyteller who breaks even his own name into connections.',
      scenes: [
        {
          type: 'listen',
          piece: 2,
          title: 'My Father - My Guard',
          media: {
            kind: 'audio', type: 'speech', src: 'media/02-god-and-guard.mp3', duration: 40.7,
            speaker: 'Anand', source: 'Interview, 18 Sep 2026', status: 'have',
          },
          stage: {
            type: 'frame',
            intro: [ // fills the hexagon until the Guard lines arrive
              { text: 'My father', at: 0.2 },
              { text: 'my hero.', at: 3.2, big: true, write: true },
            ],
            introUntil: 5.8,
            lines: [
              { text: 'My father is my Guard', at: 5.92 },
              { text: 'G-U-A-R-D', at: 7.48, spell: true },
              { text: 'Guard.', at: 9.0, big: true },
              { text: 'My mother is a God', at: 9.88 },
              { text: 'G-O-D', at: 11.1, spell: true },
            ],
          },
          transcript: [
            { t: 0.0, text: 'My father, when I talk about my father, he is my hero.', w: [0,0.34,1.08,1.34,1.46,1.74,2,2.22,3.36,3.36,4.68,4.84] },
            { t: 5.92, text: 'He is my Guard. Guard means G-U-A-R-D, Guard.', w: [5.92,5.94,6.08,6.22,7.06,7.27,7.48,9.24] },
            { t: 9.88, text: 'My mother is a God, a G-O-D.', w: [9.88,9.98,10.24,10.44,10.58,11,11.1] },
            { t: 12.2, text: 'My father was a fearless man, very strong, very straightforward, honest.', w: [12.22,12.44,12.68,12.9,13.12,13.84,15.04,15.26,16.02,16.18,17.32] },
            { t: 18.46, text: 'At the same time, he will be so lovable to friends, even to his subordinates, even with anybody in the department comes and all.', w: [18.46,18.54,18.68,18.9,19.84,19.96,20.22,20.66,21.14,21.92,22.36,23.06,23.34,23.7,24.74,26.02,26.3,26.52,26.88,27.2,27.32,27.72,28.1,28.38] },
            { t: 29.78, text: 'Perfect human being, perfect gentleman.', w: [29.74,29.74,30.72,31.34,31.62] },
            { t: 32.58, text: 'That is my opinion about my father.', w: [32.6,32.8,32.92,33.18,33.52,33.76,34.02] },
            { t: 34.28, text: 'And he still guides me what I should do, and that is how I feel my life is going.', w: [34.26,35.16,35.42,35.74,36.08,36.4,36.6,36.78,37,37.42,38.1,38.24,38.38,38.6,38.78,39.1,39.46,39.76,39.98] },
          ],
        },
      ],
    },

    /* ── CHAPTER TWO ─────────────────────────────────────────────────── */
    // The video for this chapter is still being made: a page that says so holds its place.
    {
      id: 'ch2',
      number: 'Two',
      title: 'The first song',
      intro: 'A song about his youngest sister coming home from school, recorded nowhere but in his heart.',
      scenes: [
        {
          type: 'listen',
          piece: 'first-song',
          title: 'The first song',
          media: {
            kind: 'audio', type: 'speech', src: 'media/02-first-song.mp3', duration: 122.1,
            speaker: 'Anand', source: 'Interview', status: 'have',
          },
          stage: {
            type: 'photo',
            video: 'media/02-first-song.mp4',      // the Zoom recording, cropped to 4:3 (no name tag), played in step with his voice
            poster: 'media/02-first-song-poster.jpg',
            aspect: [4, 3],
            caption: 'Anand recites the poem in Tamil, recorded over Zoom.',
            alt: 'Anand, in a white shirt, talking and reciting to the camera on a video call.',
          },
          transcript: [
            { t: 0.0, text: 'My youngest sister was studying in a school which is just opposite to my house.', w: [0,0.28,0.88,1.84,2.52,2.9,3.12,3.24,3.48,3.72,3.86,4.08,4.52,4.76,4.92] },
            { t: 5.1, text: 'Now she comes after school is over, she comes back home.', w: [5.1,5.44,5.76,6.3,6.98,7.4,7.62,8.0,8.54,8.82,9.1] },
            { t: 9.56, text: 'That is the incident on which I have sung.', w: [9.56,10.02,10.44,10.58,11.04,11.32,11.52,11.72,11.88] },
            { t: 12.18, text: 'That may be the very first song, which is not recorded anywhere, but is recorded in my heart.', w: [12.18,12.42,12.6,12.8,13.06,13.36,13.62,14.06,14.72,14.98,15.3,15.82,16.38,16.94,17.12,17.62,17.9,18.22] },
            { t: 18.56, text: 'Now I’m going to sing that song.', w: [18.56,18.88,19.06,19.18,19.32,19.54,19.74] },
            { t: 25.1, text: '(Anand gets emotional.)', style: 'note', fill: true },   // red pours through it over the silence
            { t: 38.2, text: '♪ Anand recites the poem in Tamil ♪', style: 'music' },
            { t: 62.1, text: 'I don’t know whether you got the meaning.', w: [62.1,62.86,63.62,63.76,63.9,64.08,64.48,64.78] },
            { t: 68.16, text: 'To go home, the school bell is ringing. To go home, to go play with the friends.', w: [68.16,68.36,68.64,69.6,69.66,70.12,70.78,70.94,71.64,71.82,71.94,72.44,72.74,72.9,74.04,78.24,78.5], style: 'voice' },
            { t: 82.24, text: 'My mother, to see me with love, she is waiting at the entrance of the house, for me coming from the school.', w: [82.24,83.0,84.1,84.14,84.56,85.02,85.72,86.74,86.94,87.08,87.48,87.76,88.04,88.54,88.78,88.92,89.26,89.74,89.96,90.26,91.0,91.16], style: 'voice' },
            { t: 95.3, text: 'Every day, she comes and waits at the gate of the house to see me.', w: [95.3,96.14,97.52,97.74,98.0,98.22,98.46,98.72,99.08,99.52,99.74,99.9,100.18,100.6,100.86], style: 'voice' },
            { t: 106.8, text: 'Sweets, she brings, eatable sweets.', w: [106.8,108.1,108.2,109.24,110.26], style: 'voice' },
            { t: 114.08, text: '“Come on, my dear, my baby, just enjoy it, eat it,” like that she gives me in my mouth.', w: [114.08,114.6,115.38,115.5,116.42,116.6,118.26,118.36,118.78,119.42,119.72,120.18,120.4,120.6,120.8,121.06,121.32,121.5,121.68], style: 'voice' },
          ],
        },
      ],
    },

    /* ── CHAPTER THREE ───────────────────────────────────────────────── */
    {
      id: 'ch3',
      number: 'Three',
      title: 'A garland for\nSivaji Ganesan',
      intro: 'Around 1974-75, at a felicitation organised by Novel Creations.',
      scenes: [
        {
          type: 'listen',
          piece: 3,
          title: 'A garland for Sivaji Ganesan',
          media: {
            kind: 'audio', type: 'speech', src: 'media/03-sivaji.mp3', duration: 38.9,
            speaker: 'Anand', source: 'Interview', status: 'have',
          },
          stage: {
            type: 'photo',
            video: 'media/03-sivaji.mp4',          // the photo as a slow layered push-in, made to the clip's length
            poster: 'media/03-sivaji-poster.jpg',
            aspect: [16, 9],
            move: { x: 66, y: 36, far: 0.03, near: 0.24, drift: 2, from: 0.15 },   // the camera move it was made with
            caption: 'Anand garlands the actor Sivaji Ganesan, around 1974-75.',
            alt: 'Anand, in white, lowers a garland of roses over Sivaji Ganesan, whose face is hidden behind the flowers and his raised arm.',
            focus: [67, 39], focusZ: 0.76,         // the hidden face
            petals: 'garland', petalsFrom: [70, 27],
          },
          transcript: [
            { t: 0.0, text: 'We were running a drama troupe called Novel Creations.', w: [0,0.48,0.66,1.02,1.8,2.28,2.66,3.02,3.5] },
            { t: 5.24, text: 'Novel Creations was actually started by one S.R. Chander,', w: [5.24,5.4,5.9,6.2,6.7,7.42,7.94,8.3,9.5] },
            { t: 9.8, text: 'and actually he was interested in getting closer to Sivaji Ganesan.', w: [9.8,10.68,11.72,11.96,12.18,12.6,12.84,13.12,13.7,14.12,14.6] },
            { t: 15.74, text: 'So he has arranged this meeting, and he wanted to felicitate Sivaji Ganesan in one of the functions.', w: [15.74,15.94,16.18,16.36,16.7,17.04,17.4,17.72,17.94,18.16,18.4,19.44,20.04,20.92,21.24,21.44,21.58,21.96] },
            { t: 22.78, text: 'Sivaji Ganesan presided over there.', w: [22.78,23.1,23.5,23.84,24.18], mark: 'sivaji' },
            { t: 24.78, text: 'I was asked to garland him.', w: [24.78,24.98,25.18,25.42,25.68,26.0], mark: 'garland' },
            { t: 26.3, text: 'My friend S.R. Chander just announced, with all enthusiasm,', w: [26.3,26.62,26.98,27.44,27.84,28.32,28.68,28.96,29.36] },
            { t: 31.34, text: '“I am having around 500-600 of my followers with me, and we as a whole will join Sivaji Ganesan.”', w: [31.34,31.36,31.46,31.7,31.96,32.7,33.06,33.28,33.76,34.16,34.48,34.96,35.22,35.4,35.52,35.76,36.0,36.32,37.0] },
            { t: 37.34, text: 'We are all happy about it.', w: [37.34,37.44,37.5,37.66,38.02,38.32], mark: 'missed' },
          ],
        },
      ],
    },

    /* ── Stand-ins from the first draft (hidden): the cheetah and the songs, kept for later ── */
    {
      id: 'standin-cheetah',
      draft: true, // stand-in audio: hidden until the real clip is in
      number: 'Two',
      title: 'The Siruthai and\nthe Kavacham',
      intro: 'Cheyyur, 1947. A cheetah in the rice fields, and a sub-inspector who did not run.',
      scenes: [
        {
          type: 'listen',
          piece: 3,
          title: 'The cheetah at Cheyyur',
          media: {
            kind: 'audio', type: 'speech', src: 'media/03-cheetah.mp3', duration: 28.4,
            speaker: 'Anand', source: 'Interview', status: 'check',
          },
          stage: {
            type: 'claws',
            year: '1947',
            document: 'She flew at my head with a hideous yell, flaming eyes, and jaws and claws extended…',
            documentBy: 'From Thyagaraja’s own written account',
            slashAt: 1, // transcript cue index that triggers the claw marks
          },
          cards: [
            { kicker: 'Sembulivaram, January 1947', heading: 'A cheetah in the paddy fields',
              body: ['A village watchman came for Sub-Inspector Thyagaraja: a cheetah had strayed in from the scrub and attacked five people by noon.'] },
            { kicker: 'Two thousand onlookers', heading: 'Then everyone ran',
              body: ['He had a revolver and five constables with muskets. When the animal rose from the grass, the constables vanished.'] },
            { kicker: 'In his own words', heading: 'His father wrote it down',
              body: ['Thyagaraja wrote the fight down himself, and Anand put it in a book about his parents. Here, Anand tells it from memory.'] },
          ],
          transcript: [
            { t: 0.5, text: 'The moment it stood up, all of them vanished!' },
            { t: 4.55, text: 'They ran away. My father was now alone.' },
            { t: 8.58, text: 'If he ran, he would be the first one to be attacked.' },
            { t: 13.35, text: '[ So Thyagaraja stood his ground, and fought. ]', style: 'note' },
            { t: 17.25, text: 'He lost all his blood, and it lost all its energy, so it went away.' },
            { t: 23.66, text: 'The moment it went away, my father fell down.' },
          ],
        },
        {
          type: 'accordion',
          kicker: 'A few months earlier',
          heading: 'The kavacham',
          body: [
            'At the Anjaneyar temple near Chengalpattu, Thyagaraja noticed that Hanuman’s silver armour stopped at the shoulders. The temple couldn’t afford the arms, so he paid for them.',
            'Then, in a paddy field near Cheyyur, he held up his own two arms against the cheetah, and lived.',
          ],
          quote: '“The same hands protected him.”',
          quoteBy: 'Anand',
        },
      ],
    },

    {
      id: 'standin-songs',
      draft: true, // stand-in audio: hidden until the real clip is in
      number: 'Three',
      title: 'Songs recorded\nin my heart',
      intro: 'Kamalambal wrote forty or fifty songs. Some survive on tape, some in a book, and one only in her son.',
      scenes: [
        {
          type: 'listen',
          piece: 4,
          title: 'Mani adikidhu',
          media: {
            kind: 'audio', type: 'music', src: 'media/04-mani-adikidhu.mp3', duration: 43.0,
            speaker: 'Anand sings', source: 'Interview', status: 'check',
          },
          stage: {
            type: 'lyrics',
            captions: false, // the stage shows the words itself
            lines: [
              { ta: 'Mani adikidhu, mani adikidhu, veedu sellave', en: 'The bell is ringing, the bell is ringing, it’s time to go home' },
              { ta: 'Maalai neram koodi vilaiyaadi magizhave', en: 'time to play with friends in the evening' },
              { ta: 'Amma veetil enakkaana aaval kondume', en: 'Amma, longing for me,' },
              { ta: 'Summa dhinamum theruvil vandhu kaathu nirkiraal', en: 'comes out to the street every day to wait.' },
              { ta: 'Iniya pandam kanivudane kondu vandhume', en: 'She brings something sweet,' },
              { ta: '“Indhaa kanne, thinnu” endru enakku tharugiraal', en: 'and puts it in my mouth: “Here, my darling, eat.”' },
              { quote: 'It is not recorded anywhere. But it is recorded in my heart.', by: 'Anand' },
            ],
          },
          cards: [
            { kicker: 'Her very first song', heading: 'A school bell and a mother at the gate',
              body: ['His youngest sister, Revathi, walking home from the school across the road. Kamalambal, waiting with something sweet. She turned the moment into her first composition.'] },
            { kicker: 'Seventy years on', heading: 'Sung without a pause',
              body: ['Nobody ever recorded it. Her son still sings every word without stopping to search for one.'] },
          ],
          transcript: [
            { t: 2.2, text: 'Mani adikidhu, mani adikidhu, veedu sellave' },
            { t: 8.78, text: 'Maalai neram koodi vilaiyaadi magizhave' },
            { t: 13.6, text: 'Amma veetil enakkaana aaval kondume' },
            { t: 18.41, text: 'Summa dhinamum theruvil vandhu kaathu nirkiraal' },
            { t: 23.83, text: 'Iniya pandam kanivudane kondu vandhume' },
            { t: 28.97, text: '“Indhaa kanne, thinnu” endru enakku tharugiraal' },
            { t: 34.98, text: 'It is not recorded anywhere. But it is recorded in my heart.' },
          ],
        },
        {
          type: 'listen',
          piece: 5,
          title: 'Muruga is in Sharma’s house',
          media: {
            kind: 'audio', type: 'mixed', src: 'media/05-tuesday-bhajan.mp3', duration: 47.2,
            speaker: 'The family', source: 'Tuesday bhajan recording', status: 'have',
          },
          stage: {
            type: 'comma',
            counter: { from: 1956, to: 1967, count: 572, label: 'Tuesdays, 6 to 7 pm' },
            quote: 'Anbe vazhavu.',
            quoteSub: 'Life is only where there is anbu.',
            quoteAt: 2, // cue index from which the quote lights up
          },
          cards: [
            { kicker: '1956 to 1967', heading: 'Every Tuesday, all seven of them',
              body: ['Five children and their parents sat down for an hour of Thiruppugazh, the hymns to Murugan. Nobody was excused, and nobody ate until the aarti was done.'] },
            { kicker: 'R.A. Puram', heading: 'The neighbourhood knew',
              body: ['On Tuesday evenings the word went round the street: today is Tuesday, Muruga is in Sharma’s house.'] },
            { kicker: 'Still, every week', heading: 'Anand plays it on Tuesdays',
              body: ['He kept a recording of the bhajan. After it, listen to him explain the first line, word by word.'] },
          ],
          transcript: [
            { t: 0.3, text: '♪ Thiruppugazh, the family bhajan ♪', style: 'music' },
            { t: 25.77, text: 'The first song was always the same.' },
            { t: 29.35, text: 'Anbe vazhavu. Life is only where there is anbu.' },
            { t: 35.11, text: 'But anbu is not equal to love.' },
            { t: 38.77, text: 'Love is a part of anbu, affection is a part of anbu, respect is a part of anbu.' },
          ],
        },
        {
          type: 'listen',
          piece: 6,
          title: 'Kamalambal’s voice',
          media: {
            kind: 'audio', type: 'mixed', src: 'media/06-kamalambal-1982.mp3', duration: 49.7,
            speaker: 'Kamalambal', source: '1982 cassettes', status: 'have',
          },
          stage: {
            type: 'cassette',
            tapes: [
              { label: 'Amma', sub: 'Mysore · 1982 · Side A' },
              { label: 'Amma', sub: 'Mysore · 1982 · Tape 2' },
            ],
            flower: true,
          },
          cards: [
            { kicker: 'Badrinath', heading: 'A flower fell from the deity',
              body: ['On pilgrimage in the Himalayas she sang her song to Adi Sankara. The man behind her fell at her feet. He was the veena maestro S. Balachander.'] },
            { kicker: 'Mysore, 1982', heading: 'Two cassette tapes',
              body: ['Anand recorded his mother singing on two tapes. They live on his computer now, and they are the only place to hear her voice.'] },
          ],
          transcript: [
            { t: 0.3, text: '♪ Kamalambal sings, 1982 ♪', style: 'music' },
            { t: 38.8, text: '“What a beautiful, meaningful, unimaginable voice.”', style: 'note' },
            { t: 43.93, text: 'I made a mistake of not recording a lot more of her songs.' },
          ],
        },
      ],
    },
  ],

  closing: {
    heading: 'To be continued',
    body: 'More chapters are on the way.',
    credit: 'A Kahani Keepers book',
  },
};
