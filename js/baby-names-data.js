(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.BellyHavenBabyNames = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const FREE_LETTERS = Object.freeze(['A', 'K', 'M', 'R', 'S']);
  const FREE_NAMES_PER_LETTER = 15;
  const ALL_LETTERS = Object.freeze('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

  // Curated US & European Girl, Boy, and Neutral names (First 15 per Free letter are Free; extra entries & B-Z unlock with Blossom PRO)
  const RAW_DIRECTORY = {
    A: [
      { name: 'Amelia', category: 'girl', meaning: 'Industrious, striving & sweet grace', origin: 'Germanic / UK' },
      { name: 'Alexander', category: 'boy', meaning: 'Defender & protector of people', origin: 'Greek' },
      { name: 'Ava', category: 'girl', meaning: 'Like a gentle bird, vibrant life', origin: 'Latin / US' },
      { name: 'Arthur', category: 'boy', meaning: 'Noble, courageous guardian', origin: 'Celtic / UK' },
      { name: 'Aria', category: 'girl', meaning: 'Sweet melody, solo song', origin: 'Italian' },
      { name: 'Asher', category: 'boy', meaning: 'Happy, fortunate & blessed', origin: 'Hebrew / US' },
      { name: 'Alice', category: 'girl', meaning: 'Noble & kind-hearted', origin: 'French / English' },
      { name: 'Andrew', category: 'boy', meaning: 'Strong & brave spirit', origin: 'Greek / Scottish' },
      { name: 'Aurora', category: 'girl', meaning: 'Golden dawn light', origin: 'Latin / Nordic' },
      { name: 'Adam', category: 'boy', meaning: 'Grounded earth, first light', origin: 'European Classic' },
      { name: 'Abigail', category: 'girl', meaning: 'Father\'s joy & comfort', origin: 'Hebrew / US' },
      { name: 'Austin', category: 'boy', meaning: 'Great, dignified & warm', origin: 'English / US' },
      { name: 'Audrey', category: 'girl', meaning: 'Noble quiet strength', origin: 'English' },
      { name: 'Adrian', category: 'boy', meaning: 'Man of the sea, peaceful coast', origin: 'Latin / Spanish' },
      { name: 'Avery', category: 'neutral', meaning: 'Wise counsel & gentle ruler', origin: 'English / French' },
      { name: 'Adelaide', category: 'girl', meaning: 'Noble serenity & grace', origin: 'German / French' },
      { name: 'Atlas', category: 'boy', meaning: 'Enduring sky-bearer & explorer', origin: 'Greek' },
      { name: 'Amelie', category: 'girl', meaning: 'Warm, hardworking beauty', origin: 'French' },
      { name: 'Atticus', category: 'boy', meaning: 'Thoughtful classical scholar', origin: 'Latin / US' },
      { name: 'Anastasia', category: 'girl', meaning: 'Renewal & radiant spring', origin: 'Greek / European' },
      { name: 'August', category: 'boy', meaning: 'Magnificent, revered warmth', origin: 'Latin / German' },
      { name: 'Arabella', category: 'girl', meaning: 'Yielding to gentle prayer', origin: 'Latin / Scottish' },
      { name: 'Axel', category: 'boy', meaning: 'Father of peace', origin: 'Scandinavian' },
      { name: 'Aubrey', category: 'neutral', meaning: 'Noble ruler of calm woods', origin: 'French / English' },
      { name: 'Astrid', category: 'girl', meaning: 'Divinely beautiful star', origin: 'Nordic / Swedish' },
      { name: 'Alistair', category: 'boy', meaning: 'Defender of the hearth', origin: 'Scottish' },
      { name: 'Adele', category: 'girl', meaning: 'Noble & serene', origin: 'French / German' },
      { name: 'Archer', category: 'boy', meaning: 'Skilled bowman', origin: 'English / US' },
      { name: 'Autumn', category: 'girl', meaning: 'Golden harvest season', origin: 'Latin / US' },
      { name: 'Aaron', category: 'boy', meaning: 'High mountain strength', origin: 'European / US' },
      { name: 'Annabelle', category: 'girl', meaning: 'Beloved & graceful', origin: 'Scottish / French' },
      { name: 'Anthony', category: 'boy', meaning: 'Priceless & praiseworthy', origin: 'Roman / Italian' },
      { name: 'Amber', category: 'girl', meaning: 'Warm golden fossil jewel', origin: 'English' },
      { name: 'Aiden', category: 'boy', meaning: 'Little warm fire', origin: 'Irish' },
      { name: 'Arianna', category: 'girl', meaning: 'Most pure & silvery song', origin: 'Italian' },
      { name: 'Albert', category: 'boy', meaning: 'Noble & bright', origin: 'German / UK' }
    ],
    B: [
      { name: 'Bella', category: 'girl', meaning: 'Beautiful & warm-hearted', origin: 'Italian' },
      { name: 'Beatrice', category: 'girl', meaning: 'Bringer of joy & blessing', origin: 'Italian / UK' },
      { name: 'Brooklyn', category: 'girl', meaning: 'Gentle flowing brook', origin: 'American / Dutch' },
      { name: 'Brielle', category: 'girl', meaning: 'Strong & faithful spirit', origin: 'French' },
      { name: 'Bianca', category: 'girl', meaning: 'Pure, shining white blossom', origin: 'Italian' },
      { name: 'Bonnie', category: 'girl', meaning: 'Pretty, cheerful & sweet', origin: 'Scottish' },
      { name: 'Brooke', category: 'girl', meaning: 'Clear woodland stream', origin: 'English' },
      { name: 'Benjamin', category: 'boy', meaning: 'Beloved child, favored son', origin: 'European / US' },
      { name: 'Bennett', category: 'boy', meaning: 'Little blessed one', origin: 'English / Latin' },
      { name: 'Brooks', category: 'boy', meaning: 'By the peaceful stream', origin: 'English / US' },
      { name: 'Beau', category: 'boy', meaning: 'Handsome, charming heart', origin: 'French' },
      { name: 'Bruno', category: 'boy', meaning: 'Warm brown armor & strength', origin: 'German / Italian' },
      { name: 'Beckett', category: 'boy', meaning: 'Little brook & beehive', origin: 'Irish / English' },
      { name: 'Blake', category: 'neutral', meaning: 'Fair-haired & bright pale light', origin: 'English' },
      { name: 'Blair', category: 'neutral', meaning: 'Dweller on the calm meadow', origin: 'Scottish' }
    ],
    C: [
      { name: 'Charlotte', category: 'girl', meaning: 'Free-spirited & petite grace', origin: 'French / UK' },
      { name: 'Chloe', category: 'girl', meaning: 'Young green spring bloom', origin: 'Greek' },
      { name: 'Clara', category: 'girl', meaning: 'Bright, clear & luminous', origin: 'Latin / German' },
      { name: 'Camila', category: 'girl', meaning: 'Noble & free-born spirit', origin: 'Spanish / Latin' },
      { name: 'Celine', category: 'girl', meaning: 'Heavenly soft moonlight', origin: 'French' },
      { name: 'Cora', category: 'girl', meaning: 'Filled-heart maiden', origin: 'Greek / US' },
      { name: 'Caroline', category: 'girl', meaning: 'Joyful song of freedom', origin: 'French / US' },
      { name: 'Caleb', category: 'boy', meaning: 'Faithful & whole-hearted', origin: 'American Classic' },
      { name: 'Carter', category: 'boy', meaning: 'Dependable bearer of goods', origin: 'English / US' },
      { name: 'Charles', category: 'boy', meaning: 'Free-spirited leader', origin: 'French / UK' },
      { name: 'Cooper', category: 'boy', meaning: 'Skilled craftsperson', origin: 'English' },
      { name: 'Cole', category: 'boy', meaning: 'Victorious & steady', origin: 'English / US' },
      { name: 'Christian', category: 'boy', meaning: 'Faithful & gentle', origin: 'European Classic' },
      { name: 'Charlie', category: 'neutral', meaning: 'Warm, free & approachable', origin: 'English / US' },
      { name: 'Cameron', category: 'neutral', meaning: 'Winding river bend', origin: 'Scottish' }
    ],
    D: [
      { name: 'Daisy', category: 'girl', meaning: 'Day\'s eye, fresh meadow flower', origin: 'English' },
      { name: 'Delilah', category: 'girl', meaning: 'Delicate & gentle heart', origin: 'American / Classic' },
      { name: 'Daphne', category: 'girl', meaning: 'Laurel blossom & victory', origin: 'Greek' },
      { name: 'Diana', category: 'girl', meaning: 'Luminous & divine sky', origin: 'Latin / European' },
      { name: 'Dahlia', category: 'girl', meaning: 'Graceful valley bloom', origin: 'Scandinavian' },
      { name: 'Dorothy', category: 'girl', meaning: 'Precious gift of heaven', origin: 'Greek / UK' },
      { name: 'Delaney', category: 'girl', meaning: 'Dark challenger & noble spirit', origin: 'Irish' },
      { name: 'Daniel', category: 'boy', meaning: 'Wise, fair-minded guardian', origin: 'European / US' },
      { name: 'David', category: 'boy', meaning: 'Dearly beloved', origin: 'European Classic' },
      { name: 'Declan', category: 'boy', meaning: 'Full of goodness & warmth', origin: 'Irish' },
      { name: 'Dominic', category: 'boy', meaning: 'Devoted & steadfast', origin: 'Italian / Latin' },
      { name: 'Dawson', category: 'boy', meaning: 'Child of the beloved', origin: 'English / US' },
      { name: 'Damian', category: 'boy', meaning: 'Gentle tamer & healer', origin: 'Greek' },
      { name: 'Dylan', category: 'neutral', meaning: 'Child of the calm sea tide', origin: 'Welsh' },
      { name: 'Dakota', category: 'neutral', meaning: 'Friendly companion & ally', origin: 'American' }
    ],
    E: [
      { name: 'Emma', category: 'girl', meaning: 'Whole, nurturing universe', origin: 'Germanic / US' },
      { name: 'Evelyn', category: 'girl', meaning: 'Wished-for child & birdlight', origin: 'English' },
      { name: 'Eleanor', category: 'girl', meaning: 'Shining bright ray of light', origin: 'French / UK' },
      { name: 'Elena', category: 'girl', meaning: 'Sunlit radiance', origin: 'Spanish / Italian' },
      { name: 'Elizabeth', category: 'girl', meaning: 'Steadfast & gracious promise', origin: 'English Classic' },
      { name: 'Elodie', category: 'girl', meaning: 'White flower of the fields', origin: 'French' },
      { name: 'Emily', category: 'girl', meaning: 'Eager, kind & striving', origin: 'Latin / UK' },
      { name: 'Ethan', category: 'boy', meaning: 'Strong, enduring & steady', origin: 'American Classic' },
      { name: 'Elijah', category: 'boy', meaning: 'Steady inner strength', origin: 'American / UK' },
      { name: 'Ezra', category: 'boy', meaning: 'Gentle helper & protector', origin: 'American / Classic' },
      { name: 'Edward', category: 'boy', meaning: 'Wealthy guardian of peace', origin: 'English' },
      { name: 'Elias', category: 'boy', meaning: 'Luminous & calm leader', origin: 'Nordic / Greek' },
      { name: 'Evan', category: 'boy', meaning: 'Gracious young warrior', origin: 'Welsh / Irish' },
      { name: 'Emmett', category: 'boy', meaning: 'Universal truth & diligence', origin: 'German / English' },
      { name: 'Eden', category: 'neutral', meaning: 'Peaceful garden of delight', origin: 'European / US' }
    ],
    F: [
      { name: 'Freya', category: 'girl', meaning: 'Noble lady of spring & love', origin: 'Nordic / UK' },
      { name: 'Florence', category: 'girl', meaning: 'Blooming & flourishing life', origin: 'Latin / French' },
      { name: 'Fiona', category: 'girl', meaning: 'Fair, pure & serene', origin: 'Scottish / Irish' },
      { name: 'Faith', category: 'girl', meaning: 'Trust, hope & quiet confidence', origin: 'English / US' },
      { name: 'Felicity', category: 'girl', meaning: 'Joyful good fortune', origin: 'Latin / UK' },
      { name: 'Francesca', category: 'girl', meaning: 'Free-spirited grace', origin: 'Italian' },
      { name: 'Faye', category: 'girl', meaning: 'Enchanting fairy loyalty', origin: 'French / English' },
      { name: 'Finn', category: 'boy', meaning: 'Fair, bright & adventurous', origin: 'Irish' },
      { name: 'Felix', category: 'boy', meaning: 'Happy, fortunate & blessed', origin: 'Latin / German' },
      { name: 'Frederick', category: 'boy', meaning: 'Peaceful ruler', origin: 'German / British' },
      { name: 'Flynn', category: 'boy', meaning: 'Bright, spirited & warm', origin: 'Irish' },
      { name: 'Fletcher', category: 'boy', meaning: 'Maker of swift arrows', origin: 'English' },
      { name: 'Francis', category: 'boy', meaning: 'Free heart & gentle nature', origin: 'Italian / French' },
      { name: 'Ford', category: 'boy', meaning: 'Calm river crossing', origin: 'English / US' },
      { name: 'Frankie', category: 'neutral', meaning: 'Truthful, warm & free', origin: 'English / Italian' }
    ],
    G: [
      { name: 'Grace', category: 'girl', meaning: 'Elegance, kindness & blessing', origin: 'English / US' },
      { name: 'Georgia', category: 'girl', meaning: 'Grounded earth-keeper', origin: 'Greek / UK' },
      { name: 'Genevieve', category: 'girl', meaning: 'Warm heart of the family', origin: 'French' },
      { name: 'Gemma', category: 'girl', meaning: 'Precious jewel', origin: 'Italian / UK' },
      { name: 'Gabriella', category: 'girl', meaning: 'Gentle strength & warmth', origin: 'Italian / Spanish' },
      { name: 'Greta', category: 'girl', meaning: 'Luminous pearl', origin: 'German / Swedish' },
      { name: 'Giselle', category: 'girl', meaning: 'Graceful pledge of love', origin: 'French' },
      { name: 'Gabriel', category: 'boy', meaning: 'Gentle messenger of strength', origin: 'French / US' },
      { name: 'George', category: 'boy', meaning: 'Steady keeper of the land', origin: 'Greek / British' },
      { name: 'Grayson', category: 'boy', meaning: 'Child of the wise steward', origin: 'English / US' },
      { name: 'Gavin', category: 'boy', meaning: 'Little white hawk of clarity', origin: 'Scottish / Welsh' },
      { name: 'Graham', category: 'boy', meaning: 'Warm gravelly homestead', origin: 'Scottish' },
      { name: 'Gideon', category: 'boy', meaning: 'Strong & brave builder', origin: 'American Classic' },
      { name: 'Grant', category: 'boy', meaning: 'Tall, generous & noble', origin: 'Scottish / US' },
      { name: 'Grey', category: 'neutral', meaning: 'Calm morning mist', origin: 'English' }
    ],
    H: [
      { name: 'Harper', category: 'girl', meaning: 'Gentle harp musician', origin: 'English / US' },
      { name: 'Hazel', category: 'girl', meaning: 'Warm golden-green wisdom', origin: 'English' },
      { name: 'Hannah', category: 'girl', meaning: 'Favor & tender grace', origin: 'European / US' },
      { name: 'Hailey', category: 'girl', meaning: 'Sunny hay meadow', origin: 'English / US' },
      { name: 'Helena', category: 'girl', meaning: 'Shining torch of warmth', origin: 'Greek / German' },
      { name: 'Hallie', category: 'girl', meaning: 'Home ruler & joyful light', origin: 'English / Nordic' },
      { name: 'Hope', category: 'girl', meaning: 'Bright expectation & calm belief', origin: 'English / US' },
      { name: 'Henry', category: 'boy', meaning: 'Keeper of the warm home', origin: 'German / UK' },
      { name: 'Hudson', category: 'boy', meaning: 'Heart, mind & river explorer', origin: 'English / US' },
      { name: 'Harrison', category: 'boy', meaning: 'Son of the home guardian', origin: 'English' },
      { name: 'Hugo', category: 'boy', meaning: 'Bright heart, clear intellect', origin: 'Spanish / French' },
      { name: 'Hunter', category: 'boy', meaning: 'Alert, resourceful seeker', origin: 'American / UK' },
      { name: 'Harvey', category: 'boy', meaning: 'Eager, steadfast & worthy', origin: 'French / British' },
      { name: 'Hayes', category: 'boy', meaning: 'Sheltered hedged valley', origin: 'English / Irish' },
      { name: 'Hayden', category: 'neutral', meaning: 'Calm meadow over the hill', origin: 'English' }
    ],
    I: [
      { name: 'Isabella', category: 'girl', meaning: 'Devoted, gracious promise', origin: 'Italian / Spanish' },
      { name: 'Isla', category: 'girl', meaning: 'Peaceful island breeze', origin: 'Scottish / UK' },
      { name: 'Iris', category: 'girl', meaning: 'Rainbow blossom of hope', origin: 'Greek / French' },
      { name: 'Ivy', category: 'girl', meaning: 'Faithfulness & evergreen life', origin: 'English / US' },
      { name: 'Imogen', category: 'girl', meaning: 'Beloved innocent maiden', origin: 'Celtic / UK' },
      { name: 'Isabel', category: 'girl', meaning: 'Gracious pledge & beauty', origin: 'Spanish / Scottish' },
      { name: 'Irene', category: 'girl', meaning: 'Deep serenity & peace', origin: 'Greek / European' },
      { name: 'Isaac', category: 'boy', meaning: 'One who brings laughter', origin: 'English / Classic' },
      { name: 'Ian', category: 'boy', meaning: 'Gracious gift', origin: 'Scottish' },
      { name: 'Ivan', category: 'boy', meaning: 'Steady, gracious protector', origin: 'European' },
      { name: 'Isaiah', category: 'boy', meaning: 'Hopeful shelter & care', origin: 'American Classic' },
      { name: 'Iker', category: 'boy', meaning: 'Bringer of good news', origin: 'Spanish / Basque' },
      { name: 'Ira', category: 'boy', meaning: 'Watchful & calm spirit', origin: 'American Classic' },
      { name: 'Indigo', category: 'neutral', meaning: 'Deep twilight blue sky', origin: 'Greek / UK' },
      { name: 'Izzy', category: 'neutral', meaning: 'Joyful, friendly spark', origin: 'European / US' }
    ],
    J: [
      { name: 'Julia', category: 'girl', meaning: 'Youthful, soft-hearted glow', origin: 'Latin / European' },
      { name: 'Josephine', category: 'girl', meaning: 'Abundant joy & warmth', origin: 'French / US' },
      { name: 'Jasmine', category: 'girl', meaning: 'Fragrant white evening bloom', origin: 'English / French' },
      { name: 'Jade', category: 'girl', meaning: 'Precious green stone of calm', origin: 'Spanish / French' },
      { name: 'Juliet', category: 'girl', meaning: 'Tender & youthful beauty', origin: 'French / English' },
      { name: 'June', category: 'girl', meaning: 'Warm early summer sunshine', origin: 'Latin / US' },
      { name: 'Jocelyn', category: 'girl', meaning: 'Joyful & lighthearted', origin: 'French / German' },
      { name: 'James', category: 'boy', meaning: 'Steady, loyal protector', origin: 'Scottish / US' },
      { name: 'Jack', category: 'boy', meaning: 'Gracious, honest & lively', origin: 'English / Irish' },
      { name: 'Julian', category: 'boy', meaning: 'Youthful, warm & radiant', origin: 'Latin / German' },
      { name: 'Jacob', category: 'boy', meaning: 'Faithful & resilient supporter', origin: 'European / US' },
      { name: 'Jackson', category: 'boy', meaning: 'Child of gracious kindness', origin: 'English / US' },
      { name: 'Jasper', category: 'boy', meaning: 'Bringer of hidden treasure', origin: 'Dutch / British' },
      { name: 'Jonah', category: 'boy', meaning: 'Gentle dove of peace', origin: 'English / German' },
      { name: 'Jordan', category: 'neutral', meaning: 'Flowing tranquil river', origin: 'American / UK' }
    ],
    K: [
      { name: 'Katherine', category: 'girl', meaning: 'Pure, clear & timeless grace', origin: 'Greek / UK' },
      { name: 'Kai', category: 'boy', meaning: 'Ocean wave, keeper of calm', origin: 'Nordic / US' },
      { name: 'Kylie', category: 'girl', meaning: 'Graceful meadow & bright sky', origin: 'English / US' },
      { name: 'Kieran', category: 'boy', meaning: 'Warm-hearted & grounded', origin: 'Irish' },
      { name: 'Kinsley', category: 'girl', meaning: 'Royal sunlit meadow', origin: 'English / US' },
      { name: 'Kenneth', category: 'boy', meaning: 'Handsome, born of firelight', origin: 'Scottish' },
      { name: 'Kate', category: 'girl', meaning: 'Pure-hearted & steady', origin: 'English / Irish' },
      { name: 'Kevin', category: 'boy', meaning: 'Handsome, kind & gentle birth', origin: 'Irish' },
      { name: 'Keira', category: 'girl', meaning: 'Gentle dusky beauty', origin: 'Irish' },
      { name: 'Kilian', category: 'boy', meaning: 'Little bright sanctuary', origin: 'Irish / German' },
      { name: 'Klara', category: 'girl', meaning: 'Clear & radiant light', origin: 'Swedish / German' },
      { name: 'Knox', category: 'boy', meaning: 'Round green hilltop', origin: 'Scottish / US' },
      { name: 'Kendra', category: 'girl', meaning: 'Wise understanding & calm waters', origin: 'English / Welsh' },
      { name: 'Kingston', category: 'boy', meaning: 'Royal town & calm leader', origin: 'English / US' },
      { name: 'Kendall', category: 'neutral', meaning: 'Valley of the bright river', origin: 'English' },
      { name: 'Kayla', category: 'girl', meaning: 'Pure laurel crown', origin: 'American / Irish' },
      { name: 'Kian', category: 'boy', meaning: 'Ancient, enduring strength', origin: 'Irish' },
      { name: 'Kirsten', category: 'girl', meaning: 'Devoted Nordic grace', origin: 'Danish / Norwegian' },
      { name: 'Kyle', category: 'boy', meaning: 'Narrow tranquil strait', origin: 'Scottish' },
      { name: 'Kelsey', category: 'girl', meaning: 'Island of ships, calm coast', origin: 'English' },
      { name: 'Keaton', category: 'boy', meaning: 'Town of soaring hawks', origin: 'English' },
      { name: 'Katrin', category: 'girl', meaning: 'Pure & genuine', origin: 'German' },
      { name: 'Kasper', category: 'boy', meaning: 'Bringer of treasure', origin: 'Dutch / Scandinavian' },
      { name: 'Kennedy', category: 'neutral', meaning: 'Wise, poised leader', origin: 'Irish / US' },
      { name: 'Kathleen', category: 'girl', meaning: 'Clear, gentle & pure', origin: 'Irish' },
      { name: 'Karl', category: 'boy', meaning: 'Free-spirited & strong', origin: 'German / Swedish' },
      { name: 'Katrina', category: 'girl', meaning: 'Pure sunlit blossom', origin: 'European Classic' },
      { name: 'Kade', category: 'boy', meaning: 'Round sturdy heart', origin: 'Scottish / US' },
      { name: 'Kimber', category: 'girl', meaning: 'From the royal meadow', origin: 'English' },
      { name: 'Kyler', category: 'boy', meaning: 'Swift & cheerful archer', origin: 'Dutch / US' },
      { name: 'Kora', category: 'girl', meaning: 'Filled-heart maiden', origin: 'Greek / German' },
      { name: 'Kurt', category: 'boy', meaning: 'Wise & courteous advisor', origin: 'German' },
      { name: 'Karolina', category: 'girl', meaning: 'Joyful song of freedom', origin: 'Polish / Swedish' },
      { name: 'Kristian', category: 'boy', meaning: 'Steadfast Nordic heart', origin: 'Danish / Norwegian' },
      { name: 'Kiara', category: 'girl', meaning: 'Bright, clear-hearted light', origin: 'Italian / Irish' },
      { name: 'Kellan', category: 'boy', meaning: 'Slender & mighty protector', origin: 'Irish' }
    ],
    L: [
      { name: 'Lily', category: 'girl', meaning: 'Pure white blossom & innocence', origin: 'English / US' },
      { name: 'Luna', category: 'girl', meaning: 'Soft glowing moonlight', origin: 'Latin / Spanish' },
      { name: 'Lucy', category: 'girl', meaning: 'Born at gentle daylight', origin: 'Latin / UK' },
      { name: 'Layla', category: 'girl', meaning: 'Starry peaceful night', origin: 'English / European' },
      { name: 'Lydia', category: 'girl', meaning: 'Noble, melodic beauty', origin: 'Greek / UK' },
      { name: 'Leah', category: 'girl', meaning: 'Tender meadow rest', origin: 'European / US' },
      { name: 'Louisa', category: 'girl', meaning: 'Renowned, brave protector', origin: 'German / French' },
      { name: 'Liam', category: 'boy', meaning: 'Resolute, steadfast guardian', origin: 'Irish / US' },
      { name: 'Lucas', category: 'boy', meaning: 'Bringer of bright light', origin: 'Latin / French' },
      { name: 'Leo', category: 'boy', meaning: 'Warm, brave-hearted lion', origin: 'Italian / German' },
      { name: 'Levi', category: 'boy', meaning: 'Joined in harmony & love', origin: 'American / Dutch' },
      { name: 'Lorenzo', category: 'boy', meaning: 'Crowned with laurel', origin: 'Italian / Spanish' },
      { name: 'Louis', category: 'boy', meaning: 'Famous, noble heart', origin: 'French / UK' },
      { name: 'Landon', category: 'boy', meaning: 'Long green grassy hill', origin: 'English / US' },
      { name: 'Logan', category: 'neutral', meaning: 'Little tranquil hollow', origin: 'Scottish' }
    ],
    M: [
      { name: 'Mia', category: 'girl', meaning: 'Mine, dearly beloved', origin: 'Italian / Scandinavian' },
      { name: 'Mateo', category: 'boy', meaning: 'Precious gift of grace', origin: 'Spanish / Italian' },
      { name: 'Maya', category: 'girl', meaning: 'Springtime blossom & water', origin: 'Greek / US' },
      { name: 'Mason', category: 'boy', meaning: 'Builder in steady stone', origin: 'English / US' },
      { name: 'Madison', category: 'girl', meaning: 'Gift of strength & goodwill', origin: 'English / US' },
      { name: 'Miles', category: 'boy', meaning: 'Gracious, gentle soldier', origin: 'Latin / English' },
      { name: 'Madeline', category: 'girl', meaning: 'Elevated grace & serenity', origin: 'French' },
      { name: 'Milo', category: 'boy', meaning: 'Merciful & peaceful calm', origin: 'Germanic / UK' },
      { name: 'Margot', category: 'girl', meaning: 'Precious shining pearl', origin: 'French' },
      { name: 'Matthew', category: 'boy', meaning: 'Cherished blessing', origin: 'English Classic' },
      { name: 'Mila', category: 'girl', meaning: 'Gracious, dear & loved by all', origin: 'Slavic / European' },
      { name: 'Max', category: 'boy', meaning: 'The greatest & warm-hearted', origin: 'Latin / German' },
      { name: 'Molly', category: 'girl', meaning: 'Star of the calm sea', origin: 'Irish / UK' },
      { name: 'Marcus', category: 'boy', meaning: 'Resolute, spirited protector', origin: 'Roman / European' },
      { name: 'Morgan', category: 'neutral', meaning: 'Bright, circling ocean wave', origin: 'Welsh / French' },
      { name: 'Maeve', category: 'girl', meaning: 'Joyful, enchanting queen', origin: 'Irish' },
      { name: 'Maxwell', category: 'boy', meaning: 'Great tranquil spring', origin: 'Scottish' },
      { name: 'Matilda', category: 'girl', meaning: 'Quiet strength in life', origin: 'German / UK' },
      { name: 'Marco', category: 'boy', meaning: 'Spirited Italian classic', origin: 'Italian / Spanish' },
      { name: 'Mabel', category: 'girl', meaning: 'Warm & lovable heart', origin: 'Latin / English' },
      { name: 'Malcolm', category: 'boy', meaning: 'Peaceful dove & scholar', origin: 'Scottish' },
      { name: 'Melody', category: 'girl', meaning: 'Sweet song & harmony', origin: 'Greek / US' },
      { name: 'Mikkel', category: 'boy', meaning: 'Humble, steady guardian', origin: 'Danish / Nordic' },
      { name: 'Marley', category: 'neutral', meaning: 'Pleasant seaside meadow', origin: 'English' },
      { name: 'Mackenzie', category: 'girl', meaning: 'Child of the wise leader', origin: 'Scottish / US' },
      { name: 'Martin', category: 'boy', meaning: 'Steady, warm protector', origin: 'French / European' },
      { name: 'Marie', category: 'girl', meaning: 'Beloved star of the sea', origin: 'French / German' },
      { name: 'Maverick', category: 'boy', meaning: 'Independent & bold spirit', origin: 'American' },
      { name: 'Miranda', category: 'girl', meaning: 'Worthy of admiration', origin: 'Latin / UK' },
      { name: 'Micah', category: 'boy', meaning: 'Humble & kind-hearted', origin: 'English / US' },
      { name: 'Melanie', category: 'girl', meaning: 'Gentle & deep harmony', origin: 'Greek / French' },
      { name: 'Magnus', category: 'boy', meaning: 'Great, warm Nordic strength', origin: 'Latin / Norwegian' },
      { name: 'Morgana', category: 'girl', meaning: 'Born of the bright sea', origin: 'Welsh' },
      { name: 'Matteo', category: 'boy', meaning: 'Warm Italian blessing', origin: 'Italian' },
      { name: 'Meadow', category: 'girl', meaning: 'Open sunlit field', origin: 'English / US' },
      { name: 'Mitchell', category: 'boy', meaning: 'Friendly protector', origin: 'English / Scottish' }
    ],
    N: [
      { name: 'Nora', category: 'girl', meaning: 'Warm shining honor & light', origin: 'Irish / Nordic' },
      { name: 'Natalie', category: 'girl', meaning: 'Joyful winter birth', origin: 'French / Latin' },
      { name: 'Naomi', category: 'girl', meaning: 'Pleasant, gentle & sweet', origin: 'European / US' },
      { name: 'Nina', category: 'girl', meaning: 'Little girl, favor & firelight', origin: 'Spanish / Italian' },
      { name: 'Noelle', category: 'girl', meaning: 'Season of peace & joy', origin: 'French' },
      { name: 'Nadia', category: 'girl', meaning: 'Hopeful, tender promise', origin: 'European / Slavic' },
      { name: 'Nicole', category: 'girl', meaning: 'Victory & peaceful grace', origin: 'French / Greek' },
      { name: 'Noah', category: 'boy', meaning: 'Rest, comfort & deep peace', origin: 'American / European' },
      { name: 'Nathan', category: 'boy', meaning: 'Generous gift', origin: 'English / Classic' },
      { name: 'Nicholas', category: 'boy', meaning: 'Victory of the people', origin: 'Greek / European' },
      { name: 'Nolan', category: 'boy', meaning: 'Noble champion', origin: 'Irish' },
      { name: 'Nathaniel', category: 'boy', meaning: 'Cherished blessing', origin: 'English / French' },
      { name: 'Nico', category: 'boy', meaning: 'Bright, victorious spirit', origin: 'Italian / Greek' },
      { name: 'Niels', category: 'boy', meaning: 'Resolute Scandinavian hero', origin: 'Danish / Dutch' },
      { name: 'Noa', category: 'neutral', meaning: 'Gentle motion & serenity', origin: 'European / US' }
    ],
    O: [
      { name: 'Olivia', category: 'girl', meaning: 'Peaceful olive branch', origin: 'Latin / UK' },
      { name: 'Ophelia', category: 'girl', meaning: 'Helpful & tender heart', origin: 'Greek / English' },
      { name: 'Ottilie', category: 'girl', meaning: 'Prosperous & fortunate home', origin: 'German / UK' },
      { name: 'Olive', category: 'girl', meaning: 'Symbol of peace & harmony', origin: 'English / Latin' },
      { name: 'Octavia', category: 'girl', meaning: 'Warm classical poise', origin: 'Latin' },
      { name: 'Opal', category: 'girl', meaning: 'Iridescent precious gem', origin: 'English / US' },
      { name: 'Odette', category: 'girl', meaning: 'Graceful melody & heritage', origin: 'French' },
      { name: 'Oliver', category: 'boy', meaning: 'Peaceful olive tree', origin: 'English / Nordic' },
      { name: 'Owen', category: 'boy', meaning: 'Noble, youthful & well-born', origin: 'Welsh / Irish' },
      { name: 'Oscar', category: 'boy', meaning: 'Gentle friend & champion', origin: 'Irish / Swedish' },
      { name: 'Otis', category: 'boy', meaning: 'Keen listener & fortunate heart', origin: 'German / UK' },
      { name: 'Otto', category: 'boy', meaning: 'Prosperous home guardian', origin: 'German / Nordic' },
      { name: 'Orion', category: 'boy', meaning: 'Rising winter star', origin: 'Greek' },
      { name: 'Orlando', category: 'boy', meaning: 'Famous throughout the land', origin: 'Italian / Spanish' },
      { name: 'Oakley', category: 'neutral', meaning: 'Calm clearing of oak trees', origin: 'English / US' }
    ],
    P: [
      { name: 'Penelope', category: 'girl', meaning: 'Devoted weaver of calm', origin: 'Greek / US' },
      { name: 'Phoebe', category: 'girl', meaning: 'Radiant, bright moonbeam', origin: 'Greek / UK' },
      { name: 'Poppy', category: 'girl', meaning: 'Cheerful red meadow flower', origin: 'English' },
      { name: 'Paisley', category: 'girl', meaning: 'Artistic patterned grace', origin: 'Scottish / US' },
      { name: 'Piper', category: 'girl', meaning: 'Playful flute musician', origin: 'English / US' },
      { name: 'Paige', category: 'girl', meaning: 'Helpful, attentive heart', origin: 'French / English' },
      { name: 'Paloma', category: 'girl', meaning: 'Gentle white dove of peace', origin: 'Spanish' },
      { name: 'Parker', category: 'boy', meaning: 'Keeper of the green park', origin: 'English / US' },
      { name: 'Patrick', category: 'boy', meaning: 'Noble-hearted friend', origin: 'Irish / Latin' },
      { name: 'Peter', category: 'boy', meaning: 'Steady, dependable rock', origin: 'Greek / UK' },
      { name: 'Philip', category: 'boy', meaning: 'Warm friend & traveler', origin: 'Greek / European' },
      { name: 'Pierce', category: 'boy', meaning: 'Resolute stone strength', origin: 'Irish / English' },
      { name: 'Preston', category: 'boy', meaning: 'Peaceful manor town', origin: 'English' },
      { name: 'Paolo', category: 'boy', meaning: 'Humble, thoughtful soul', origin: 'Italian' },
      { name: 'Peyton', category: 'neutral', meaning: 'Warrior\'s calm homestead', origin: 'English / US' }
    ],
    Q: [
      { name: 'Quinn', category: 'girl', meaning: 'Wise counsel & intelligence', origin: 'Irish / US' },
      { name: 'Queenie', category: 'girl', meaning: 'Poised royal warmth', origin: 'English' },
      { name: 'Quiana', category: 'girl', meaning: 'Silky, graceful & soft', origin: 'American' },
      { name: 'Quinta', category: 'girl', meaning: 'Balanced fifth blossom', origin: 'Latin' },
      { name: 'Quirina', category: 'girl', meaning: 'Spirited protector', origin: 'German / Latin' },
      { name: 'Quentin', category: 'boy', meaning: 'Steady, calm & grounded', origin: 'French / Latin' },
      { name: 'Quillan', category: 'boy', meaning: 'Warm cub, tender strength', origin: 'Irish' },
      { name: 'Quinton', category: 'boy', meaning: 'From the royal meadow', origin: 'English / US' },
      { name: 'Quinlan', category: 'boy', meaning: 'Slender & graceful athlete', origin: 'Irish' },
      { name: 'Quincy', category: 'neutral', meaning: 'Estate of calm grace', origin: 'French / US' }
    ],
    R: [
      { name: 'Ruby', category: 'girl', meaning: 'Deep warm precious gem', origin: 'Latin / UK' },
      { name: 'Ryan', category: 'boy', meaning: 'Little noble king', origin: 'Irish / US' },
      { name: 'Rose', category: 'girl', meaning: 'Fragrant garden flower of love', origin: 'Latin / English' },
      { name: 'Roman', category: 'boy', meaning: 'Strong citizen, steady heart', origin: 'Latin / European' },
      { name: 'Riley', category: 'girl', meaning: 'Valiant, joyful clearing', origin: 'Irish / US' },
      { name: 'Robert', category: 'boy', meaning: 'Bright, shining fame', origin: 'Germanic / UK' },
      { name: 'Rachel', category: 'girl', meaning: 'Gentle, peaceful ewe', origin: 'English Classic' },
      { name: 'Rafael', category: 'boy', meaning: 'Compassionate healer', origin: 'Spanish / Portuguese' },
      { name: 'Rebecca', category: 'girl', meaning: 'Heart-binding warmth', origin: 'European Classic' },
      { name: 'Richard', category: 'boy', meaning: 'Brave & steady ruler', origin: 'Germanic / UK' },
      { name: 'Rosalie', category: 'girl', meaning: 'Rose garden bloom', origin: 'French' },
      { name: 'Rory', category: 'boy', meaning: 'Warm, spirited king', origin: 'Irish / Scottish' },
      { name: 'Romilly', category: 'girl', meaning: 'Sweet citizen of peace', origin: 'French / UK' },
      { name: 'Rhys', category: 'boy', meaning: 'Ardor, enthusiasm & warmth', origin: 'Welsh' },
      { name: 'Rowan', category: 'neutral', meaning: 'Little red-berried tree of shelter', origin: 'Scottish / Irish' },
      { name: 'Reagan', category: 'girl', meaning: 'Little regal leader', origin: 'Irish / US' },
      { name: 'Reid', category: 'boy', meaning: 'Red-haired woodland dweller', origin: 'Scottish' },
      { name: 'Ruth', category: 'girl', meaning: 'Compassionate loyal friend', origin: 'English Classic' },
      { name: 'Remy', category: 'boy', meaning: 'Oarsman of calm waters', origin: 'French' },
      { name: 'Rhea', category: 'girl', meaning: 'Gentle flowing stream', origin: 'Greek' },
      { name: 'Ruben', category: 'boy', meaning: 'Behold, a cherished son', origin: 'Spanish / Dutch' },
      { name: 'Regina', category: 'girl', meaning: 'Gracious queen', origin: 'Italian / Latin' },
      { name: 'Russell', category: 'boy', meaning: 'Warm fox-toned charm', origin: 'French / English' },
      { name: 'River', category: 'neutral', meaning: 'Tranquil flowing water', origin: 'English / US' },
      { name: 'Rosalind', category: 'girl', meaning: 'Lovely gentle rose', origin: 'Germanic / UK' },
      { name: 'Raymond', category: 'boy', meaning: 'Wise protector', origin: 'French / German' },
      { name: 'Raquel', category: 'girl', meaning: 'Warm gentle grace', origin: 'Spanish' },
      { name: 'Ryder', category: 'boy', meaning: 'Swift mounted messenger', origin: 'English / US' },
      { name: 'Robin', category: 'girl', meaning: 'Bright red-breasted songbird', origin: 'English' },
      { name: 'Ronald', category: 'boy', meaning: 'Wise ruler\'s counselor', origin: 'Scottish / Norse' },
      { name: 'Roxanne', category: 'girl', meaning: 'Bright little dawn star', origin: 'French / Greek' },
      { name: 'Rafaelo', category: 'boy', meaning: 'Gentle healer of warmth', origin: 'Italian' },
      { name: 'Rowena', category: 'girl', meaning: 'Slender joy & white mane', origin: 'Welsh / UK' },
      { name: 'Rhett', category: 'boy', meaning: 'Ardent advice & steady stream', origin: 'Dutch / US' },
      { name: 'Romina', category: 'girl', meaning: 'Gentle soul of Rome', origin: 'Italian / Spanish' },
      { name: 'Ronan', category: 'boy', meaning: 'Little cheerful seal', origin: 'Irish' }
    ],
    S: [
      { name: 'Sophia', category: 'girl', meaning: 'Calm, timeless wisdom', origin: 'Greek / US' },
      { name: 'Sebastian', category: 'boy', meaning: 'Revered, honorable soul', origin: 'Greek / German' },
      { name: 'Scarlett', category: 'girl', meaning: 'Vibrant warm crimson', origin: 'English / US' },
      { name: 'Samuel', category: 'boy', meaning: 'Heard from the heart', origin: 'English / US' },
      { name: 'Stella', category: 'girl', meaning: 'Bright guiding star', origin: 'Italian / Latin' },
      { name: 'Simon', category: 'boy', meaning: 'Attentive listener', origin: 'Greek / French' },
      { name: 'Sophie', category: 'girl', meaning: 'Wise & gentle grace', origin: 'French / UK' },
      { name: 'Santiago', category: 'boy', meaning: 'Steadfast & noble heart', origin: 'Spanish' },
      { name: 'Savannah', category: 'girl', meaning: 'Wide sunlit open plain', origin: 'Spanish / US' },
      { name: 'Silas', category: 'boy', meaning: 'Man of the calm forest', origin: 'Latin / US' },
      { name: 'Sadie', category: 'girl', meaning: 'Joyful princess', origin: 'English / US' },
      { name: 'Soren', category: 'boy', meaning: 'Earnest & steady thinker', origin: 'Danish / Nordic' },
      { name: 'Sienna', category: 'girl', meaning: 'Warm terracotta glow', origin: 'Italian' },
      { name: 'Spencer', category: 'boy', meaning: 'Generous steward', origin: 'English / US' },
      { name: 'Sage', category: 'neutral', meaning: 'Wise, calming herb', origin: 'Latin / US' },
      { name: 'Summer', category: 'girl', meaning: 'Warm golden sunshine', origin: 'English / US' },
      { name: 'Sawyer', category: 'boy', meaning: 'Resourceful woodworker', origin: 'English / US' },
      { name: 'Sylvie', category: 'girl', meaning: 'Spirit of the quiet woods', origin: 'French' },
      { name: 'Stefan', category: 'boy', meaning: 'Crowned in honor', origin: 'German / Swedish' },
      { name: 'Serena', category: 'girl', meaning: 'Tranquil, peaceful & calm', origin: 'Latin / UK' },
      { name: 'Scott', category: 'boy', meaning: 'Wanderer from Scotland', origin: 'Scottish / US' },
      { name: 'Sloane', category: 'girl', meaning: 'Poised, determined spirit', origin: 'Irish' },
      { name: 'Sullivan', category: 'boy', meaning: 'Observant warm spirit', origin: 'Irish' },
      { name: 'Skylar', category: 'neutral', meaning: 'Sheltering open sky', origin: 'Dutch / US' },
      { name: 'Sabrina', category: 'girl', meaning: 'Gentle river Severn', origin: 'Celtic / UK' },
      { name: 'Sean', category: 'boy', meaning: 'Gracious gift', origin: 'Irish' },
      { name: 'Selena', category: 'girl', meaning: 'Moonlight serenity', origin: 'Greek / Spanish' },
      { name: 'Shane', category: 'boy', meaning: 'Warm Irish blessing', origin: 'Irish / US' },
      { name: 'Simone', category: 'girl', meaning: 'Heard in calm peace', origin: 'French' },
      { name: 'Stanley', category: 'boy', meaning: 'Stone-cleared meadow', origin: 'English' },
      { name: 'Sydney', category: 'girl', meaning: 'Wide peaceful meadow', origin: 'French / US' },
      { name: 'Stephen', category: 'boy', meaning: 'Wreath & laurel crown', origin: 'Greek / UK' },
      { name: 'Sofia', category: 'girl', meaning: 'Clear gentle wisdom', origin: 'Italian / Spanish' },
      { name: 'Stellan', category: 'boy', meaning: 'Calm & quiet star', origin: 'Swedish' },
      { name: 'Susanna', category: 'girl', meaning: 'Graceful white lily', origin: 'European Classic' },
      { name: 'Sander', category: 'boy', meaning: 'Kind defender of people', origin: 'Dutch / Norwegian' }
    ],
    T: [
      { name: 'Thea', category: 'girl', meaning: 'Divine gift & radiant light', origin: 'Greek / Norwegian' },
      { name: 'Tessa', category: 'girl', meaning: 'Warm autumn harvest', origin: 'Greek / Dutch' },
      { name: 'Talia', category: 'girl', meaning: 'Gentle morning dew & bloom', origin: 'Italian / US' },
      { name: 'Tatum', category: 'girl', meaning: 'Cheerful, bright homestead', origin: 'English / US' },
      { name: 'Teagan', category: 'girl', meaning: 'Attractive & little poet', origin: 'Irish / Welsh' },
      { name: 'Tabitha', category: 'girl', meaning: 'Graceful gazelle', origin: 'English / Classic' },
      { name: 'Theresa', category: 'girl', meaning: 'Steadfast summer harvester', origin: 'Spanish / German' },
      { name: 'Theodore', category: 'boy', meaning: 'Cherished gift of love', origin: 'Greek / US' },
      { name: 'Thomas', category: 'boy', meaning: 'Faithful companion & twin', origin: 'French / UK' },
      { name: 'Tobias', category: 'boy', meaning: 'Goodness & steady kindness', origin: 'German / Austrian' },
      { name: 'Tristan', category: 'boy', meaning: 'Loyal, tender knight', origin: 'Celtic / French' },
      { name: 'Theo', category: 'boy', meaning: 'Warm divine gift', origin: 'Greek / UK' },
      { name: 'Tyler', category: 'boy', meaning: 'Builder of roofs & homes', origin: 'English / US' },
      { name: 'Tucker', category: 'boy', meaning: 'Softener of fine cloth', origin: 'English / US' },
      { name: 'Taylor', category: 'neutral', meaning: 'Thoughtful maker', origin: 'English / US' }
    ],
    U: [
      { name: 'Ursula', category: 'girl', meaning: 'Little gentle bear of strength', origin: 'Latin / German' },
      { name: 'Una', category: 'girl', meaning: 'One, unity & gentle lamb', origin: 'Irish / Latin' },
      { name: 'Ulrika', category: 'girl', meaning: 'Peaceful ruler of heritage', origin: 'Swedish / German' },
      { name: 'Ulla', category: 'girl', meaning: 'Willpower & serene grace', origin: 'Scandinavian' },
      { name: 'Undine', category: 'girl', meaning: 'Spirit of clear water', origin: 'Latin / French' },
      { name: 'Ulysses', category: 'boy', meaning: 'Brave & wise voyager', origin: 'Latin / US' },
      { name: 'Urban', category: 'boy', meaning: 'Courteous & refined', origin: 'Latin / Swedish' },
      { name: 'Ugo', category: 'boy', meaning: 'Bright heart & clear mind', origin: 'Italian / French' },
      { name: 'Upton', category: 'boy', meaning: 'High serene village', origin: 'English' },
      { name: 'Uriah', category: 'neutral', meaning: 'Warm guiding light', origin: 'American Classic' }
    ],
    V: [
      { name: 'Violet', category: 'girl', meaning: 'Sweet blooming purple flower', origin: 'English / US' },
      { name: 'Victoria', category: 'girl', meaning: 'Triumph & timeless poise', origin: 'Latin / UK' },
      { name: 'Valentina', category: 'girl', meaning: 'Strong, healthy & warm love', origin: 'Italian / Spanish' },
      { name: 'Valerie', category: 'girl', meaning: 'Brave & strong-hearted', origin: 'French / German' },
      { name: 'Vivian', category: 'girl', meaning: 'Lively, vibrant & full of life', origin: 'Latin / French' },
      { name: 'Vera', category: 'girl', meaning: 'True faith & summer', origin: 'European / Slavic' },
      { name: 'Vanessa', category: 'girl', meaning: 'Graceful butterfly', origin: 'English' },
      { name: 'Vincent', category: 'boy', meaning: 'Conquering with kindness', origin: 'Latin / French' },
      { name: 'Victor', category: 'boy', meaning: 'Steadfast champion', origin: 'Latin / Spanish' },
      { name: 'Vance', category: 'boy', meaning: 'Keeper of calm wetlands', origin: 'English / US' },
      { name: 'Vaughn', category: 'boy', meaning: 'Little, cherished & gentle', origin: 'Welsh' },
      { name: 'Viggo', category: 'boy', meaning: 'Brave Scandinavian spirit', origin: 'Danish / Swedish' },
      { name: 'Valentin', category: 'boy', meaning: 'Strong & vigorous', origin: 'French / German' },
      { name: 'Vale', category: 'neutral', meaning: 'Peaceful green valley', origin: 'Latin / English' },
      { name: 'Val', category: 'neutral', meaning: 'Steady strength & warmth', origin: 'European' }
    ],
    W: [
      { name: 'Willow', category: 'girl', meaning: 'Graceful, flexible & serene tree', origin: 'English / US' },
      { name: 'Wren', category: 'girl', meaning: 'Little cheerful songbird', origin: 'English / US' },
      { name: 'Winter', category: 'girl', meaning: 'Quiet, crisp winter beauty', origin: 'English' },
      { name: 'Wendy', category: 'girl', meaning: 'True & gentle friend', origin: 'English / UK' },
      { name: 'Willa', category: 'girl', meaning: 'Resolute protector', origin: 'German / Scottish' },
      { name: 'Wilhelmina', category: 'girl', meaning: 'Determined guardian', origin: 'Dutch / German' },
      { name: 'Whitney', category: 'girl', meaning: 'White sunlit island', origin: 'English / US' },
      { name: 'William', category: 'boy', meaning: 'Resolute, steadfast protector', origin: 'English / UK' },
      { name: 'Wyatt', category: 'boy', meaning: 'Brave in spirit & kind', origin: 'English / US' },
      { name: 'Wesley', category: 'boy', meaning: 'Peaceful western meadow', origin: 'English' },
      { name: 'Walter', category: 'boy', meaning: 'Steady guardian & leader', origin: 'German / UK' },
      { name: 'Weston', category: 'boy', meaning: 'Western tranquil town', origin: 'English / US' },
      { name: 'Wade', category: 'boy', meaning: 'Crossing calm waters', origin: 'English' },
      { name: 'Warren', category: 'boy', meaning: 'Loyal park keeper', origin: 'French / English' },
      { name: 'Waverly', category: 'neutral', meaning: 'Meadow of quivering aspens', origin: 'English' }
    ],
    X: [
      { name: 'Xena', category: 'girl', meaning: 'Warm, welcoming hospitality', origin: 'Greek' },
      { name: 'Xiomara', category: 'girl', meaning: 'Famous, bright & ready', origin: 'Spanish / US' },
      { name: 'Xyla', category: 'girl', meaning: 'Dwellings of the peaceful woods', origin: 'Greek' },
      { name: 'Xanthia', category: 'girl', meaning: 'Golden sunlit blossom', origin: 'Greek' },
      { name: 'Xenia', category: 'girl', meaning: 'Kindness to every guest', origin: 'Greek / German' },
      { name: 'Xavier', category: 'boy', meaning: 'Bright & welcoming new home', origin: 'Spanish / French' },
      { name: 'Xander', category: 'boy', meaning: 'Gentle defender of people', origin: 'Greek / Dutch' },
      { name: 'Xavian', category: 'boy', meaning: 'Bright, radiant light', origin: 'American' },
      { name: 'Xenos', category: 'boy', meaning: 'Friendly companion', origin: 'Greek' },
      { name: 'Xen', category: 'neutral', meaning: 'Calm, welcoming harmony', origin: 'European Modern' }
    ],
    Y: [
      { name: 'Yara', category: 'girl', meaning: 'Small butterfly, water blossom', origin: 'Dutch / European' },
      { name: 'Yvette', category: 'girl', meaning: 'Graceful yew tree', origin: 'French' },
      { name: 'Yvonne', category: 'girl', meaning: 'Resilient archer & yew wood', origin: 'French / German' },
      { name: 'Yolanda', category: 'girl', meaning: 'Sweet violet flower', origin: 'Spanish / Greek' },
      { name: 'Yasmine', category: 'girl', meaning: 'Fragrant jasmine bloom', origin: 'French / UK' },
      { name: 'Yannick', category: 'boy', meaning: 'Gracious gift', origin: 'French / Breton' },
      { name: 'Yves', category: 'boy', meaning: 'Steady yew tree strength', origin: 'French' },
      { name: 'York', category: 'boy', meaning: 'Boar settlement, historic UK town', origin: 'English' },
      { name: 'Yuri', category: 'boy', meaning: 'Peaceful tiller of the earth', origin: 'European' },
      { name: 'Yael', category: 'neutral', meaning: 'Graceful mountain climber', origin: 'European / US' }
    ],
    Z: [
      { name: 'Zoe', category: 'girl', meaning: 'Pure, vibrant life', origin: 'Greek / US' },
      { name: 'Zoey', category: 'girl', meaning: 'Joyful life', origin: 'Greek / US' },
      { name: 'Zara', category: 'girl', meaning: 'Radiant blooming princess', origin: 'UK / European' },
      { name: 'Zelda', category: 'girl', meaning: 'Blessed & happy warrior', origin: 'Germanic / US' },
      { name: 'Zinnia', category: 'girl', meaning: 'Colorful garden flower', origin: 'German / US' },
      { name: 'Zora', category: 'girl', meaning: 'Soft dawn glow', origin: 'Slavic / European' },
      { name: 'Zuri', category: 'girl', meaning: 'Beautiful & warm-hearted', origin: 'American Modern' },
      { name: 'Zachary', category: 'boy', meaning: 'Thoughtful & remembered', origin: 'English / US' },
      { name: 'Zane', category: 'boy', meaning: 'Gracious gift', origin: 'English / US' },
      { name: 'Zion', category: 'boy', meaning: 'Peaceful sanctuary', origin: 'American Classic' },
      { name: 'Zeke', category: 'boy', meaning: 'Inner strength', origin: 'American / UK' },
      { name: 'Zander', category: 'boy', meaning: 'Defender of humanity', origin: 'Greek / US' },
      { name: 'Zigmund', category: 'boy', meaning: 'Victorious protector', origin: 'German / European' },
      { name: 'Zoran', category: 'boy', meaning: 'Child of the morning dawn', origin: 'European' },
      { name: 'Zephyr', category: 'neutral', meaning: 'Gentle warm west breeze', origin: 'Greek / US' }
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
    const mapped = rawList.map((item, idx) => ({
      name: item.name,
      category: item.category,
      meaning: item.meaning,
      origin: item.origin,
      letter: norm,
      freeIncluded: idx < FREE_NAMES_PER_LETTER
    }));

    const filteredAll = filterByCategory(mapped, category);
    if (isPro) {
      return {
        letter: norm,
        unlocked: true,
        totalCount: filteredAll.length,
        extraLockedCount: 0,
        names: filteredAll,
        teasers: []
      };
    }

    if (!unlocked) {
      return {
        letter: norm,
        unlocked: false,
        totalCount: filteredAll.length,
        extraLockedCount: filteredAll.length,
        names: [],
        teasers: filteredAll.slice(0, 2)
      };
    }

    const freeNames = filteredAll.slice(0, FREE_NAMES_PER_LETTER);
    const extraCount = Math.max(0, filteredAll.length - freeNames.length);
    return {
      letter: norm,
      unlocked: true,
      totalCount: filteredAll.length,
      extraLockedCount: extraCount,
      names: freeNames,
      teasers: []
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
      const letterUnlocked = isLetterUnlocked(letter, isPro);
      const filteredRaw = filterByCategory(RAW_DIRECTORY[letter] || [], category);
      filteredRaw.forEach((item, idx) => {
        const hit =
          !cleanQ ||
          item.name.toLowerCase().includes(cleanQ) ||
          item.meaning.toLowerCase().includes(cleanQ) ||
          item.origin.toLowerCase().includes(cleanQ);
        if (!hit) return;
        const isItemFree = letterUnlocked && idx < FREE_NAMES_PER_LETTER;
        if (isPro || isItemFree) {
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
    FREE_NAMES_PER_LETTER,
    ALL_LETTERS,
    isLetterUnlocked,
    getLetterEntries,
    searchDirectory,
    getAlphabetSummary
  };
});
