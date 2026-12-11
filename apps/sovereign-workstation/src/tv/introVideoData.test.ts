import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BROADCAST_CHANNELS,
  INTRO_SLIDES,
  INTRO_TOTAL_DURATION_SEC,
  clampIntroTime,
  formatRetroTimecode,
  getActiveIntroChapter,
  getBroadcastChannelDeck,
  getBroadcastSegment,
  getIntroSlideAtTime,
  getSlideStartTime,
  stepBroadcastSegmentIndex,
  stepIntroChapter,
  stepIntroSlideTime,
} from './introVideoData';

import { normalizeForSpeech } from './ioController';

test('intro video defines all 9 Architectural Vectors slides with updated narration and on-screen copy', () => {
  assert.equal(INTRO_SLIDES.length, 9);
  assert.equal(INTRO_SLIDES[0].title, 'The Story of the New Internet');
  assert.equal(INTRO_SLIDES[0].onScreenText, 'How to build your own internet.');
  assert.ok(
    INTRO_SLIDES[0].narration.startsWith('Today we share a story about how the internet works'),
  );
  assert.equal(INTRO_SLIDES[1].onScreenText, 'Math is the universal language.');
  assert.ok(
    INTRO_SLIDES[1].narration.endsWith(
      'So, we start by typing our instructions in math on a special kind of document.',
    ),
  );
  assert.equal(INTRO_SLIDES[2].title, 'Architectural Vectors (.av) Documents.');
  assert.equal(INTRO_SLIDES[2].onScreenText, 'Architectural Vectors (.av) Documents.');
  assert.equal(
    INTRO_SLIDES[2].narration,
    "Think of it like a typewriter that types pure math onto a mechanical blueprint. This paper doesn't just have words on it—the calculator is built into the paper.",
  );
  assert.equal(INTRO_SLIDES[3].title, 'Step 3 — The Security Envelope');
  assert.equal(INTRO_SLIDES[3].onScreenText, 'The document comes alive.');
  assert.equal(
    INTRO_SLIDES[3].narration,
    'The security envelope holds a stack of documents inside it. The content_hash is like a wax seal across the flap. If anyone tries to change a single word on a single document, the seal breaks.',
  );
  assert.equal(INTRO_SLIDES[4].title, 'The Safety Badge');
  assert.equal(INTRO_SLIDES[4].onScreenText, 'It brings its own safety badge.');
  assert.equal(INTRO_SLIDES[5].onScreenText, 'No more renting.');
  assert.equal(INTRO_SLIDES[6].onScreenText, 'Every move makes a receipt.');
  assert.equal(INTRO_SLIDES[7].onScreenText, "Share when you're ready.");
  assert.equal(
    INTRO_SLIDES[7].narration,
    'All your data stays on your device. It leaves only when you explicitly produce a signed .av artifact and hand it over—when, how, and to whom you choose. You can also export a specific receipt as a verifiable proof for anyone to inspect, without ever connecting the data-bank itself to a remote ledger.',
  );
  assert.equal(INTRO_SLIDES[8].onScreenText, 'The internet belongs to you!');
  assert.equal(
    INTRO_SLIDES[8].narration,
    'Everything you just saw is accessible in this workstation. Press the lock button to setup your crypt, create your own AV document and start taking full control of your data. No permission needed, the internet belongs to you.',
  );

  // Verify no slide uses "polyglot" terminology anymore, and Security Envelope / content_hash wax seal appear only on Slide 4
  const envelopeSlides = INTRO_SLIDES.filter((s) => /security envelope|content_hash|wax seal/i.test(s.narration));
  assert.equal(envelopeSlides.length, 1);
  assert.equal(envelopeSlides[0].slideNumber, 4);
  for (const slide of INTRO_SLIDES) {
    assert.equal(/polyglot/i.test(slide.title), false);
    assert.equal(/polyglot/i.test(slide.narration), false);
    assert.equal(/polyglot/i.test(slide.onScreenText), false);
  }

  // Speech synthesizer normalizer prevents browser TTS from expanding .av / A V as "avenue" and formats content_hash
  assert.equal(
    normalizeForSpeech('called an A V document and .av document for ΛV with content_hash'),
    'called an A-V document and A-V document for A-V with content hash',
  );

  // Every slide has contiguous start/end times and non-empty narration
  let prevEnd = 0;
  for (const slide of INTRO_SLIDES) {
    assert.equal(slide.startTimeSec, prevEnd);
    assert.ok(slide.durationSec > 0);
    assert.equal(slide.endTimeSec, prevEnd + slide.durationSec);
    assert.ok(slide.narration.length > 40);
    prevEnd = slide.endTimeSec;
  }
  assert.equal(prevEnd, INTRO_TOTAL_DURATION_SEC);
});

test('all 7 default-view CRT broadcast channels (0 Down Welcome Intro + Positions 1 to 6) define contiguous slides and narration', () => {
  assert.equal(DEFAULT_BROADCAST_CHANNELS.length, 7);
  assert.deepEqual(
    DEFAULT_BROADCAST_CHANNELS.map((c) => c.shortName),
    [
      'WELCOME INTRO',
      'DOCUMENT LIBRARY',
      'INTERNET BROWSER',
      'OPEN CHANNEL 03',
      'OPEN CHANNEL 04',
      'OPEN CHANNEL 05',
      'CONTACT & COMMUNITY',
    ],
  );
  // Position 0 Welcome Intro defines 3 broadcast segments: Intro (9 scenes), Device Features (2 scenes), Orientation & Onboarding (2 scenes)
  const welcomeDeck = getBroadcastChannelDeck(0);
  assert.equal(welcomeDeck.segments.length, 3);
  assert.deepEqual(
    welcomeDeck.segments.map((s) => s.slotCode),
    ['SEG 01', 'SEG 02', 'SEG 03'],
  );
  assert.equal(getBroadcastSegment(0, 0).slides.length, 9);
  assert.equal(getBroadcastSegment(0, 1).slides.length, 2);
  assert.equal(getBroadcastSegment(0, 2).slides.length, 2);
  assert.equal(stepBroadcastSegmentIndex(0, 0, 1), 1);
  assert.equal(stepBroadcastSegmentIndex(0, 1, 1), 2);
  assert.equal(stepBroadcastSegmentIndex(0, 2, 1), 0);
  assert.equal(stepBroadcastSegmentIndex(0, 0, -1), 2);
  assert.equal(getBroadcastChannelDeck(6).segments.length, 2);
  assert.equal(stepBroadcastSegmentIndex(6, 0, 1), 1);
  assert.equal(stepBroadcastSegmentIndex(6, 1, -1), 0);

  // Position 1 Document Library has 6 (.av) document blueprint chapters controlled by the Right Knob
  assert.equal(getBroadcastChannelDeck(1).slides.length, 6);

  for (let ch = 0; ch < DEFAULT_BROADCAST_CHANNELS.length; ch++) {
    const deck = getBroadcastChannelDeck(ch);
    assert.equal(deck.channelIndex, ch);
    assert.ok(deck.slides.length >= 4);
    let prevEnd = 0;
    for (const slide of deck.slides) {
      assert.equal(slide.startTimeSec, prevEnd);
      assert.ok(slide.durationSec > 0);
      assert.equal(slide.endTimeSec, prevEnd + slide.durationSec);
      assert.ok(slide.narration.length > 30);
      prevEnd = slide.endTimeSec;
    }
    assert.equal(prevEnd, deck.totalDurationSec);
  }
});

test('timeline lookup, clamping, hard chapter stepping (with intro as chapter 0), and retro timecode formatting are deterministic', () => {
  assert.equal(clampIntroTime(-5), 0);
  assert.equal(clampIntroTime(Number.NaN), 0);
  assert.equal(clampIntroTime(9999), INTRO_TOTAL_DURATION_SEC);

  const startSnap = getIntroSlideAtTime(0);
  assert.equal(startSnap.slideIndex, 0);
  assert.equal(startSnap.slideProgress, 0);
  assert.equal(startSnap.isComplete, false);

  const slide5Start = getSlideStartTime(4);
  const slide5Snap = getIntroSlideAtTime(slide5Start + 2);
  assert.equal(slide5Snap.slideIndex, 4);
  assert.equal(slide5Snap.slide.visualKind, 'shield');
  assert.ok(slide5Snap.slideProgress > 0.1 && slide5Snap.slideProgress < 0.3);

  // Hard chapter stepping: forward (>>|) and reverse (|<<) always jump to next/previous chapter regardless of elapsed seconds
  assert.equal(stepIntroSlideTime(slide5Start + 2, 1), getSlideStartTime(5));
  assert.equal(stepIntroSlideTime(slide5Start + 8, -1), getSlideStartTime(3));
  assert.equal(stepIntroSlideTime(slide5Start + 0.4, -1), getSlideStartTime(3));

  // Chapter 0 is the Intro Welcome Screen (!hasStarted)
  assert.equal(getActiveIntroChapter(false, 0), 0);
  assert.equal(getActiveIntroChapter(true, 0), 1);
  assert.deepEqual(stepIntroChapter(false, 0, 1), {
    chapter: 1,
    hasStarted: true,
    timeSec: 0,
  });
  // Pressing |<< on Chapter 1 returns hard to Chapter 0 (Intro Welcome Screen)
  assert.deepEqual(stepIntroChapter(true, 9, -1), {
    chapter: 0,
    hasStarted: false,
    timeSec: 0,
  });
  // Pressing |<< on Chapter 5 (slideIndex 4) steps hard to Chapter 4 (slideIndex 3)
  assert.deepEqual(stepIntroChapter(true, slide5Start + 10, -1), {
    chapter: 4,
    hasStarted: true,
    timeSec: getSlideStartTime(3),
  });

  const endSnap = getIntroSlideAtTime(INTRO_TOTAL_DURATION_SEC);
  assert.equal(endSnap.slideIndex, 8);
  assert.equal(endSnap.isComplete, true);

  assert.equal(formatRetroTimecode(0), '00:00:00');
  assert.equal(formatRetroTimecode(65.5), '01:05:15');
});

import {
  BUILTIN_EPUB_BOOKS,
  BUILTIN_EPUB_CHANNELS,
  CHANNEL_APP_PRESETS,
  buildEpubChannelGuideGrid,
  buildEpubChannelGuideRows,
  buildLinkedChannelApp,
  createCustomEpubChannel,
  getAllEpubChannels,
  parseEpubFileToBookRecord,
} from './epubLibraryStore';

test('Document Library EPUB Channel Guide defines genre taxonomy channels (CH 100-111+), including Intro/Orientation/Onboarding (CH 100) and Policies & About (CH 111), horizontal segment slots, unlimited custom channels, linked apps (e.g. Pluto TV), and local .epub parser', async () => {
  assert.equal(BUILTIN_EPUB_CHANNELS.length, 12);
  assert.deepEqual(
    BUILTIN_EPUB_CHANNELS.map((c) => c.callSign),
    [
      'CH 100',
      'CH 101',
      'CH 102',
      'CH 103',
      'CH 104',
      'CH 105',
      'CH 106',
      'CH 107',
      'CH 108',
      'CH 109',
      'CH 110',
      'CH 111',
    ],
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some(
      (c) => c.id === 'ch-intro-onboarding' && /Intro, Orientation & Onboarding/i.test(c.name),
    ),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Workstation Systems & Components/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Computer Development/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Civic Infrastructure/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /History of the Liberation Movement/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Personal Reading Library/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Science/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Health/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Finance/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some((c) => /Legal/i.test(c.name)),
  );
  assert.ok(
    BUILTIN_EPUB_CHANNELS.some(
      (c) => c.id === 'ch-policies-about' && /Policies, Legal & About/i.test(c.name),
    ),
  );

  // Verify CH 100 contains the Intro, split 2-scene Device Features guide, and split 2-scene Orientation & Onboarding segments
  const introChannelBooks = BUILTIN_EPUB_BOOKS.filter(
    (b) => b.channelId === 'ch-intro-onboarding',
  );
  assert.deepEqual(
    introChannelBooks.map((b) => b.id),
    ['epub-intro-story', 'epub-device-features', 'epub-orientation-onboarding'],
  );
  for (const book of introChannelBooks) {
    assert.equal(book.chapters.length, 2);
  }

  // Verify all 4 relocated volumes (Privacy, Terms & Conditions, Disclaimer, About ΛV-PRIME) live in CH 111
  const policiesBooks = BUILTIN_EPUB_BOOKS.filter((b) => b.channelId === 'ch-policies-about');
  assert.deepEqual(
    policiesBooks.map((b) => b.id),
    ['epub-privacy-policy', 'epub-terms-of-service', 'epub-disclaimer', 'epub-about-us'],
  );

  for (const book of BUILTIN_EPUB_BOOKS) {
    assert.ok(book.epubFileName.endsWith('.epub'));
    assert.ok(book.chapters.length >= 1);
  }

  // Every built-in channel in the 2D Channel Guide grid has multiple horizontal segment slots (SEG 01, SEG 02, ...)
  const defaultGrid = buildEpubChannelGuideGrid([], []);
  assert.equal(defaultGrid.length, 12);
  assert.equal(defaultGrid[0].channel.id, 'ch-intro-onboarding');
  assert.equal(defaultGrid[0].segments.length, 6);
  assert.deepEqual(
    defaultGrid[0].segments.map((s) => s.slotCode),
    ['SEG 01', 'SEG 02', 'SEG 03', 'SEG 04', 'SEG 05', 'SEG 06'],
  );
  for (const channelRow of defaultGrid) {
    assert.ok(
      channelRow.segments.length >= 2,
      `Expected ${channelRow.channel.callSign} to have at least 2 horizontal segments`,
    );
    assert.equal(channelRow.segments[0].slotCode, 'SEG 01');
    assert.equal(channelRow.segments[1].slotCode, 'SEG 02');
  }

  // Unlimited custom genre channel creation (CH 112+)
  const customCh = createCustomEpubChannel([], {
    name: 'Ecological Mesh & Solar Commons',
    description: 'Cooperative microgrids and packet radio handbooks',
    taxonomyPath: 'Solar · Mesh',
  });
  assert.equal(customCh.callSign, 'CH 112');

  // Parse an uploaded .epub / text volume into a multi-chapter EpubBookRecord
  const sampleFile = new File(
    [
      '# Chapter 1: Sovereign Hardware Bus\n\nThe workstation relies on deterministic rotary encoders and local keys.\n\n# Chapter 2: Public Commons Routing\n\nCivic infrastructure belongs to the neighborhood mesh.',
    ],
    'civic-mesh-handbook.epub',
    { type: 'application/epub+zip' },
  );
  const parsedBook = await parseEpubFileToBookRecord(sampleFile, {
    channelId: customCh.id,
    overrideTitle: 'Civic Mesh Handbook',
    overrideAuthor: 'Commons Engineering Guild',
  });
  assert.equal(parsedBook.epubFileName, 'civic-mesh-handbook.epub');
  assert.equal(parsedBook.title, 'Civic Mesh Handbook');
  assert.equal(parsedBook.channelId, customCh.id);
  assert.ok(parsedBook.chapters.length >= 1);

  const allChannels = getAllEpubChannels([customCh]);
  assert.equal(allChannels.length, 13);
  const rows = buildEpubChannelGuideRows([customCh], [parsedBook]);
  assert.equal(rows.length, BUILTIN_EPUB_BOOKS.length + 1);
  assert.equal(rows[rows.length - 1].book.id, parsedBook.id);
  assert.equal(rows[rows.length - 1].channel.callSign, 'CH 112');

  const customGrid = buildEpubChannelGuideGrid([customCh], [parsedBook]);
  assert.equal(customGrid.length, 13);
  assert.equal(customGrid[12].channel.callSign, 'CH 112');
  assert.equal(customGrid[12].segments[0].book.id, parsedBook.id);

  // Create a custom channel linked to Pluto TV (CH 113) and link an existing channel to Pluto TV
  assert.ok(CHANNEL_APP_PRESETS.some((p) => p.id === 'app-pluto-tv' && p.name === 'Pluto TV'));
  const plutoApp = buildLinkedChannelApp({ presetId: 'app-pluto-tv' });
  assert.ok(plutoApp);
  assert.equal(plutoApp?.name, 'Pluto TV');
  assert.equal(plutoApp?.url, 'https://pluto.tv/us/live-tv');
  assert.equal(plutoApp?.segments.length, 3);

  const plutoChannel = createCustomEpubChannel([customCh], {
    name: 'Pluto TV Live Network',
    description: 'Live FAST TV streams linked in the CRT Channel Guide',
    taxonomyPath: 'Pluto TV · Live Stream',
    linkedApp: plutoApp,
  });
  assert.equal(plutoChannel.callSign, 'CH 113');
  assert.equal(plutoChannel.linkedApp?.name, 'Pluto TV');

  const gridWithPluto = buildEpubChannelGuideGrid(
    [customCh, plutoChannel],
    [parsedBook],
    { 'ch-science': plutoApp! },
  );
  assert.equal(gridWithPluto.length, 14);
  const plutoRow = gridWithPluto[13];
  assert.equal(plutoRow.channel.callSign, 'CH 113');
  assert.equal(plutoRow.channel.linkedApp?.name, 'Pluto TV');
  assert.equal(plutoRow.segments.length, 3);
  assert.equal(plutoRow.segments[0].slotCode, 'SEG 01');
  assert.equal(plutoRow.segments[0].linkedApp?.name, 'Pluto TV');
  assert.ok(/pluto\.tv/i.test(plutoRow.segments[0].appStreamUrl ?? ''));

  const scienceRow = gridWithPluto.find((r) => r.channel.id === 'ch-science');
  assert.ok(scienceRow);
  assert.equal(scienceRow?.channel.linkedApp?.name, 'Pluto TV');
  assert.equal(scienceRow?.segments[0].linkedApp?.name, 'Pluto TV');
});


