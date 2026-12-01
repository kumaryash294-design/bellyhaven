(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.BellyHavenBabyNames = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const FREE_LETTERS = Object.freeze(['A', 'K', 'M', 'R', 'S']);
  const ALL_LETTERS = Object.freeze('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

  const RAW_DIRECTORY = {
    A: [
      { name: 'Aanya', category: 'girl', meaning: 'Graceful, inexhaustible favor', origin: 'Indian' },
      { name: 'Ananya', category: 'girl', meaning: 'Matchless, unique', origin: 'Sanskrit' },
      { name: 'Aria', category: 'girl', meaning: 'Gentle melody, noble', origin: 'Global' },
      { name: 'Amara', category: 'girl', meaning: 'Eternal grace & love', origin: 'Global / Sanskrit' },
      { name: 'Aarav', category: 'boy', meaning: 'Peaceful, calm wisdom', origin: 'Indian' },
      { name: 'Advait', category: 'boy', meaning: 'Unique, undivided spirit', origin: 'Sanskrit' },
      { name: 'Arjun', category: 'boy', meaning: 'Bright, shining & brave', origin: 'Indian' },
      { name: 'Ayaan', category: 'boy', meaning: 'Gift of God, bright path', origin: 'Indian / Global' },
      { name: 'Arya', category: 'neutral', meaning: 'Noble, honorable heart', origin: 'Sanskrit / Global' }
    ],
    B: [
      { name: 'Bhavya', category: 'girl', meaning: 'Grand, radiant, splendid', origin: 'Sanskrit' },
      { name: 'Bhumi', category: 'girl', meaning: 'Earth, grounded strength', origin: 'Indian' },
      { name: 'Bella', category: 'girl', meaning: 'Lovely, graceful beauty', origin: 'Italian' },
      { name: 'Brielle', category: 'girl', meaning: 'Strong & devoted', origin: 'French' },
      { name: 'Bhuvan', category: 'boy', meaning: 'The world, luminous universe', origin: 'Sanskrit' },
      { name: 'Bodhi', category: 'boy', meaning: 'Awakening, gentle wisdom', origin: 'Sanskrit' },
      { name: 'Benjamin', category: 'boy', meaning: 'Beloved child, right-hand blessing', origin: 'Global' },
      { name: 'Blair', category: 'neutral', meaning: 'Calm open meadow', origin: 'Scottish' }
    ],
    C: [
      { name: 'Charvi', category: 'girl', meaning: 'Graceful, lovely girl', origin: 'Sanskrit' },
      { name: 'Chahat', category: 'girl', meaning: 'Deep affection, cherished wish', origin: 'Indian' },
      { name: 'Clara', category: 'girl', meaning: 'Bright, clear-hearted', origin: 'Latin' },
      { name: 'Chloe', category: 'girl', meaning: 'Fresh green bloom', origin: 'Greek' },
      { name: 'Chirag', category: 'boy', meaning: 'Guiding lamp, inner light', origin: 'Indian' },
      { name: 'Caleb', category: 'boy', meaning: 'Faithful & whole-hearted', origin: 'Global' },
      { name: 'Cyrus', category: 'boy', meaning: 'Sun-like, warm leader', origin: 'Persian' },
      { name: 'Charlie', category: 'neutral', meaning: 'Free-spirited & gentle', origin: 'Global' }
    ],
    D: [
      { name: 'Diya', category: 'girl', meaning: 'Warm glowing lamp', origin: 'Indian' },
      { name: 'Divya', category: 'girl', meaning: 'Divine radiance', origin: 'Sanskrit' },
      { name: 'Dhwani', category: 'girl', meaning: 'Sweet musical note', origin: 'Indian' },
      { name: 'Delilah', category: 'girl', meaning: 'Delicate & gentle', origin: 'Global' },
      { name: 'Dev', category: 'boy', meaning: 'Divine light, pure', origin: 'Sanskrit' },
      { name: 'Darsh', category: 'boy', meaning: 'Sight of the new moon', origin: 'Indian' },
      { name: 'Dhruv', category: 'boy', meaning: 'Steadfast Pole Star', origin: 'Sanskrit' },
      { name: 'Dylan', category: 'neutral', meaning: 'Child of the ocean wave', origin: 'Welsh' }
    ],
    E: [
      { name: 'Esha', category: 'girl', meaning: 'Desire, pure grace', origin: 'Sanskrit' },
      { name: 'Elena', category: 'girl', meaning: 'Shining sunbeam', origin: 'Global' },
      { name: 'Elina', category: 'girl', meaning: 'Pure light & intelligent', origin: 'Indian / Greek' },
      { name: 'Emma', category: 'girl', meaning: 'Whole, nurturing universe', origin: 'Global' },
      { name: 'Eshan', category: 'boy', meaning: 'Worthy, peaceful grace', origin: 'Sanskrit' },
      { name: 'Ekansh', category: 'boy', meaning: 'Complete, unified whole', origin: 'Indian' },
      { name: 'Ethan', category: 'boy', meaning: 'Strong, enduring, steady', origin: 'Global' },
      { name: 'Eden', category: 'neutral', meaning: 'Place of calm & delight', origin: 'Global' }
    ],
    F: [
      { name: 'Falak', category: 'girl', meaning: 'Open sky & horizon', origin: 'Indian' },
      { name: 'Freya', category: 'girl', meaning: 'Noble lady of spring', origin: 'Nordic' },
      { name: 'Fiona', category: 'girl', meaning: 'Fair, pure & serene', origin: 'Celtic' },
      { name: 'Farhan', category: 'boy', meaning: 'Joyful, glad heart', origin: 'Indian / Arabic' },
      { name: 'Finn', category: 'boy', meaning: 'Fair, bright & adventurous', origin: 'Irish' },
      { name: 'Felix', category: 'boy', meaning: 'Happy, fortunate, blessed', origin: 'Latin' },
      { name: 'Frankie', category: 'neutral', meaning: 'Truthful & free', origin: 'Global' }
    ],
    G: [
      { name: 'Gauri', category: 'girl', meaning: 'Radiant, golden warmth', origin: 'Sanskrit' },
      { name: 'Gia', category: 'girl', meaning: 'Gracious gift of life', origin: 'Global' },
      { name: 'Grace', category: 'girl', meaning: 'Kindness, elegance, blessing', origin: 'English' },
      { name: 'Gautam', category: 'boy', meaning: 'Remover of darkness, enlightened', origin: 'Sanskrit' },
      { name: 'Gaurav', category: 'boy', meaning: 'Pride, quiet honor', origin: 'Indian' },
      { name: 'Gabriel', category: 'boy', meaning: 'Gentle strength', origin: 'Global' },
      { name: 'Gyan', category: 'boy', meaning: 'Deep wisdom & clarity', origin: 'Sanskrit' }
    ],
    H: [
      { name: 'Heer', category: 'girl', meaning: 'Precious diamond, beloved', origin: 'Indian' },
      { name: 'Hridya', category: 'girl', meaning: 'Close to the heart', origin: 'Sanskrit' },
      { name: 'Hazel', category: 'girl', meaning: 'Warm golden wisdom', origin: 'English' },
      { name: 'Hannah', category: 'girl', meaning: 'Favor, gentle grace', origin: 'Global' },
      { name: 'Hriday', category: 'boy', meaning: 'Kind heart & soul', origin: 'Sanskrit' },
      { name: 'Harsh', category: 'boy', meaning: 'Pure joy & happiness', origin: 'Indian' },
      { name: 'Henry', category: 'boy', meaning: 'Keeper of the warm home', origin: 'Global' },
      { name: 'Harper', category: 'neutral', meaning: 'Gentle harp musician', origin: 'English' }
    ],
    I: [
      { name: 'Ira', category: 'girl', meaning: 'Watchful earth, serene', origin: 'Sanskrit' },
      { name: 'Inaya', category: 'girl', meaning: 'Caring, empathy & grace', origin: 'Indian / Arabic' },
      { name: 'Isla', category: 'girl', meaning: 'Calm island breeze', origin: 'Scottish' },
      { name: 'Iris', category: 'girl', meaning: 'Rainbow flower of hope', origin: 'Greek' },
      { name: 'Ishaan', category: 'boy', meaning: 'The sun, generous spirit', origin: 'Sanskrit' },
      { name: 'Ivaan', category: 'boy', meaning: 'Gracious gift, ruler of sun', origin: 'Indian / Slavic' },
      { name: 'Isaac', category: 'boy', meaning: 'One who brings laughter', origin: 'Global' },
      { name: 'Indi', category: 'neutral', meaning: 'Deep indigo sky, independent', origin: 'Global' }
    ],
    J: [
      { name: 'Jiya', category: 'girl', meaning: 'Sweetheart, life force', origin: 'Indian' },
      { name: 'Jhanvi', category: 'girl', meaning: 'Sacred flowing river', origin: 'Sanskrit' },
      { name: 'Jasmine', category: 'girl', meaning: 'Fragrant white blossom', origin: 'Global / Persian' },
      { name: 'Jai', category: 'boy', meaning: 'Triumph, joyful victory', origin: 'Indian' },
      { name: 'Jash', category: 'boy', meaning: 'Good fame & celebration', origin: 'Indian' },
      { name: 'Julian', category: 'boy', meaning: 'Youthful, soft-hearted', origin: 'Latin' },
      { name: 'James', category: 'boy', meaning: 'Steady & loyal protector', origin: 'Global' },
      { name: 'Jordan', category: 'neutral', meaning: 'Flowing gentle stream', origin: 'Global' }
    ],
    K: [
      { name: 'Kavya', category: 'girl', meaning: 'Poetic beauty & grace', origin: 'Sanskrit' },
      { name: 'Kiara', category: 'girl', meaning: 'Bright, clear-headed & dusky blossom', origin: 'Indian / Global' },
      { name: 'Kashvi', category: 'girl', meaning: 'Shining, luminous', origin: 'Indian' },
      { name: 'Kuhu', category: 'girl', meaning: 'Sweet song of the koel bird', origin: 'Sanskrit' },
      { name: 'Kabir', category: 'boy', meaning: 'Great, wise & gentle poet', origin: 'Indian' },
      { name: 'Kiaan', category: 'boy', meaning: 'Grace of God, ancient royal', origin: 'Indian / Global' },
      { name: 'Krish', category: 'boy', meaning: 'Charming, joyful soul', origin: 'Sanskrit' },
      { name: 'Kai', category: 'neutral', meaning: 'Ocean wave, keeper of calm', origin: 'Global' }
    ],
    L: [
      { name: 'Lavanya', category: 'girl', meaning: 'Radiant grace & beauty', origin: 'Sanskrit' },
      { name: 'Layla', category: 'girl', meaning: 'Starry peaceful night', origin: 'Global' },
      { name: 'Lily', category: 'girl', meaning: 'Pure blossom, gentle innocence', origin: 'English' },
      { name: 'Luna', category: 'girl', meaning: 'Soft glowing moon', origin: 'Latin' },
      { name: 'Lakshya', category: 'boy', meaning: 'Focused aim & purpose', origin: 'Sanskrit' },
      { name: 'Leo', category: 'boy', meaning: 'Brave & warm-hearted lion', origin: 'Latin' },
      { name: 'Liam', category: 'boy', meaning: 'Resolute guardian', origin: 'Irish' },
      { name: 'Logan', category: 'neutral', meaning: 'Little tranquil hollow', origin: 'Scottish' }
    ],
    M: [
      { name: 'Myra', category: 'girl', meaning: 'Beloved, sweet fragrance', origin: 'Indian / Global' },
      { name: 'Meera', category: 'girl', meaning: 'Devoted, ocean of peace', origin: 'Sanskrit' },
      { name: 'Maya', category: 'girl', meaning: 'Creative magic, springtime blossom', origin: 'Sanskrit / Global' },
      { name: 'Mahi', category: 'girl', meaning: 'Great earth, gentle river', origin: 'Indian' },
      { name: 'Mihir', category: 'boy', meaning: 'Warm morning sun', origin: 'Sanskrit' },
      { name: 'Milo', category: 'boy', meaning: 'Gracious, merciful & calm', origin: 'Global' },
      { name: 'Manan', category: 'boy', meaning: 'Thoughtful reflection', origin: 'Indian' },
      { name: 'Milan', category: 'neutral', meaning: 'Joyful union, dear one', origin: 'Sanskrit / Slavic' }
    ],
    N: [
      { name: 'Naira', category: 'girl', meaning: 'Shining starry light', origin: 'Indian / Arabic' },
      { name: 'Navya', category: 'girl', meaning: 'Fresh, praiseworthy & bright', origin: 'Sanskrit' },
      { name: 'Nitya', category: 'girl', meaning: 'Eternal & constant calm', origin: 'Indian' },
      { name: 'Nora', category: 'girl', meaning: 'Warm honor & light', origin: 'Global' },
      { name: 'Neev', category: 'boy', meaning: 'Strong, loving foundation', origin: 'Indian' },
      { name: 'Nikhil', category: 'boy', meaning: 'Complete, boundless universe', origin: 'Sanskrit' },
      { name: 'Noah', category: 'boy', meaning: 'Rest, comfort & peace', origin: 'Global' },
      { name: 'Noor', category: 'neutral', meaning: 'Divine gentle radiance', origin: 'Indian / Arabic' }
    ],
    O: [
      { name: 'Ojasvi', category: 'girl', meaning: 'Bright, energetic radiance', origin: 'Sanskrit' },
      { name: 'Olivia', category: 'girl', meaning: 'Olive branch of peace', origin: 'Latin' },
      { name: 'Ophelia', category: 'girl', meaning: 'Kind helper', origin: 'Greek' },
      { name: 'Om', category: 'boy', meaning: 'Sacred sound of peace', origin: 'Sanskrit' },
      { name: 'Ojas', category: 'boy', meaning: 'Vitality, inner glow', origin: 'Sanskrit' },
      { name: 'Oliver', category: 'boy', meaning: 'Peaceful olive tree', origin: 'Global' },
      { name: 'Owen', category: 'boy', meaning: 'Noble & well-born', origin: 'Welsh' }
    ],
    P: [
      { name: 'Pari', category: 'girl', meaning: 'Gentle angel, fairy-like', origin: 'Indian' },
      { name: 'Prisha', category: 'girl', meaning: 'Beloved gift from God', origin: 'Sanskrit' },
      { name: 'Palak', category: 'girl', meaning: 'Tender blink of affection', origin: 'Indian' },
      { name: 'Poppy', category: 'girl', meaning: 'Bright, cheerful flower', origin: 'English' },
      { name: 'Pranav', category: 'boy', meaning: 'Sacred calm syllable', origin: 'Sanskrit' },
      { name: 'Parth', category: 'boy', meaning: 'Focus-driven & noble', origin: 'Indian' },
      { name: 'Parker', category: 'neutral', meaning: 'Keeper of the green park', origin: 'English' }
    ],
    Q: [
      { name: 'Quincy', category: 'neutral', meaning: 'Balanced & graceful fifth', origin: 'French' },
      { name: 'Quinn', category: 'neutral', meaning: 'Wise counsel & calm intelligence', origin: 'Irish' },
      { name: 'Qiana', category: 'girl', meaning: 'Silky, gracious & soft', origin: 'Global' },
      { name: 'Queenie', category: 'girl', meaning: 'Poised royal grace', origin: 'English' },
      { name: 'Qais', category: 'boy', meaning: 'Steady, thoughtful heart', origin: 'Arabic' },
      { name: 'Quentin', category: 'boy', meaning: 'Resolute & grounded', origin: 'Latin' }
    ],
    R: [
      { name: 'Rhea', category: 'girl', meaning: 'Flowing stream, gentle melody', origin: 'Greek / Indian' },
      { name: 'Riya', category: 'girl', meaning: 'Sweet singer, graceful', origin: 'Sanskrit' },
      { name: 'Ruhani', category: 'girl', meaning: 'Spiritual, soulful peace', origin: 'Indian' },
      { name: 'Ruby', category: 'girl', meaning: 'Warm precious gem', origin: 'Latin' },
      { name: 'Reyansh', category: 'boy', meaning: 'First ray of morning sunlight', origin: 'Sanskrit' },
      { name: 'Riaan', category: 'boy', meaning: 'Little king, peaceful dawn', origin: 'Indian / Irish' },
      { name: 'Rohan', category: 'boy', meaning: 'Ascending, healing sandalwood', origin: 'Sanskrit' },
      { name: 'Rowan', category: 'neutral', meaning: 'Little red-berried tree of protection', origin: 'Celtic' }
    ],
    S: [
      { name: 'Saanvi', category: 'girl', meaning: 'Radiant, followed by fortune', origin: 'Sanskrit' },
      { name: 'Siya', category: 'girl', meaning: 'Graceful, gentle earth blossom', origin: 'Indian' },
      { name: 'Shanaya', category: 'girl', meaning: 'First ray of the sun, eminent', origin: 'Indian' },
      { name: 'Sofia', category: 'girl', meaning: 'Calm wisdom', origin: 'Global' },
      { name: 'Shaurya', category: 'boy', meaning: 'Quiet courage & bravery', origin: 'Sanskrit' },
      { name: 'Samar', category: 'boy', meaning: 'Evening breeze, steadfast friend', origin: 'Indian / Arabic' },
      { name: 'Siddharth', category: 'boy', meaning: 'One who fulfills calm purpose', origin: 'Sanskrit' },
      { name: 'Sam', category: 'neutral', meaning: 'Heard from the heart', origin: 'Global' }
    ],
    T: [
      { name: 'Tara', category: 'girl', meaning: 'Shining star', origin: 'Sanskrit / Irish' },
      { name: 'Tanvi', category: 'girl', meaning: 'Delicate & slender grace', origin: 'Sanskrit' },
      { name: 'Tiara', category: 'girl', meaning: 'Crowned blossom', origin: 'Global' },
      { name: 'Tessa', category: 'girl', meaning: 'Warm harvest blessing', origin: 'Greek' },
      { name: 'Tanish', category: 'boy', meaning: 'Ambition & jewel-like brightness', origin: 'Sanskrit' },
      { name: 'Tejas', category: 'boy', meaning: 'Lustrous inner radiance', origin: 'Sanskrit' },
      { name: 'Theo', category: 'boy', meaning: 'Gracious divine gift', origin: 'Greek' },
      { name: 'Taylor', category: 'neutral', meaning: 'Thoughtful maker', origin: 'Global' }
    ],
    U: [
      { name: 'Urvi', category: 'girl', meaning: 'Wide nurturing earth', origin: 'Sanskrit' },
      { name: 'Uma', category: 'girl', meaning: 'Tranquility & golden light', origin: 'Sanskrit' },
      { name: 'Udisha', category: 'girl', meaning: 'First light of the dawn', origin: 'Indian' },
      { name: 'Utkarsh', category: 'boy', meaning: 'Awakening & steady upliftment', origin: 'Sanskrit' },
      { name: 'Uday', category: 'boy', meaning: 'Rising sun, fresh beginning', origin: 'Sanskrit' },
      { name: 'Umar', category: 'boy', meaning: 'Flourishing long life', origin: 'Arabic' }
    ],
    V: [
      { name: 'Vanya', category: 'girl', meaning: 'Gracious gift from the forest', origin: 'Sanskrit / Slavic' },
      { name: 'Vamika', category: 'girl', meaning: 'Graceful & cherished', origin: 'Sanskrit' },
      { name: 'Vedika', category: 'girl', meaning: 'Full of gentle wisdom', origin: 'Sanskrit' },
      { name: 'Violet', category: 'girl', meaning: 'Sweet blooming flower', origin: 'English' },
      { name: 'Vivaan', category: 'boy', meaning: 'Full of life & dawn rays', origin: 'Sanskrit' },
      { name: 'Vihaan', category: 'boy', meaning: 'Golden dawn, new beginning', origin: 'Sanskrit' },
      { name: 'Veer', category: 'boy', meaning: 'Brave & kind protector', origin: 'Indian' },
      { name: 'Vale', category: 'neutral', meaning: 'Calm green valley', origin: 'Latin' }
    ],
    W: [
      { name: 'Willow', category: 'girl', meaning: 'Graceful, resilient & serene', origin: 'English' },
      { name: 'Wren', category: 'girl', meaning: 'Little joyful songbird', origin: 'English' },
      { name: 'Wafa', category: 'girl', meaning: 'Faithful & sincere heart', origin: 'Arabic' },
      { name: 'Wyatt', category: 'boy', meaning: 'Gentle strength & courage', origin: 'English' },
      { name: 'William', category: 'boy', meaning: 'Steadfast protector', origin: 'Global' },
      { name: 'Wesley', category: 'boy', meaning: 'Peaceful western meadow', origin: 'English' }
    ],
    X: [
      { name: 'Xena', category: 'girl', meaning: 'Warm, welcoming guest', origin: 'Greek' },
      { name: 'Xyla', category: 'girl', meaning: 'Dwellings of the calm woods', origin: 'Greek' },
      { name: 'Xiomara', category: 'girl', meaning: 'Ready & bright spirit', origin: 'Spanish' },
      { name: 'Xavier', category: 'boy', meaning: 'Bright new home', origin: 'Global' },
      { name: 'Xander', category: 'boy', meaning: 'Gentle defender', origin: 'Greek' }
    ],
    Y: [
      { name: 'Yashvi', category: 'girl', meaning: 'Shining with grace & fame', origin: 'Indian' },
      { name: 'Yamini', category: 'girl', meaning: 'Starry peaceful night', origin: 'Sanskrit' },
      { name: 'Yara', category: 'girl', meaning: 'Small butterfly, water blossom', origin: 'Global' },
      { name: 'Yug', category: 'boy', meaning: 'New golden era', origin: 'Sanskrit' },
      { name: 'Yuvraj', category: 'boy', meaning: 'Young noble prince', origin: 'Indian' },
      { name: 'Yash', category: 'boy', meaning: 'Splendor & quiet honor', origin: 'Sanskrit' }
    ],
    Z: [
      { name: 'Zara', category: 'girl', meaning: 'Blooming flower, radiance', origin: 'Global / Arabic' },
      { name: 'Zoya', category: 'girl', meaning: 'Alive, joyful heart', origin: 'Indian / Global' },
      { name: 'Zoe', category: 'girl', meaning: 'Pure vibrant life', origin: 'Greek' },
      { name: 'Zayan', category: 'boy', meaning: 'Graceful beauty & bright ornament', origin: 'Indian / Arabic' },
      { name: 'Zane', category: 'boy', meaning: 'Gracious gift', origin: 'Global' },
      { name: 'Zain', category: 'boy', meaning: 'Kindness, excellence & beauty', origin: 'Arabic / Global' },
      { name: 'Zion', category: 'neutral', meaning: 'Peaceful sanctuary', origin: 'Global' }
    ]
  };

  function normalizeLetter(letter) {
    if (typeof letter !== 'string') return 'A';
    const clean = letter.trim().toUpperCase().slice(0, 1);
    return ALL_LETTERS.includes(clean) ? clean : 'A';
  }

  function isLetterUnlocked(letter, isPro) {
    if (isPro) return true;
    const norm = normalizeLetter(letter);
    return FREE_LETTERS.includes(norm);
  }

  function filterByCategory(entries, category) {
    if (!Array.isArray(entries)) return [];
    if (category === 'girl' || category === 'boy' || category === 'neutral') {
      return entries.filter((item) => item.category === category);
    }
    return entries.slice();
  }

  function getLetterEntries(letter, options = {}) {
    const norm = normalizeLetter(letter);
    const isPro = Boolean(options.isPro);
    const category = options.category || 'all';
    const unlocked = isLetterUnlocked(norm, isPro);
    const rawList = RAW_DIRECTORY[norm] || [];
    const filtered = filterByCategory(rawList, category).map((item) => ({
      name: item.name,
      category: item.category,
      meaning: item.meaning,
      origin: item.origin,
      letter: norm
    }));

    return {
      letter: norm,
      unlocked,
      totalCount: filtered.length,
      names: unlocked ? filtered : [],
      teasers: unlocked ? [] : filtered.slice(0, 2)
    };
  }

  function searchDirectory(query, options = {}) {
    const cleanQ = typeof query === 'string' ? query.trim().toLowerCase() : '';
    const isPro = Boolean(options.isPro);
    const category = options.category || 'all';
    const matches = [];
    const lockedLettersSet = new Set();
    let lockedCount = 0;

    ALL_LETTERS.forEach((letter) => {
      const unlocked = isLetterUnlocked(letter, isPro);
      const list = filterByCategory(RAW_DIRECTORY[letter] || [], category);
      list.forEach((item) => {
        const hit =
          !cleanQ ||
          item.name.toLowerCase().includes(cleanQ) ||
          item.meaning.toLowerCase().includes(cleanQ) ||
          item.origin.toLowerCase().includes(cleanQ);
        if (!hit) return;
        if (unlocked) {
          matches.push({
            name: item.name,
            category: item.category,
            meaning: item.meaning,
            origin: item.origin,
            letter
          });
        } else {
          lockedCount++;
          lockedLettersSet.add(letter);
        }
      });
    });

    return {
      matches,
      lockedCount,
      lockedLetters: Array.from(lockedLettersSet)
    };
  }

  function getAlphabetSummary(isPro) {
    return ALL_LETTERS.map((letter) => {
      const list = RAW_DIRECTORY[letter] || [];
      return {
        letter,
        unlocked: isLetterUnlocked(letter, Boolean(isPro)),
        count: list.length
      };
    });
  }

  return {
    FREE_LETTERS,
    ALL_LETTERS,
    isLetterUnlocked,
    getLetterEntries,
    searchDirectory,
    getAlphabetSummary
  };
});
