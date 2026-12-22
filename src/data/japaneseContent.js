/**
 * True Zero-Japanese Beginner Curriculum for KotoSky:
 * - Ultra-short 1–3 word everyday phrases
 * - 3-word Warm-Up Card (with literal word-by-word glosses) before every Main Scenario
 * - 4 super-friendly turns per Main Scenario (3 choices + 1 easy 2–3 tile builder)
 * - 3-prompt Bonus Drills using the same Day-1 simplicity
 */

export const PHRASES = [
  // --- Matcha Café (First Words) ---
  {
    id: 'p_konnichiwa',
    islandId: 'cafe',
    category: 'Greeting',
    jp: {
      romaji: 'Konnichiwa!',
      kana: 'こんにちは！',
      kanji: 'こんにちは！',
      furigana: [{ text: 'こんにちは！' }],
      en: 'Hello!',
    },
    grammarNote: 'Your friendly all-day Japanese hello. Pronounced "kon-nee-chee-wah".',
  },
  {
    id: 'p_matcha_kudasai',
    islandId: 'cafe',
    category: 'Ordering',
    jp: {
      romaji: 'Matcha, kudasai.',
      kana: 'まっちゃ、ください。',
      kanji: '抹茶、ください。',
      furigana: [{ text: '抹茶', rt: 'まっちゃ' }, { text: '、ください。' }],
      en: 'Matcha, please.',
    },
    grammarNote: 'Say any item + "kudasai" ("please give me") to order politely!',
  },
  {
    id: 'p_oishii',
    islandId: 'cafe',
    category: 'Reaction',
    jp: {
      romaji: 'Oishii!',
      kana: 'おいしい！',
      kanji: '美味しい！',
      furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
      en: 'Delicious!',
    },
    grammarNote: 'One cheerful word to compliment any drink or meal in Japan.',
  },
  {
    id: 'p_arigatou',
    islandId: 'cafe',
    category: 'Politeness',
    jp: {
      romaji: 'Arigatou!',
      kana: 'ありがとう！',
      kanji: 'ありがとう！',
      furigana: [{ text: 'ありがとう！' }],
      en: 'Thank you!',
    },
    grammarNote: 'Say "Arigatou!" to friends, or "Arigatou gozaimasu" to be extra polite.',
  },
  {
    id: 'p_mizu_kudasai',
    islandId: 'cafe',
    category: 'Ordering',
    jp: {
      romaji: 'Mizu, kudasai.',
      kana: 'みず、ください。',
      kanji: '水、ください。',
      furigana: [{ text: '水', rt: 'みず' }, { text: '、ください。' }],
      en: 'Water, please.',
    },
    grammarNote: '"Mizu" means water. Pair it with "kudasai" anytime!',
  },
  {
    id: 'p_hai',
    islandId: 'cafe',
    category: 'Basics',
    jp: {
      romaji: 'Hai!',
      kana: 'はい！',
      kanji: 'はい！',
      furigana: [{ text: 'はい！' }],
      en: 'Yes!',
    },
    grammarNote: 'Simple, polite "yes" (and "iie" means "no").',
  },

  // --- Local Market (Shopping) ---
  {
    id: 'p_sumimasen',
    islandId: 'market',
    category: 'Getting Attention',
    jp: {
      romaji: 'Sumimasen!',
      kana: 'すみません！',
      kanji: 'すみません！',
      furigana: [{ text: 'すみません！' }],
      en: 'Excuse me!',
    },
    grammarNote: 'Magic travel word: use it to get a shopkeeper’s attention politely.',
  },
  {
    id: 'p_ikura',
    islandId: 'market',
    category: 'Shopping',
    jp: {
      romaji: 'Ikura desu ka?',
      kana: 'いくら ですか？',
      kanji: 'いくらですか？',
      furigana: [{ text: 'いくらですか？' }],
      en: 'How much is it?',
    },
    grammarNote: '"Ikura" = how much, "desu ka?" = is it?',
  },
  {
    id: 'p_kore_kudasai',
    islandId: 'market',
    category: 'Shopping',
    jp: {
      romaji: 'Kore, kudasai.',
      kana: 'これ、ください。',
      kanji: 'これ、ください。',
      furigana: [{ text: 'これ、ください。' }],
      en: 'This one, please.',
    },
    grammarNote: 'Point to anything and say "Kore, kudasai" ("This one, please")!',
  },
  {
    id: 'p_hitotsu',
    islandId: 'market',
    category: 'Counting',
    jp: {
      romaji: 'Hitotsu, kudasai.',
      kana: 'ひとつ、ください。',
      kanji: '一つ、ください。',
      furigana: [{ text: '一つ', rt: 'ひとつ' }, { text: '、ください。' }],
      en: 'One, please.',
    },
    grammarNote: 'Easy general counters: hitotsu (1), futatsu (2), mittsu (3).',
  },
  {
    id: 'p_futatsu',
    islandId: 'market',
    category: 'Counting',
    jp: {
      romaji: 'Futatsu, kudasai.',
      kana: 'ふたつ、ください。',
      kanji: '二つ、ください。',
      furigana: [{ text: '二つ', rt: 'ふたつ' }, { text: '、ください。' }],
      en: 'Two, please.',
    },
    grammarNote: '"Futatsu" works for two apples, two fans, or two drinks!',
  },
  {
    id: 'p_mittsu',
    islandId: 'market',
    category: 'Counting',
    jp: {
      romaji: 'Mittsu, kudasai.',
      kana: 'みっつ、ください。',
      kanji: '三つ、ください。',
      furigana: [{ text: '三つ', rt: 'みっつ' }, { text: '、ください。' }],
      en: 'Three, please.',
    },
    grammarNote: '"Mittsu" means three items.',
  },

  // --- Sky Station (Travel & Directions) ---
  {
    id: 'p_kippu_kudasai',
    islandId: 'station',
    category: 'Tickets',
    jp: {
      romaji: 'Kippu, kudasai.',
      kana: 'きっぷ、ください。',
      kanji: '切符、ください。',
      furigana: [{ text: '切符', rt: 'きっぷ' }, { text: '、ください。' }],
      en: 'A ticket, please.',
    },
    grammarNote: '"Kippu" = train ticket + "kudasai" = please.',
  },
  {
    id: 'p_eki_doko',
    islandId: 'station',
    category: 'Directions',
    jp: {
      romaji: 'Eki wa doko?',
      kana: 'えきは どこ？',
      kanji: '駅はどこ？',
      furigana: [{ text: '駅', rt: 'えき' }, { text: 'はどこ？' }],
      en: 'Where is the station?',
    },
    grammarNote: '[Place] + "wa doko?" asks where anything is! Add "desu ka" to make it extra polite.',
  },
  {
    id: 'p_migi',
    islandId: 'station',
    category: 'Directions',
    jp: {
      romaji: 'Migi',
      kana: 'みぎ',
      kanji: '右',
      furigana: [{ text: '右', rt: 'みぎ' }],
      en: 'Right',
    },
    grammarNote: 'Memory trick: "migi" has "ig" just like "r-ig-ht"!',
  },
  {
    id: 'p_hidari',
    islandId: 'station',
    category: 'Directions',
    jp: {
      romaji: 'Hidari',
      kana: 'ひだり',
      kanji: '左',
      furigana: [{ text: '左', rt: 'ひだり' }],
      en: 'Left',
    },
    grammarNote: '"Hidari" means left.',
  },
  {
    id: 'p_massugu',
    islandId: 'station',
    category: 'Directions',
    jp: {
      romaji: 'Massugu',
      kana: 'まっすぐ',
      kanji: '真っ直ぐ',
      furigana: [{ text: '真', rt: 'ま' }, { text: 'っ' }, { text: '直', rt: 'す' }, { text: 'ぐ' }],
      en: 'Straight ahead',
    },
    grammarNote: 'Use "Massugu" when walking straight forward.',
  },
];

export const PHRASE_BY_ID = Object.fromEntries(PHRASES.map((p) => [p.id, p]));

export function getGuideHanaMessage(totalStars) {
  if (totalStars === 0) {
    return {
      jp: {
        romaji: 'Konnichiwa! Let’s visit Matcha Café!',
        kana: 'こんにちは！ まっちゃ カフェへ いきましょう！',
        kanji: 'こんにちは！抹茶カフェへ行きましょう！',
        furigana: [
          { text: 'こんにちは！' },
          { text: '抹茶', rt: 'まっちゃ' },
          { text: 'カフェへ' },
          { text: '行', rt: 'い' },
          { text: 'きましょう！' },
        ],
        en: 'Hello! Cross the canal footbridge to Matcha Café to learn your first 3 Japanese phrases—and earn Stars to grow our town!',
      },
      ctaLabel: 'Walk to Matcha Café →',
      ctaIslandId: 'cafe',
    };
  }
  if (totalStars < 2) {
    return {
      jp: {
        romaji: 'Nice job! 1 more ★ grows Shotengai Market!',
        kana: 'すごい！ あと ほし ひとつ で しょうてんがい！',
        kanji: 'すごい！あと星一つで商店街！',
        furigana: [{ text: 'すごい！あと' }, { text: '星一つ', rt: 'ほしひとつ' }, { text: 'で' }, { text: '商店街', rt: 'しょうてんがい' }, { text: '！' }],
        en: 'Earn 1 more Star at Matcha Café (try the Quick Bonus Drill) to build Shotengai Market on the East street!',
      },
      ctaLabel: 'Back to Matcha Café →',
      ctaIslandId: 'cafe',
    };
  }
  if (totalStars < 4) {
    return {
      jp: {
        romaji: 'Shotengai Market is open! Head East!',
        kana: 'しょうてんがい が ひらきました！ ひがしへ！',
        kanji: '商店街が開きました！東へ！',
        furigana: [{ text: '商店街', rt: 'しょうてんがい' }, { text: 'が' }, { text: '開', rt: 'ひら' }, { text: 'きました！' }, { text: '東', rt: 'ひがし' }, { text: 'へ！' }],
        en: 'Our town grew! Meet Taro on Shotengai Market street and collect ★ 4 total to open Enoden Station & the tram!',
      },
      ctaLabel: 'Walk to Shotengai Market →',
      ctaIslandId: 'market',
    };
  }
  if (totalStars < 12) {
    return {
      jp: {
        romaji: 'Enoden Station is open! Head South!',
        kana: 'えき も ひらきました！ みなみへ！',
        kanji: '駅も開きました！南へ！',
        furigana: [{ text: '駅', rt: 'えき' }, { text: 'も' }, { text: '開', rt: 'ひら' }, { text: 'きました！' }, { text: '南', rt: 'みなみ' }, { text: 'へ！' }],
        en: 'The green tram is running! Visit Attendant Sato at Enoden Station, and keep earning Stars to unlock townhouses & festival lanterns.',
      },
      ctaLabel: 'Walk to Enoden Station →',
      ctaIslandId: 'station',
    };
  }
  return {
    jp: {
      romaji: 'Omedetou! Matsuri Festival City!',
      kana: 'おめでとう！ ほしを ぜんぶ あつめました！',
      kanji: 'おめでとう！星を全部集めました！',
      furigana: [{ text: 'おめでとう！' }, { text: '星', rt: 'ほし' }, { text: 'を' }, { text: '全部集', rt: 'ぜんぶあつ' }, { text: 'めました！' }],
      en: 'Congratulations! Your town reached Festival City—review all your phrases anytime at Hillside Library!',
    },
    ctaLabel: 'Visit Hillside Library →',
    ctaIslandId: 'library',
  };
}

export const SCENARIOS = {
  // =========================================================================
  // 1. MATCHA CAFÉ — TRUE DAY-1 BEGINNER (4 ultra-short turns)
  // =========================================================================
  cafe_main: {
    id: 'cafe_main',
    islandId: 'cafe',
    title: 'Your First Matcha',
    subtitle: 'Say hello, order matcha, and say thank you—zero Japanese needed!',
    warmup: [
      {
        phraseId: 'p_konnichiwa',
        words: [{ romaji: 'Konnichiwa', kana: 'こんにちは', en: 'Hello' }],
      },
      {
        phraseId: 'p_matcha_kudasai',
        words: [
          { romaji: 'Matcha', kana: 'まっちゃ', en: 'Matcha' },
          { romaji: 'kudasai', kana: 'ください', en: 'please' },
        ],
      },
      {
        phraseId: 'p_oishii',
        words: [{ romaji: 'Oishii!', kana: 'おいしい', en: 'Delicious!' }],
      },
      {
        phraseId: 'p_arigatou',
        words: [{ romaji: 'Arigatou!', kana: 'ありがとう', en: 'Thank you!' }],
      },
    ],
    turns: [
      {
        id: 'cm_1',
        type: 'choice',
        npcLine: {
          romaji: 'Konnichiwa!',
          kana: 'こんにちは！',
          kanji: 'こんにちは！',
          furigana: [{ text: 'こんにちは！' }],
          en: 'Hello! Welcome in!',
        },
        prompt: 'Say "Hello!" back to Aoi.',
        phraseIds: ['p_konnichiwa'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Konnichiwa!',
              kana: 'こんにちは！',
              kanji: 'こんにちは！',
              furigana: [{ text: 'こんにちは！' }],
              en: 'Hello!',
            },
            feedbackJp: {
              romaji: 'Youkoso!',
              kana: 'ようこそ！',
              kanji: 'ようこそ！',
              furigana: [{ text: 'ようこそ！' }],
              en: 'Welcome!',
            },
            tip: 'Easy! "Konnichiwa" is your go-to hello all day.',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Oishii!',
              kana: 'おいしい！',
              kanji: '美味しい！',
              furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
              en: 'Delicious!',
            },
            feedbackJp: {
              romaji: 'Mada desu yo! Haha.',
              kana: 'まだ ですよ！ はは。',
              kanji: 'まだですよ！はは。',
              furigana: [{ text: 'まだですよ！はは。' }],
              en: 'Not yet—you have not tasted it! Haha.',
            },
            tip: 'Save "Oishii!" for after sipping. Say "Konnichiwa!" to greet Aoi.',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Sayounara!',
              kana: 'さようなら！',
              kanji: 'さようなら！',
              furigana: [{ text: 'さようなら！' }],
              en: 'Goodbye!',
            },
            feedbackJp: {
              romaji: 'E? Mou kaerimasu ka?',
              kana: 'え？ もう かえりますか？',
              kanji: 'え？もう帰りますか？',
              furigana: [{ text: 'え？もう' }, { text: '帰', rt: 'かえ' }, { text: 'りますか？' }],
              en: 'Leaving already? Try saying hello!',
            },
            tip: '"Sayounara" is goodbye. Pick "Konnichiwa!" for hello.',
          },
        ],
      },
      {
        id: 'cm_2',
        type: 'builder',
        npcLine: {
          romaji: 'Nani ni shimasu ka?',
          kana: 'なにに しますか？',
          kanji: '何にしますか？',
          furigana: [{ text: '何', rt: 'なに' }, { text: 'にしますか？' }],
          en: 'What would you like?',
        },
        prompt: 'Build: "Matcha, please."',
        targetEn: 'Matcha, please.',
        phraseIds: ['p_matcha_kudasai'],
        tiles: [
          { id: 't_kudasai', kana: 'ください', romaji: 'kudasai', kanji: 'ください', furigana: [{ text: 'ください' }] },
          { id: 't_matcha', kana: 'まっちゃ', romaji: 'Matcha', kanji: '抹茶', furigana: [{ text: '抹茶', rt: 'まっちゃ' }] },
        ],
        expectedOrder: ['t_matcha', 't_kudasai'],
        successFeedbackJp: {
          romaji: 'Hai! Douzo!',
          kana: 'はい！ どうぞ！',
          kanji: 'はい！どうぞ！',
          furigana: [{ text: 'はい！どうぞ！' }],
          en: 'Yes! Here you go!',
        },
        wrongFeedbackJp: {
          romaji: 'Oshii! Put "Matcha" first, then "kudasai".',
          kana: 'おしい！ まっちゃ → ください ですよ。',
          kanji: '惜しい！抹茶 → ください ですよ。',
          furigana: [{ text: '惜', rt: 'お' }, { text: 'しい！' }, { text: '抹茶', rt: 'まっちゃ' }, { text: ' → ください ですよ。' }],
          en: 'So close! Always put the item first, then "kudasai" (please).',
        },
        tip: 'In Japanese, "please" (kudasai) goes at the END: Matcha + kudasai!',
      },
      {
        id: 'cm_3',
        type: 'choice',
        npcLine: {
          romaji: 'Dou desu ka?',
          kana: 'どう ですか？',
          kanji: 'どうですか？',
          furigana: [{ text: 'どうですか？' }],
          en: 'How does it taste?',
        },
        prompt: 'Tell Aoi it is "Delicious!"',
        phraseIds: ['p_oishii'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Oishii!',
              kana: 'おいしい！',
              kanji: '美味しい！',
              furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
              en: 'Delicious!',
            },
            feedbackJp: {
              romaji: 'Yokatta!',
              kana: 'よかった！',
              kanji: 'よかった！',
              furigana: [{ text: 'よかった！' }],
              en: 'I am so glad!',
            },
            tip: '"Oishii!" is one of the happiest words you can use in Japan.',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Konnichiwa!',
              kana: 'こんにちは！',
              kanji: 'こんにちは！',
              furigana: [{ text: 'こんにちは！' }],
              en: 'Hello!',
            },
            feedbackJp: {
              romaji: 'Haha, mou aimashita yo!',
              kana: 'はは、もう あいましたよ！',
              kanji: 'はは、もう会いましたよ！',
              furigana: [{ text: 'はは、もう' }, { text: '会', rt: 'あ' }, { text: 'いましたよ！' }],
              en: 'Haha, we already said hello!',
            },
            tip: 'Pick "Oishii!" ("Delicious!").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Iie.',
              kana: 'いいえ。',
              kanji: 'いいえ。',
              furigana: [{ text: 'いいえ。' }],
              en: 'No.',
            },
            feedbackJp: {
              romaji: 'E? Oishikunai desu ka?',
              kana: 'え？ おいしくない ですか？',
              kanji: 'え？美味しくないですか？',
              furigana: [{ text: 'え？' }, { text: '美味', rt: 'おい' }, { text: 'しくないですか？' }],
              en: 'Oh no—not tasty? Try "Oishii!"',
            },
            tip: '"Oishii!" means "Delicious!".',
          },
        ],
      },
      {
        id: 'cm_4',
        type: 'choice',
        npcLine: {
          romaji: 'Mata ne!',
          kana: 'またね！',
          kanji: 'またね！',
          furigana: [{ text: 'またね！' }],
          en: 'See you again!',
        },
        prompt: 'Say "Thank you!" before leaving.',
        phraseIds: ['p_arigatou'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Arigatou!',
              kana: 'ありがとう！',
              kanji: 'ありがとう！',
              furigana: [{ text: 'ありがとう！' }],
              en: 'Thank you!',
            },
            feedbackJp: {
              romaji: 'Dou itashimashite!',
              kana: 'どういたしまして！',
              kanji: 'どういたしまして！',
              furigana: [{ text: 'どういたしまして！' }],
              en: 'You are welcome!',
            },
            tip: 'Awesome! You just completed your first Japanese café chat!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Matcha, kudasai.',
              kana: 'まっちゃ、ください。',
              kanji: '抹茶、ください。',
              furigana: [{ text: '抹茶', rt: 'まっちゃ' }, { text: '、ください。' }],
              en: 'Matcha, please.',
            },
            feedbackJp: {
              romaji: 'Mou ippai?! Haha!',
              kana: 'もう いっぱい？！ はは！',
              kanji: 'もう一杯？！はは！',
              furigana: [{ text: 'もう' }, { text: '一杯', rt: 'いっぱい' }, { text: '？！はは！' }],
              en: 'Another cup?! Haha! Say thank you instead.',
            },
            tip: 'Pick "Arigatou!" ("Thank you!").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Mizu, kudasai.',
              kana: 'みず、ください。',
              kanji: '水、ください。',
              furigana: [{ text: '水', rt: 'みず' }, { text: '、ください。' }],
              en: 'Water, please.',
            },
            feedbackJp: {
              romaji: 'Kaeru mae ni "Arigatou!" o douzo!',
              kana: 'かえる まえに 「ありがとう！」を どうぞ！',
              kanji: '帰る前に「ありがとう！」をどうぞ！',
              furigana: [{ text: '帰', rt: 'かえ' }, { text: 'る' }, { text: '前', rt: 'まえ' }, { text: 'に「ありがとう！」をどうぞ！' }],
              en: 'Say "Arigatou!" ("Thank you!") before heading out!',
            },
            tip: 'Pick "Arigatou!".',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 1B. MATCHA CAFÉ — BONUS DRILL (3 ultra-short prompts, 1★)
  // =========================================================================
  cafe_side: {
    id: 'cafe_side',
    islandId: 'cafe',
    title: 'Quick Café Drill',
    subtitle: '3 tiny words with Aoi for a bonus Star!',
    turns: [
      {
        id: 'cs_1',
        type: 'choice',
        npcLine: {
          romaji: 'How do you ask for "Water, please"?',
          kana: '「みず、ください」は どれ？',
          kanji: '「Water, please」はどれ？',
          furigana: [{ text: '「Water, please」はどれ？' }],
          en: 'Pick "Water, please." ("Mizu" = water)',
        },
        prompt: 'Pick "Water, please."',
        phraseIds: ['p_mizu_kudasai'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Mizu, kudasai.',
              kana: 'みず、ください。',
              kanji: '水、ください。',
              furigana: [{ text: '水', rt: 'みず' }, { text: '、ください。' }],
              en: 'Water, please.',
            },
            feedbackJp: {
              romaji: 'Seikai!',
              kana: 'せいかい！',
              kanji: '正解！',
              furigana: [{ text: '正解', rt: 'せいかい' }, { text: '！' }],
              en: 'Correct!',
            },
            tip: 'Mizu (water) + kudasai (please) = Water, please!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Oishii!',
              kana: 'おいしい！',
              kanji: '美味しい！',
              furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
              en: 'Delicious!',
            },
            feedbackJp: {
              romaji: 'Sore wa "Delicious" desu yo!',
              kana: 'それは 「おいしい」ですよ！',
              kanji: 'それは「Delicious」ですよ！',
              furigana: [{ text: 'それは「Delicious」ですよ！' }],
              en: 'That means "Delicious"!',
            },
            tip: 'Pick "Mizu, kudasai."',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Arigatou!',
              kana: 'ありがとう！',
              kanji: 'ありがとう！',
              furigana: [{ text: 'ありがとう！' }],
              en: 'Thank you!',
            },
            feedbackJp: {
              romaji: 'Sore wa "Thank you" desu!',
              kana: 'それは 「ありがとう」です！',
              kanji: 'それは「Thank you」です！',
              furigana: [{ text: 'それは「Thank you」です！' }],
              en: 'That means "Thank you"!',
            },
            tip: 'Pick "Mizu, kudasai."',
          },
        ],
      },
      {
        id: 'cs_2',
        type: 'choice',
        npcLine: {
          romaji: 'Aisu? (Iced?)',
          kana: 'アイス？',
          kanji: 'アイス？',
          furigana: [{ text: 'アイス？' }],
          en: 'Would you like it iced? Say "Yes!"',
        },
        prompt: 'Say "Yes!" in Japanese.',
        phraseIds: ['p_hai'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Hai!',
              kana: 'はい！',
              kanji: 'はい！',
              furigana: [{ text: 'はい！' }],
              en: 'Yes!',
            },
            feedbackJp: {
              romaji: 'Batchiri!',
              kana: 'ばっちり！',
              kanji: 'ばっちり！',
              furigana: [{ text: 'ばっちり！' }],
              en: 'Spot on!',
            },
            tip: '"Hai" = Yes. "Iie" = No.',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Iie.',
              kana: 'いいえ。',
              kanji: 'いいえ。',
              furigana: [{ text: 'いいえ。' }],
              en: 'No.',
            },
            feedbackJp: {
              romaji: '"Iie" wa No! Yes wa "Hai" desu.',
              kana: '「いいえ」は No！ Yes は 「はい」です。',
              kanji: '「いいえ」はNo！Yesは「はい」です。',
              furigana: [{ text: '「いいえ」はNo！Yesは「はい」です。' }],
              en: '"Iie" is No! Yes is "Hai"!',
            },
            tip: 'Choose "Hai!" for Yes.',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Konnichiwa!',
              kana: 'こんにちは！',
              kanji: 'こんにちは！',
              furigana: [{ text: 'こんにちは！' }],
              en: 'Hello!',
            },
            feedbackJp: {
              romaji: 'Sore wa Hello! Yes wa "Hai"!',
              kana: 'それは Hello！ Yes は 「はい」！',
              kanji: 'それはHello！Yesは「はい」！',
              furigana: [{ text: 'それはHello！Yesは「はい」！' }],
              en: 'That is Hello! Yes is "Hai"!',
            },
            tip: 'Choose "Hai!".',
          },
        ],
      },
      {
        id: 'cs_3',
        type: 'choice',
        npcLine: {
          romaji: 'Last one! How do you say "Delicious!"?',
          kana: 'さいご！ 「おいしい！」は どれ？',
          kanji: '最後！「Delicious!」はどれ？',
          furigana: [{ text: '最後', rt: 'さいご' }, { text: '！「Delicious!」はどれ？' }],
          en: 'Pick "Delicious!"',
        },
        prompt: 'Pick "Delicious!"',
        phraseIds: ['p_oishii'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Oishii!',
              kana: 'おいしい！',
              kanji: '美味しい！',
              furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
              en: 'Delicious!',
            },
            feedbackJp: {
              romaji: 'Kanpeki! Bonus ★!',
              kana: 'かんぺき！ ボーナス ★！',
              kanji: '完璧！ボーナス ★！',
              furigana: [{ text: '完璧', rt: 'かんぺき' }, { text: '！ボーナス ★！' }],
              en: 'Perfect! Bonus Star earned!',
            },
            tip: 'You nailed all 3 café words!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Mizu, kudasai.',
              kana: 'みず、ください。',
              kanji: '水、ください。',
              furigana: [{ text: '水', rt: 'みず' }, { text: '、ください。' }],
              en: 'Water, please.',
            },
            feedbackJp: {
              romaji: 'Sore wa "Water, please"!',
              kana: 'それは 「みず、ください」！',
              kanji: 'それは「Water, please」！',
              furigana: [{ text: 'それは「Water, please」！' }],
              en: 'That is "Water, please"!',
            },
            tip: 'Pick "Oishii!"',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Hai!',
              kana: 'はい！',
              kanji: 'はい！',
              furigana: [{ text: 'はい！' }],
              en: 'Yes!',
            },
            feedbackJp: {
              romaji: 'Sore wa "Yes"!',
              kana: 'それは 「はい」！',
              kanji: 'それは「Yes」！',
              furigana: [{ text: 'それは「Yes」！' }],
              en: 'That is "Yes"!',
            },
            tip: 'Pick "Oishii!"',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. LOCAL MARKET — TRUE DAY-1 BEGINNER (4 ultra-short turns)
  // =========================================================================
  market_main: {
    id: 'market_main',
    islandId: 'market',
    title: 'Shopping with Taro',
    subtitle: 'Say excuse me, ask the price, and buy a souvenir in 4 quick steps.',
    warmup: [
      {
        phraseId: 'p_sumimasen',
        words: [{ romaji: 'Sumimasen!', kana: 'すみません', en: 'Excuse me!' }],
      },
      {
        phraseId: 'p_ikura',
        words: [
          { romaji: 'Ikura', kana: 'いくら', en: 'How much' },
          { romaji: 'desu ka?', kana: 'ですか？', en: 'is it?' },
        ],
      },
      {
        phraseId: 'p_kore_kudasai',
        words: [
          { romaji: 'Kore', kana: 'これ', en: 'This one' },
          { romaji: 'kudasai', kana: 'ください', en: 'please' },
        ],
      },
    ],
    turns: [
      {
        id: 'mm_1',
        type: 'choice',
        npcLine: {
          romaji: 'Irasshai!',
          kana: 'いらっしゃい！',
          kanji: 'いらっしゃい！',
          furigana: [{ text: 'いらっしゃい！' }],
          en: 'Welcome to my stall!',
        },
        prompt: 'Get Taro’s attention with "Excuse me!"',
        phraseIds: ['p_sumimasen'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Sumimasen!',
              kana: 'すみません！',
              kanji: 'すみません！',
              furigana: [{ text: 'すみません！' }],
              en: 'Excuse me!',
            },
            feedbackJp: {
              romaji: 'Hai! Douzo!',
              kana: 'はい！ どうぞ！',
              kanji: 'はい！どうぞ！',
              furigana: [{ text: 'はい！どうぞ！' }],
              en: 'Yes! Go right ahead!',
            },
            tip: '"Sumimasen" politely gets staff attention anywhere in Japan.',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Oishii!',
              kana: 'おいしい！',
              kanji: '美味しい！',
              furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
              en: 'Delicious!',
            },
            feedbackJp: {
              romaji: 'Haha, kore wa sensu desu yo!',
              kana: 'はは、これは せんす ですよ！',
              kanji: 'はは、これは扇子ですよ！',
              furigana: [{ text: 'はは、これは' }, { text: '扇子', rt: 'せんす' }, { text: 'ですよ！' }],
              en: 'Haha, do not eat the folding fan!',
            },
            tip: 'Use "Sumimasen!" ("Excuse me!").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Iie.',
              kana: 'いいえ。',
              kanji: 'いいえ。',
              furigana: [{ text: 'いいえ。' }],
              en: 'No.',
            },
            feedbackJp: {
              romaji: 'Nani ka arimasu ka?',
              kana: 'なにか ありますか？',
              kanji: '何かありますか？',
              furigana: [{ text: '何', rt: 'なに' }, { text: 'かありますか？' }],
              en: 'Need anything? Try "Sumimasen!"',
            },
            tip: 'Pick "Sumimasen!" ("Excuse me!").',
          },
        ],
      },
      {
        id: 'mm_2',
        type: 'choice',
        npcLine: {
          romaji: 'Kono sensu desu ka?',
          kana: 'この せんす ですか？',
          kanji: 'この扇子ですか？',
          furigana: [{ text: 'この' }, { text: '扇子', rt: 'せんす' }, { text: 'ですか？' }],
          en: 'This folding fan?',
        },
        prompt: 'Ask "How much is it?"',
        phraseIds: ['p_ikura'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Ikura desu ka?',
              kana: 'いくら ですか？',
              kanji: 'いくらですか？',
              furigana: [{ text: 'いくらですか？' }],
              en: 'How much is it?',
            },
            feedbackJp: {
              romaji: 'Gohyaku-en desu!',
              kana: 'ごひゃくえん です！',
              kanji: '500円です！',
              furigana: [{ text: '500' }, { text: '円', rt: 'えん' }, { text: 'です！' }],
              en: 'It is 500 yen!',
            },
            tip: '"Ikura desu ka?" works for literally anything with a price!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Konnichiwa!',
              kana: 'こんにちは！',
              kanji: 'こんにちは！',
              furigana: [{ text: 'こんにちは！' }],
              en: 'Hello!',
            },
            feedbackJp: {
              romaji: 'Nedan wa "Ikura desu ka?" desu yo!',
              kana: 'ねだんは 「いくら ですか？」ですよ！',
              kanji: '値段は「いくらですか？」ですよ！',
              furigana: [{ text: '値段', rt: 'ねだん' }, { text: 'は「いくらですか？」ですよ！' }],
              en: 'Ask the price with "Ikura desu ka?"!',
            },
            tip: 'Pick "Ikura desu ka?" ("How much is it?").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Arigatou!',
              kana: 'ありがとう！',
              kanji: 'ありがとう！',
              furigana: [{ text: 'ありがとう！' }],
              en: 'Thank you!',
            },
            feedbackJp: {
              romaji: 'Mazu nedan o kiite ne!',
              kana: 'まず ねだんを きいてね！',
              kanji: 'まず値段を聞いてね！',
              furigana: [{ text: 'まず' }, { text: '値段', rt: 'ねだん' }, { text: 'を' }, { text: '聞', rt: 'き' }, { text: 'いてね！' }],
              en: 'Ask how much it is first!',
            },
            tip: 'Pick "Ikura desu ka?".',
          },
        ],
      },
      {
        id: 'mm_3',
        type: 'builder',
        npcLine: {
          romaji: 'Gohyaku-en! Kaimasu ka?',
          kana: 'ごひゃくえん！ かいますか？',
          kanji: '500円！買いますか？',
          furigana: [{ text: '500' }, { text: '円', rt: 'えん' }, { text: '！' }, { text: '買', rt: 'か' }, { text: 'いますか？' }],
          en: '500 yen! Would you like to buy it?',
        },
        prompt: 'Build: "This one, please."',
        targetEn: 'This one, please.',
        phraseIds: ['p_kore_kudasai'],
        tiles: [
          { id: 't_kudasai', kana: 'ください', romaji: 'kudasai', kanji: 'ください', furigana: [{ text: 'ください' }] },
          { id: 't_kore', kana: 'これ', romaji: 'Kore', kanji: 'これ', furigana: [{ text: 'これ' }] },
        ],
        expectedOrder: ['t_kore', 't_kudasai'],
        successFeedbackJp: {
          romaji: 'Hai! Douzo!',
          kana: 'はい！ どうぞ！',
          kanji: 'はい！どうぞ！',
          furigana: [{ text: 'はい！どうぞ！' }],
          en: 'Here you go!',
        },
        wrongFeedbackJp: {
          romaji: 'Oshii! Kore → kudasai desu yo.',
          kana: 'おしい！ これ → ください ですよ。',
          kanji: '惜しい！これ → ください ですよ。',
          furigana: [{ text: '惜', rt: 'お' }, { text: 'しい！これ → ください ですよ。' }],
          en: 'Put "Kore" (this one) first, then "kudasai" (please)!',
        },
        tip: '"Kore" (this) + "kudasai" (please) = "This one, please."',
      },
      {
        id: 'mm_4',
        type: 'choice',
        npcLine: {
          romaji: 'Maido ari! Mata ne!',
          kana: 'まいど あり！ またね！',
          kanji: '毎度あり！またね！',
          furigana: [{ text: '毎度', rt: 'まいど' }, { text: 'あり！またね！' }],
          en: 'Thanks for shopping! See you!',
        },
        prompt: 'Say "Thank you!" to Taro.',
        phraseIds: ['p_arigatou'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Arigatou!',
              kana: 'ありがとう！',
              kanji: 'ありがとう！',
              furigana: [{ text: 'ありがとう！' }],
              en: 'Thank you!',
            },
            feedbackJp: {
              romaji: 'Mata kite ne!',
              kana: 'また きてね！',
              kanji: 'また来てね！',
              furigana: [{ text: 'また' }, { text: '来', rt: 'き' }, { text: 'てね！' }],
              en: 'Come visit again!',
            },
            tip: 'Awesome! You just shopped in Japanese!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Ikura desu ka?',
              kana: 'いくら ですか？',
              kanji: 'いくらですか？',
              furigana: [{ text: 'いくらですか？' }],
              en: 'How much is it?',
            },
            feedbackJp: {
              romaji: 'Mou kaimashita yo! Haha.',
              kana: 'もう かいましたよ！ はは。',
              kanji: 'もう買いましたよ！はは。',
              furigana: [{ text: 'もう' }, { text: '買', rt: 'か' }, { text: 'いましたよ！はは。' }],
              en: 'You already bought it! Haha.',
            },
            tip: 'Pick "Arigatou!" ("Thank you!").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Sumimasen!',
              kana: 'すみません！',
              kanji: 'すみません！',
              furigana: [{ text: 'すみません！' }],
              en: 'Excuse me!',
            },
            feedbackJp: {
              romaji: 'Say "Arigatou!" to thank Taro!',
              kana: '「ありがとう！」と いってみよう！',
              kanji: '「ありがとう！」と言ってみよう！',
              furigana: [{ text: '「ありがとう！」と' }, { text: '言', rt: 'い' }, { text: 'ってみよう！' }],
              en: 'Try saying "Arigatou!" ("Thank you!").',
            },
            tip: 'Pick "Arigatou!".',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2B. LOCAL MARKET — BONUS DRILL (1, 2, 3 Counters, 1★)
  // =========================================================================
  market_side: {
    id: 'market_side',
    islandId: 'market',
    title: 'Counting 1–2–3 Drill',
    subtitle: 'Learn Hitotsu (1), Futatsu (2), and Mittsu (3) with Taro!',
    turns: [
      {
        id: 'ms_1',
        type: 'choice',
        npcLine: {
          romaji: 'How do you ask for "One, please"?',
          kana: '「ひとつ (1)、ください」は どれ？',
          kanji: '「One, please」はどれ？',
          furigana: [{ text: '「One, please」はどれ？' }],
          en: '1 = Hitotsu, 2 = Futatsu, 3 = Mittsu.',
        },
        prompt: 'Pick "One, please."',
        phraseIds: ['p_hitotsu'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Hitotsu, kudasai.',
              kana: 'ひとつ、ください。',
              kanji: '一つ、ください。',
              furigana: [{ text: '一つ', rt: 'ひとつ' }, { text: '、ください。' }],
              en: 'One, please.',
            },
            feedbackJp: {
              romaji: 'Seikai! 1 = Hitotsu!',
              kana: 'せいかい！ 1 = ひとつ！',
              kanji: '正解！1 = 一つ！',
              furigana: [{ text: '正解', rt: 'せいかい' }, { text: '！1 = ' }, { text: '一つ', rt: 'ひとつ' }, { text: '！' }],
              en: 'Correct! 1 is Hitotsu!',
            },
            tip: 'Hitotsu = 1.',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Futatsu, kudasai.',
              kana: 'ふたつ、ください。',
              kanji: '二つ、ください。',
              furigana: [{ text: '二つ', rt: 'ふたつ' }, { text: '、ください。' }],
              en: 'Two, please.',
            },
            feedbackJp: {
              romaji: 'Futatsu is 2! Try Hitotsu (1).',
              kana: 'ふたつは 2！ ひとつ(1)を えらんでね。',
              kanji: '二つは2！一つ(1)を選んでね。',
              furigana: [{ text: '二つ', rt: 'ふたつ' }, { text: 'は2！' }, { text: '一つ', rt: 'ひとつ' }, { text: '(1)を' }, { text: '選', rt: 'えら' }, { text: 'んでね。' }],
              en: 'Futatsu is 2! Pick Hitotsu for 1.',
            },
            tip: 'Hitotsu = 1.',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Mittsu, kudasai.',
              kana: 'みっつ、ください。',
              kanji: '三つ、ください。',
              furigana: [{ text: '三つ', rt: 'みっつ' }, { text: '、ください。' }],
              en: 'Three, please.',
            },
            feedbackJp: {
              romaji: 'Mittsu is 3! Try Hitotsu (1).',
              kana: 'みっつは 3！ ひとつ(1)を えらんでね。',
              kanji: '三つは3！一つ(1)を選んでね。',
              furigana: [{ text: '三つ', rt: 'みっつ' }, { text: 'は3！' }, { text: '一つ', rt: 'ひとつ' }, { text: '(1)を' }, { text: '選', rt: 'えら' }, { text: 'んでね。' }],
              en: 'Mittsu is 3! Pick Hitotsu for 1.',
            },
            tip: 'Hitotsu = 1.',
          },
        ],
      },
      {
        id: 'ms_2',
        type: 'choice',
        npcLine: {
          romaji: 'Now ask for "Two, please"!',
          kana: 'つぎは 「ふたつ (2)、ください」！',
          kanji: '次は「Two, please」！',
          furigana: [{ text: '次', rt: 'つぎ' }, { text: 'は「Two, please」！' }],
          en: 'Pick "Two, please."',
        },
        prompt: 'Pick "Two, please."',
        phraseIds: ['p_futatsu'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Futatsu, kudasai.',
              kana: 'ふたつ、ください。',
              kanji: '二つ、ください。',
              furigana: [{ text: '二つ', rt: 'ふたつ' }, { text: '、ください。' }],
              en: 'Two, please.',
            },
            feedbackJp: {
              romaji: 'Batchiri! 2 = Futatsu!',
              kana: 'ばっちり！ 2 = ふたつ！',
              kanji: 'ばっちり！2 = 二つ！',
              furigana: [{ text: 'ばっちり！2 = ' }, { text: '二つ', rt: 'ふたつ' }, { text: '！' }],
              en: 'Spot on! 2 is Futatsu!',
            },
            tip: 'Futatsu = 2.',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Hitotsu, kudasai.',
              kana: 'ひとつ、ください。',
              kanji: '一つ、ください。',
              furigana: [{ text: '一つ', rt: 'ひとつ' }, { text: '、ください。' }],
              en: 'One, please.',
            },
            feedbackJp: {
              romaji: 'Hitotsu is 1! Try Futatsu (2).',
              kana: 'ひとつは 1！ ふたつ(2)を えらんでね。',
              kanji: '一つは1！二つ(2)を選んでね。',
              furigana: [{ text: '一つ', rt: 'ひとつ' }, { text: 'は1！' }, { text: '二つ', rt: 'ふたつ' }, { text: '(2)を' }, { text: '選', rt: 'えら' }, { text: 'んでね。' }],
              en: 'Hitotsu is 1! Try Futatsu (2).',
            },
            tip: 'Futatsu = 2.',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Mittsu, kudasai.',
              kana: 'みっつ、ください。',
              kanji: '三つ、ください。',
              furigana: [{ text: '三つ', rt: 'みっつ' }, { text: '、ください。' }],
              en: 'Three, please.',
            },
            feedbackJp: {
              romaji: 'Mittsu is 3! Try Futatsu (2).',
              kana: 'みっつは 3！ ふたつ(2)を えらんでね。',
              kanji: '三つは3！二つ(2)を選んでね。',
              furigana: [{ text: '三つ', rt: 'みっつ' }, { text: 'は3！' }, { text: '二つ', rt: 'ふたつ' }, { text: '(2)を' }, { text: '選', rt: 'えら' }, { text: 'んでね。' }],
              en: 'Mittsu is 3! Try Futatsu (2).',
            },
            tip: 'Futatsu = 2.',
          },
        ],
      },
      {
        id: 'ms_3',
        type: 'choice',
        npcLine: {
          romaji: 'Last one: "Three, please"!',
          kana: 'さいご： 「みっつ (3)、ください」！',
          kanji: '最後：「Three, please」！',
          furigana: [{ text: '最後', rt: 'さいご' }, { text: '：「Three, please」！' }],
          en: 'Pick "Three, please."',
        },
        prompt: 'Pick "Three, please."',
        phraseIds: ['p_mittsu'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Mittsu, kudasai.',
              kana: 'みっつ、ください。',
              kanji: '三つ、ください。',
              furigana: [{ text: '三つ', rt: 'みっつ' }, { text: '、ください。' }],
              en: 'Three, please.',
            },
            feedbackJp: {
              romaji: 'Kanpeki! Bonus ★!',
              kana: 'かんぺき！ ボーナス ★！',
              kanji: '完璧！ボーナス ★！',
              furigana: [{ text: '完璧', rt: 'かんぺき' }, { text: '！ボーナス ★！' }],
              en: 'Perfect! Bonus Star earned!',
            },
            tip: 'Hitotsu (1), Futatsu (2), Mittsu (3)—mastered!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Hitotsu, kudasai.',
              kana: 'ひとつ、ください。',
              kanji: '一つ、ください。',
              furigana: [{ text: '一つ', rt: 'ひとつ' }, { text: '、ください。' }],
              en: 'One, please.',
            },
            feedbackJp: {
              romaji: '3 is Mittsu!',
              kana: '3 は みっつ ですよ！',
              kanji: '3は三つですよ！',
              furigana: [{ text: '3は' }, { text: '三つ', rt: 'みっつ' }, { text: 'ですよ！' }],
              en: 'Three is Mittsu!',
            },
            tip: 'Mittsu = 3.',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Futatsu, kudasai.',
              kana: 'ふたつ、ください。',
              kanji: '二つ、ください。',
              furigana: [{ text: '二つ', rt: 'ふたつ' }, { text: '、ください。' }],
              en: 'Two, please.',
            },
            feedbackJp: {
              romaji: '3 is Mittsu!',
              kana: '3 は みっつ ですよ！',
              kanji: '3は三つですよ！',
              furigana: [{ text: '3は' }, { text: '三つ', rt: 'みっつ' }, { text: 'ですよ！' }],
              en: 'Three is Mittsu!',
            },
            tip: 'Mittsu = 3.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. SKY STATION — TRUE DAY-1 BEGINNER (4 ultra-short turns)
  // =========================================================================
  station_main: {
    id: 'station_main',
    islandId: 'station',
    title: 'Sky Train Ticket',
    subtitle: 'Ask for a ticket, find the station platform, and learn right/left.',
    warmup: [
      {
        phraseId: 'p_kippu_kudasai',
        words: [
          { romaji: 'Kippu', kana: 'きっぷ', en: 'Ticket' },
          { romaji: 'kudasai', kana: 'ください', en: 'please' },
        ],
      },
      {
        phraseId: 'p_eki_doko',
        words: [
          { romaji: 'Eki', kana: 'えき', en: 'Station' },
          { romaji: 'wa', kana: 'は', en: '(topic)' },
          { romaji: 'doko?', kana: 'どこ？', en: 'where?' },
        ],
      },
      {
        phraseId: 'p_migi',
        words: [
          { romaji: 'Migi', kana: 'みぎ', en: 'Right' },
          { romaji: 'Hidari', kana: 'ひだり', en: 'Left' },
        ],
      },
    ],
    turns: [
      {
        id: 'sm_1',
        type: 'choice',
        npcLine: {
          romaji: 'Konnichiwa! Douzo!',
          kana: 'こんにちは！ どうぞ！',
          kanji: 'こんにちは！どうぞ！',
          furigana: [{ text: 'こんにちは！どうぞ！' }],
          en: 'Hello! How can I help you?',
        },
        prompt: 'Ask for "A ticket, please."',
        phraseIds: ['p_kippu_kudasai'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Kippu, kudasai.',
              kana: 'きっぷ、ください。',
              kanji: '切符、ください。',
              furigana: [{ text: '切符', rt: 'きっぷ' }, { text: '、ください。' }],
              en: 'A ticket, please.',
            },
            feedbackJp: {
              romaji: 'Hai! Kippu o douzo!',
              kana: 'はい！ きっぷを どうぞ！',
              kanji: 'はい！切符をどうぞ！',
              furigana: [{ text: 'はい！' }, { text: '切符', rt: 'きっぷ' }, { text: 'をどうぞ！' }],
              en: 'Yes! Here is your ticket!',
            },
            tip: 'Same easy pattern: Kippu (ticket) + kudasai (please)!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Matcha, kudasai.',
              kana: 'まっちゃ、ください。',
              kanji: '抹茶、ください。',
              furigana: [{ text: '抹茶', rt: 'まっちゃ' }, { text: '、ください。' }],
              en: 'Matcha, please.',
            },
            feedbackJp: {
              romaji: 'Haha, koko wa eki desu yo!',
              kana: 'はは、ここは えき ですよ！',
              kanji: 'はは、ここは駅ですよ！',
              furigana: [{ text: 'はは、ここは' }, { text: '駅', rt: 'えき' }, { text: 'ですよ！' }],
              en: 'Haha, this is the train station! Ask for "Kippu".',
            },
            tip: 'Pick "Kippu, kudasai." ("A ticket, please.").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Oishii!',
              kana: 'おいしい！',
              kanji: '美味しい！',
              furigana: [{ text: '美味', rt: 'おい' }, { text: 'しい！' }],
              en: 'Delicious!',
            },
            feedbackJp: {
              romaji: 'Kippu wa taberaremasen yo!',
              kana: 'きっぷは たべられませんよ！',
              kanji: '切符は食べられませんよ！',
              furigana: [{ text: '切符', rt: 'きっぷ' }, { text: 'は' }, { text: '食', rt: 'た' }, { text: 'べられませんよ！' }],
              en: 'You cannot eat a ticket! Ask for "Kippu, kudasai."',
            },
            tip: 'Pick "Kippu, kudasai."',
          },
        ],
      },
      {
        id: 'sm_2',
        type: 'builder',
        npcLine: {
          romaji: 'Hoka ni nanika arimasu ka?',
          kana: 'ほかに なにか ありますか？',
          kanji: '他に何かありますか？',
          furigana: [{ text: '他', rt: 'ほか' }, { text: 'に' }, { text: '何', rt: 'なに' }, { text: 'かありますか？' }],
          en: 'Anything else I can help with?',
        },
        prompt: 'Build: "Where is the station?"',
        targetEn: 'Where is the station?',
        phraseIds: ['p_eki_doko'],
        tiles: [
          { id: 't_doko', kana: 'どこ？', romaji: 'doko?', kanji: 'どこ？', furigana: [{ text: 'どこ？' }] },
          { id: 't_eki', kana: 'えき', romaji: 'Eki', kanji: '駅', furigana: [{ text: '駅', rt: 'えき' }] },
          { id: 't_wa', kana: 'は', romaji: 'wa', kanji: 'は', furigana: [{ text: 'は' }] },
        ],
        expectedOrder: ['t_eki', 't_wa', 't_doko'],
        successFeedbackJp: {
          romaji: 'Migi desu!',
          kana: 'みぎ です！',
          kanji: '右です！',
          furigana: [{ text: '右', rt: 'みぎ' }, { text: 'です！' }],
          en: 'It is to the right!',
        },
        wrongFeedbackJp: {
          romaji: 'Oshii! Eki → wa → doko? desu yo.',
          kana: 'おしい！ えき → は → どこ？ ですよ。',
          kanji: '惜しい！駅 → は → どこ？ ですよ。',
          furigana: [{ text: '惜', rt: 'お' }, { text: 'しい！' }, { text: '駅', rt: 'えき' }, { text: ' → は → どこ？ ですよ。' }],
          en: 'Order: Eki (station) + wa + doko? (where?).',
        },
        tip: '[Place] + "wa doko?" lets you ask where anything is!',
      },
      {
        id: 'sm_3',
        type: 'choice',
        npcLine: {
          romaji: 'Migi desu yo! (To the right!)',
          kana: 'みぎ ですよ！',
          kanji: '右ですよ！',
          furigana: [{ text: '右', rt: 'みぎ' }, { text: 'ですよ！' }],
          en: 'Sato points to the right. Confirm "Right!"',
        },
        prompt: 'Confirm "Right!" in Japanese.',
        phraseIds: ['p_migi'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Hai, migi!',
              kana: 'はい、みぎ！',
              kanji: 'はい、右！',
              furigana: [{ text: 'はい、' }, { text: '右', rt: 'みぎ' }, { text: '！' }],
              en: 'Yes, right!',
            },
            feedbackJp: {
              romaji: 'Sou desu! Itterasshai!',
              kana: 'そうです！ いってらっしゃい！',
              kanji: 'そうです！いってらっしゃい！',
              furigana: [{ text: 'そうです！いってらっしゃい！' }],
              en: 'That is right! Have a safe trip!',
            },
            tip: 'Migi = Right, Hidari = Left!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Hidari?',
              kana: 'ひだり？',
              kanji: '左？',
              furigana: [{ text: '左', rt: 'ひだり' }, { text: '？' }],
              en: 'Left?',
            },
            feedbackJp: {
              romaji: 'Iie, migi desu!',
              kana: 'いいえ、みぎ です！',
              kanji: 'いいえ、右です！',
              furigana: [{ text: 'いいえ、' }, { text: '右', rt: 'みぎ' }, { text: 'です！' }],
              en: 'No, right ("migi")!',
            },
            tip: 'Remember: "migi" = right, "hidari" = left.',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Ikura desu ka?',
              kana: 'いくら ですか？',
              kanji: 'いくらですか？',
              furigana: [{ text: 'いくらですか？' }],
              en: 'How much is it?',
            },
            feedbackJp: {
              romaji: 'Michi wa migi desu yo!',
              kana: 'みちは みぎ ですよ！',
              kanji: '道は右ですよ！',
              furigana: [{ text: '道', rt: 'みち' }, { text: 'は' }, { text: '右', rt: 'みぎ' }, { text: 'ですよ！' }],
              en: 'The way is to the right ("migi")!',
            },
            tip: 'Pick "Hai, migi!" ("Yes, right!").',
          },
        ],
      },
      {
        id: 'sm_4',
        type: 'choice',
        npcLine: {
          romaji: 'Yoi tabi o!',
          kana: 'よい たびを！',
          kanji: '良い旅を！',
          furigana: [{ text: '良', rt: 'よ' }, { text: 'い' }, { text: '旅', rt: 'たび' }, { text: 'を！' }],
          en: 'Have a wonderful journey!',
        },
        prompt: 'Thank Attendant Sato!',
        phraseIds: ['p_arigatou'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: {
              romaji: 'Arigatou!',
              kana: 'ありがとう！',
              kanji: 'ありがとう！',
              furigana: [{ text: 'ありがとう！' }],
              en: 'Thank you!',
            },
            feedbackJp: {
              romaji: 'Dou itashimashite!',
              kana: 'どういたしまして！',
              kanji: 'どういたしまして！',
              furigana: [{ text: 'どういたしまして！' }],
              en: 'You are very welcome!',
            },
            tip: 'You conquered all 3 islands of KotoSky!',
          },
          {
            id: 'b',
            correct: false,
            jp: {
              romaji: 'Kippu, kudasai.',
              kana: 'きっぷ、ください。',
              kanji: '切符、ください。',
              furigana: [{ text: '切符', rt: 'きっぷ' }, { text: '、ください。' }],
              en: 'A ticket, please.',
            },
            feedbackJp: {
              romaji: 'Mou motte imasu yo!',
              kana: 'もう もっていますよ！',
              kanji: 'もう持っていますよ！',
              furigana: [{ text: 'もう' }, { text: '持', rt: 'も' }, { text: 'っていますよ！' }],
              en: 'You already have your ticket!',
            },
            tip: 'Say "Arigatou!" ("Thank you!").',
          },
          {
            id: 'c',
            correct: false,
            jp: {
              romaji: 'Sumimasen!',
              kana: 'すみません！',
              kanji: 'すみません！',
              furigana: [{ text: 'すみません！' }],
              en: 'Excuse me!',
            },
            feedbackJp: {
              romaji: 'Say "Arigatou!" to thank Sato!',
              kana: '「ありがとう！」と いってみよう！',
              kanji: '「ありがとう！」と言ってみよう！',
              furigana: [{ text: '「ありがとう！」と' }, { text: '言', rt: 'い' }, { text: 'ってみよう！' }],
              en: 'Say "Arigatou!" ("Thank you!").',
            },
            tip: 'Pick "Arigatou!".',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3B. SKY STATION — BONUS DRILL (Right, Left, Straight, 1★)
  // =========================================================================
  station_side: {
    id: 'station_side',
    islandId: 'station',
    title: 'Directions Quick Drill',
    subtitle: 'Master Right (Migi), Left (Hidari), and Straight (Massugu)!',
    turns: [
      {
        id: 'ss_1',
        type: 'choice',
        npcLine: {
          romaji: 'Which word means "Right"?',
          kana: '「みぎ (Right)」は どれ？',
          kanji: '「Right」はどれ？',
          furigana: [{ text: '「Right」はどれ？' }],
          en: 'Pick the Japanese word for Right.',
        },
        prompt: 'Pick "Right".',
        phraseIds: ['p_migi'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: { romaji: 'Migi', kana: 'みぎ', kanji: '右', furigana: [{ text: '右', rt: 'みぎ' }], en: 'Right' },
            feedbackJp: { romaji: 'Seikai!', kana: 'せいかい！', kanji: '正解！', furigana: [{ text: '正解', rt: 'せいかい' }, { text: '！' }], en: 'Correct!' },
            tip: 'Migi = Right!',
          },
          {
            id: 'b',
            correct: false,
            jp: { romaji: 'Hidari', kana: 'ひだり', kanji: '左', furigana: [{ text: '左', rt: 'ひだり' }], en: 'Left' },
            feedbackJp: { romaji: 'Hidari is Left!', kana: 'ひだりは Left！', kanji: '左はLeft！', furigana: [{ text: '左', rt: 'ひだり' }, { text: 'はLeft！' }], en: 'Hidari is Left!' },
            tip: 'Pick Migi (Right).',
          },
          {
            id: 'c',
            correct: false,
            jp: { romaji: 'Massugu', kana: 'まっすぐ', kanji: '真っ直ぐ', furigana: [{ text: '真', rt: 'ま' }, { text: 'っ' }, { text: '直', rt: 'す' }, { text: 'ぐ' }], en: 'Straight' },
            feedbackJp: { romaji: 'Massugu is Straight!', kana: 'まっすぐは Straight！', kanji: '真っ直ぐはStraight！', furigana: [{ text: '真', rt: 'ま' }, { text: 'っ' }, { text: '直', rt: 'す' }, { text: 'ぐはStraight！' }], en: 'Massugu is Straight!' },
            tip: 'Pick Migi (Right).',
          },
        ],
      },
      {
        id: 'ss_2',
        type: 'choice',
        npcLine: {
          romaji: 'Which word means "Left"?',
          kana: '「ひだり (Left)」は どれ？',
          kanji: '「Left」はどれ？',
          furigana: [{ text: '「Left」はどれ？' }],
          en: 'Pick the Japanese word for Left.',
        },
        prompt: 'Pick "Left".',
        phraseIds: ['p_hidari'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: { romaji: 'Hidari', kana: 'ひだり', kanji: '左', furigana: [{ text: '左', rt: 'ひだり' }], en: 'Left' },
            feedbackJp: { romaji: 'Batchiri!', kana: 'ばっちり！', kanji: 'ばっちり！', furigana: [{ text: 'ばっちり！' }], en: 'Spot on!' },
            tip: 'Hidari = Left!',
          },
          {
            id: 'b',
            correct: false,
            jp: { romaji: 'Migi', kana: 'みぎ', kanji: '右', furigana: [{ text: '右', rt: 'みぎ' }], en: 'Right' },
            feedbackJp: { romaji: 'Migi is Right!', kana: 'みぎは Right！', kanji: '右はRight！', furigana: [{ text: '右', rt: 'みぎ' }, { text: 'はRight！' }], en: 'Migi is Right!' },
            tip: 'Pick Hidari (Left).',
          },
          {
            id: 'c',
            correct: false,
            jp: { romaji: 'Massugu', kana: 'まっすぐ', kanji: '真っ直ぐ', furigana: [{ text: '真', rt: 'ま' }, { text: 'っ' }, { text: '直', rt: 'す' }, { text: 'ぐ' }], en: 'Straight' },
            feedbackJp: { romaji: 'Massugu is Straight!', kana: 'まっすぐは Straight！', kanji: '真っ直ぐはStraight！', furigana: [{ text: '真', rt: 'ま' }, { text: 'っ' }, { text: '直', rt: 'す' }, { text: 'ぐはStraight！' }], en: 'Massugu is Straight!' },
            tip: 'Pick Hidari (Left).',
          },
        ],
      },
      {
        id: 'ss_3',
        type: 'choice',
        npcLine: {
          romaji: 'Last one: "Straight ahead"?',
          kana: 'さいご： 「まっすぐ (Straight)」は どれ？',
          kanji: '最後：「Straight」はどれ？',
          furigana: [{ text: '最後', rt: 'さいご' }, { text: '：「Straight」はどれ？' }],
          en: 'Pick the Japanese word for Straight ahead.',
        },
        prompt: 'Pick "Straight ahead".',
        phraseIds: ['p_massugu'],
        choices: [
          {
            id: 'a',
            correct: true,
            jp: { romaji: 'Massugu', kana: 'まっすぐ', kanji: '真っ直ぐ', furigana: [{ text: '真', rt: 'ま' }, { text: 'っ' }, { text: '直', rt: 'す' }, { text: 'ぐ' }], en: 'Straight ahead' },
            feedbackJp: { romaji: 'Kanpeki! Bonus ★!', kana: 'かんぺき！ ボーナス ★！', kanji: '完璧！ボーナス ★！', furigana: [{ text: '完璧', rt: 'かんぺき' }, { text: '！ボーナス ★！' }], en: 'Perfect! Bonus Star earned!' },
            tip: 'Migi (right), Hidari (left), Massugu (straight)!',
          },
          {
            id: 'b',
            correct: false,
            jp: { romaji: 'Migi', kana: 'みぎ', kanji: '右', furigana: [{ text: '右', rt: 'みぎ' }], en: 'Right' },
            feedbackJp: { romaji: 'Migi is Right!', kana: 'みぎは Right！', kanji: '右はRight！', furigana: [{ text: '右', rt: 'みぎ' }, { text: 'はRight！' }], en: 'Migi is Right!' },
            tip: 'Pick Massugu.',
          },
          {
            id: 'c',
            correct: false,
            jp: { romaji: 'Hidari', kana: 'ひだり', kanji: '左', furigana: [{ text: '左', rt: 'ひだり' }], en: 'Left' },
            feedbackJp: { romaji: 'Hidari is Left!', kana: 'ひだりは Left！', kanji: '左はLeft！', furigana: [{ text: '左', rt: 'ひだり' }, { text: 'はLeft！' }], en: 'Hidari is Left!' },
            tip: 'Pick Massugu.',
          },
        ],
      },
    ],
  },
};

export const STUDY_MODULES = [
  {
    id: 'lesson_kudasai',
    title: 'The Magic Word: Kudasai (Please)',
    jpSubtitle: 'ください の つかいかた',
    summary:
      'If you only know ONE pattern in Japan, learn this! Name any item, then add "kudasai" ("please give me") at the end.',
    keyRules: [
      'Matcha, kudasai → "Matcha, please."',
      'Mizu, kudasai → "Water, please."',
      'Kore, kudasai → "This one, please." (just point!)',
      'Kippu, kudasai → "A ticket, please."',
    ],
    examples: ['p_matcha_kudasai', 'p_mizu_kudasai', 'p_kore_kudasai', 'p_kippu_kudasai'],
  },
  {
    id: 'lesson_first_words',
    title: 'Your First 4 Everyday Words',
    jpSubtitle: 'まいにち の ことば',
    summary:
      'Four short, friendly words that will get you smiling conversations everywhere in Japan.',
    keyRules: [
      'Konnichiwa! → "Hello!" (daytime greeting)',
      'Sumimasen! → "Excuse me!" (polite way to get attention)',
      'Oishii! → "Delicious!"',
      'Arigatou! → "Thank you!"',
    ],
    examples: ['p_konnichiwa', 'p_sumimasen', 'p_oishii', 'p_arigatou'],
  },
  {
    id: 'lesson_questions',
    title: 'Two Tiny Questions: How Much & Where?',
    jpSubtitle: 'いくら と どこ',
    summary:
      'Ask prices and find places using just two key words: "ikura" (how much) and "doko" (where).',
    keyRules: [
      'Ikura desu ka? → "How much is it?"',
      'Eki wa doko? → "Where is the station?"',
      'Swap "Eki" for any place + "wa doko?" to ask where it is!',
    ],
    examples: ['p_ikura', 'p_eki_doko'],
  },
  {
    id: 'lesson_counting_directions',
    title: 'Counting 1–3 & Directions',
    jpSubtitle: 'かず と みちあんない',
    summary:
      'Count items easily and understand simple directions right away.',
    keyRules: [
      'Hitotsu (1), Futatsu (2), Mittsu (3)',
      'Migi → Right ("migi" has "ig" like "r-ig-ht"!)',
      'Hidari → Left',
      'Massugu → Straight ahead',
    ],
    examples: ['p_hitotsu', 'p_futatsu', 'p_migi', 'p_hidari', 'p_massugu'],
  },
];

export const KANA_ROWS = [
  {
    label: 'Vowels',
    cells: [
      { h: 'あ', k: 'ア', r: 'a' },
      { h: 'い', k: 'イ', r: 'i' },
      { h: 'う', k: 'ウ', r: 'u' },
      { h: 'え', k: 'エ', r: 'e' },
      { h: 'お', k: 'オ', r: 'o' },
    ],
  },
  {
    label: 'K',
    cells: [
      { h: 'か', k: 'カ', r: 'ka' },
      { h: 'き', k: 'キ', r: 'ki' },
      { h: 'く', k: 'ク', r: 'ku' },
      { h: 'け', k: 'ケ', r: 'ke' },
      { h: 'こ', k: 'コ', r: 'ko' },
    ],
  },
  {
    label: 'S',
    cells: [
      { h: 'さ', k: 'サ', r: 'sa' },
      { h: 'し', k: 'シ', r: 'shi' },
      { h: 'す', k: 'ス', r: 'su' },
      { h: 'せ', k: 'セ', r: 'se' },
      { h: 'そ', k: 'ソ', r: 'so' },
    ],
  },
  {
    label: 'T',
    cells: [
      { h: 'た', k: 'タ', r: 'ta' },
      { h: 'ち', k: 'チ', r: 'chi' },
      { h: 'つ', k: 'ツ', r: 'tsu' },
      { h: 'て', k: 'テ', r: 'te' },
      { h: 'と', k: 'ト', r: 'to' },
    ],
  },
  {
    label: 'N',
    cells: [
      { h: 'な', k: 'ナ', r: 'na' },
      { h: 'に', k: 'ニ', r: 'ni' },
      { h: 'ぬ', k: 'ヌ', r: 'nu' },
      { h: 'ね', k: 'ネ', r: 'ne' },
      { h: 'の', k: 'ノ', r: 'no' },
    ],
  },
  {
    label: 'H',
    cells: [
      { h: 'は', k: 'ハ', r: 'ha' },
      { h: 'ひ', k: 'ヒ', r: 'hi' },
      { h: 'ふ', k: 'フ', r: 'fu' },
      { h: 'へ', k: 'ヘ', r: 'he' },
      { h: 'ほ', k: 'ホ', r: 'ho' },
    ],
  },
  {
    label: 'M',
    cells: [
      { h: 'ま', k: 'マ', r: 'ma' },
      { h: 'み', k: 'ミ', r: 'mi' },
      { h: 'む', k: 'ム', r: 'mu' },
      { h: 'め', k: 'メ', r: 'me' },
      { h: 'も', k: 'モ', r: 'mo' },
    ],
  },
  {
    label: 'Y',
    cells: [
      { h: 'や', k: 'ヤ', r: 'ya' },
      null,
      { h: 'ゆ', k: 'ユ', r: 'yu' },
      null,
      { h: 'よ', k: 'ヨ', r: 'yo' },
    ],
  },
  {
    label: 'R',
    cells: [
      { h: 'ら', k: 'ラ', r: 'ra' },
      { h: 'り', k: 'リ', r: 'ri' },
      { h: 'る', k: 'ル', r: 'ru' },
      { h: 'れ', k: 'レ', r: 're' },
      { h: 'ろ', k: 'ロ', r: 'ro' },
    ],
  },
  {
    label: 'W / N',
    cells: [
      { h: 'わ', k: 'ワ', r: 'wa' },
      null,
      { h: 'を', k: 'ヲ', r: 'wo' },
      null,
      { h: 'ん', k: 'ン', r: 'n' },
    ],
  },
];
