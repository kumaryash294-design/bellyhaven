(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BellyHavenSafetyGuide = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ITEMS = [
    {
      id: 'ripe-papaya',
      emoji: '🥭',
      name: 'Ripe Papaya',
      category: 'food',
      status: 'safe',
      keywords: 'fruit vitamins fiber digestion papaya',
      guidance: 'Fully ripe orange papaya is safe in normal portions. Avoid unripe/green papaya, which contains latex/papain.'
    },
    {
      id: 'unripe-papaya',
      emoji: '🍈',
      name: 'Unripe / Green Papaya',
      category: 'food',
      status: 'avoid',
      keywords: 'raw papaya salad papain latex',
      guidance: 'Avoid raw or semi-ripe green papaya; high latex/papain levels can irritate uterine muscles.'
    },
    {
      id: 'pineapple',
      emoji: '🍍',
      name: 'Fresh Pineapple',
      category: 'food',
      status: 'safe',
      keywords: 'ananas bromelain fruit vitamin c',
      guidance: 'Normal culinary servings of fresh pineapple are safe. Extremely large amounts of core supplements are not recommended.'
    },
    {
      id: 'paneer-pasteurized',
      emoji: '🧀',
      name: 'Pasteurized Paneer / Cheddar / Yogurt',
      category: 'food',
      status: 'safe',
      keywords: 'milk curd cheese paneer calcium dairy',
      guidance: 'Safe and great for calcium/protein when made from pasteurized milk and stored chilled.'
    },
    {
      id: 'unpasteurized-cheese',
      emoji: '🥛',
      name: 'Unpasteurized Soft Cheese (Brie, Camembert, Queso Fresco)',
      category: 'food',
      status: 'avoid',
      keywords: 'raw milk dairy listeria soft cheese',
      guidance: 'Avoid unpasteurized soft cheeses unless cooked steaming hot, due to Listeria risk.'
    },
    {
      id: 'cooked-salmon',
      emoji: '🐟',
      name: 'Cooked Low-Mercury Fish (Salmon, Tilapia, Sardines)',
      category: 'food',
      status: 'safe',
      keywords: 'omega 3 dha seafood fish',
      guidance: '8–12 oz (2–3 servings) per week of well-cooked low-mercury fish provides key DHA for baby brain growth.'
    },
    {
      id: 'raw-sushi',
      emoji: '🍣',
      name: 'Raw Sushi / Uncooked Shellfish',
      category: 'food',
      status: 'avoid',
      keywords: 'sashimi oysters ceviche seafood',
      guidance: 'Avoid raw fish/shellfish during pregnancy. Choose fully cooked rolls (salmon, shrimp tempura, avocado).'
    },
    {
      id: 'high-mercury-fish',
      emoji: '🦈',
      name: 'High-Mercury Fish (King Mackerel, Swordfish, Bigeye Tuna)',
      category: 'food',
      status: 'avoid',
      keywords: 'mercury seafood shark tilefish',
      guidance: 'Avoid high-mercury predatory fish; limit canned albacore tuna to ~6 oz/week.'
    },
    {
      id: 'cooked-eggs',
      emoji: '🍳',
      name: 'Fully Cooked Eggs (Firm Yolk & White)',
      category: 'food',
      status: 'safe',
      keywords: 'protein choline omelette boiled egg',
      guidance: 'Excellent source of choline and protein when yolk and white are cooked firm.'
    },
    {
      id: 'runny-eggs',
      emoji: '🥚',
      name: 'Raw / Runny Eggs & Homemade Mayo/Tiramisu',
      category: 'food',
      status: 'avoid',
      keywords: 'salmonella poached soft boiled batter',
      guidance: 'Avoid raw/runny eggs unless made with pasteurized egg products.'
    },
    {
      id: 'deli-meats',
      emoji: '🌭',
      name: 'Cold Deli / Luncheon Meats & Hot Dogs',
      category: 'food',
      status: 'limit',
      keywords: 'salami ham turkey cold cuts listeria',
      guidance: 'Only eat if reheated until steaming hot (165°F / 74°C) right before serving.'
    },
    {
      id: 'dates-dry-fruits',
      emoji: '🥜',
      name: 'Dates, Almonds, Walnuts & Chia Seeds',
      category: 'food',
      status: 'safe',
      keywords: 'nuts iron fiber snacks',
      guidance: 'Nutrient-dense, fiber-rich snacks in moderation; watch added sugar if managing gestational diabetes.'
    },
    {
      id: 'caffeine-coffee',
      emoji: '☕',
      name: 'Coffee, Espresso & Black Tea',
      category: 'drinks',
      status: 'limit',
      keywords: 'caffeine chai espresso matcha',
      guidance: 'Keep total caffeine under 200 mg/day (~1 regular cup of coffee or 2 cups of brewed black tea/chai).'
    },
    {
      id: 'ginger-peppermint-tea',
      emoji: '🍵',
      name: 'Ginger, Mint & Rooibos Tea',
      category: 'drinks',
      status: 'safe',
      keywords: 'nausea morning sickness herbal tea',
      guidance: 'Generally safe in food/tea amounts; ginger helps soothe early-pregnancy nausea.'
    },
    {
      id: 'untested-herbal-teas',
      emoji: '🫖',
      name: 'Hibiscus, Senna & Concentrated Herbal Blends',
      category: 'drinks',
      status: 'avoid',
      keywords: 'detox tea slimming herbal laxative',
      guidance: 'Avoid medicinal/detox herbal teas unless specifically approved by your OB-GYN.'
    },
    {
      id: 'alcohol',
      emoji: '🍷',
      name: 'Alcohol (Wine, Beer, Cocktails)',
      category: 'drinks',
      status: 'avoid',
      keywords: 'drinks liquor zero safe amount',
      guidance: 'No known safe amount of alcohol during pregnancy.'
    },
    {
      id: 'coconut-water',
      emoji: '🥥',
      name: 'Pasteurized Coconut Water & Coconut Milk',
      category: 'drinks',
      status: 'safe',
      keywords: 'electrolytes hydration potassium',
      guidance: 'Great natural hydration option if fresh/chilled safely or pasteurized.'
    },
    {
      id: 'acetaminophen',
      emoji: '💊',
      name: 'Acetaminophen / Paracetamol (Pain & Fever)',
      category: 'meds',
      status: 'limit',
      keywords: 'tylenol crocin dolo headache fever medicine',
      guidance: 'Often the preferred OTC pain/fever reliever when needed, at the lowest effective dose after checking with your provider.'
    },
    {
      id: 'ibuprofen-nsaids',
      emoji: '🩺',
      name: 'Ibuprofen / Naproxen / High-Dose NSAIDs',
      category: 'meds',
      status: 'avoid',
      keywords: 'advil motrin aleve combiflam painkiller',
      guidance: 'Avoid unless specifically prescribed by your OB-GYN (especially from week 20 onward due to fetal kidney/heart vessel risks).'
    },
    {
      id: 'antacids-calcium',
      emoji: '🫧',
      name: 'Calcium Carbonate Antacids & Famotidine',
      category: 'meds',
      status: 'limit',
      keywords: 'heartburn acidity reflux tums pepcid',
      guidance: 'Standard calcium antacids are commonly used for reflux; avoid taking at the same moment as iron pills (space by 2 hours).'
    },
    {
      id: 'retinol-skincare',
      emoji: '🧪',
      name: 'Retinol, Retinoids & Isotretinoin',
      category: 'meds',
      status: 'avoid',
      keywords: 'skincare acne anti aging vitamin a tretinoin',
      guidance: 'Stop oral and topical retinoids during pregnancy due to vitamin A birth-defect risks.'
    },
    {
      id: 'safe-skincare',
      emoji: '🧴',
      name: 'Azelaic Acid, Vitamin C, Hyaluronic Acid & Mineral SPF',
      category: 'meds',
      status: 'safe',
      keywords: 'sunscreen zinc oxide niacinamide skincare',
      guidance: 'Pregnancy-friendly skincare options for glow, melasma protection, and mild breakouts.'
    },
    {
      id: 'hot-tubs-sauna',
      emoji: '♨️',
      name: 'Hot Tubs, Saunas & Overheating Baths',
      category: 'meds',
      status: 'avoid',
      keywords: 'jacuzzi steam bath hyperthermia',
      guidance: 'Avoid hot tubs/saunas that raise core body temperature above 102°F (38.9°C). Warm baths/showers are fine.'
    },
    {
      id: 'air-travel',
      emoji: '✈️',
      name: 'Domestic & Short-Haul Air Travel',
      category: 'meds',
      status: 'limit',
      keywords: 'flying flight travel vacation seatbelt',
      guidance: 'Typically safe in uncomplicated pregnancies up to ~36 weeks; wear compression socks, hydrate, and walk every 1–2 hours.'
    }
  ];

  function searchSafetyGuide(query = '', category = 'all') {
    const cleanQuery = String(query || '').trim().toLowerCase();
    const cleanCat = category === 'food' || category === 'drinks' || category === 'meds' ? category : 'all';

    return ITEMS.filter((item) => {
      if (cleanCat !== 'all' && item.category !== cleanCat) {
        return false;
      }
      if (!cleanQuery) return true;
      const haystack = `${item.name} ${item.keywords} ${item.guidance} ${item.status}`.toLowerCase();
      return cleanQuery.split(/\s+/).every((token) => haystack.includes(token));
    });
  }

  return {
    ITEMS,
    searchSafetyGuide
  };
});
