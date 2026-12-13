import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Filter,
  Edit2,
  Check,
  RotateCcw,
  Info,
  X,
  Scale,
  Calculator,
  BookOpen,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INITIAL_FOOD_DATABASE } from '../data/foodDatabase';
import {
  NUTRITION_DATABASE,
  NutritionReferenceItem,
  calculateNutrientsForPortion,
} from '../data/nutritionDatabase';

const LEGACY_PRICE_ID_MAP: Record<string, string> = {
  'roti-wholewheat': 'chapati-1',
  'rice-white-steamed': 'white-rice-1',
  'rice-brown-cooked': 'brown-rice-1',
  'oats-rolled': 'oats-1',
  'poha-cooked': 'poha-1',
  'bread-wholewheat': 'bread-wholewheat-1',
  'dal-moong-cooked': 'moong-dal-1',
  'dal-toor-cooked': 'toor-dal-1',
  'dal-chana-cooked': 'chana-dal-1',
  'rajma-cooked': 'rajma-1',
  'chana-chole-cooked': 'chickpeas-chhole-1',
  'sprouts-moong-raw': 'sprouts-moong-1',
  'soya-chunks-cooked': 'soya-chunks-1',
  'plant-tofu-firm': 'tofu-1',
  'dairy-milk-toned': 'milk-cow-1',
  'dairy-curd-plain': 'curd-1',
  'dairy-paneer-fresh': 'paneer-1',
  'dairy-greek-yogurt': 'greek-yogurt-1',
  'egg-whole-boiled': 'whole-eggs-2',
  'egg-white-boiled': 'egg-whites-3',
  'chicken-curry-homestyle': 'chicken-curry-1',
  'chicken-breast-cooked': 'chicken-breast-1',
  'fish-rohu-cooked': 'fish-rohu-1',
  'sabzi-mix-veg': 'mixed-veg-curry-1',
  'sabzi-palak-spinach': 'spinach-palak-1',
  'salad-green-fresh': 'cucumber-tomato-salad-1',
  'fruit-banana-fresh': 'banana-1',
  'fruit-apple-fresh': 'apple-1',
  'fruit-guava': 'guava-1',
  'fruit-papaya': 'papaya-1',
  'peanuts-roasted': 'roasted-peanuts-1',
  'chana-roasted-bhuna': 'roasted-chana-1',
  'almonds-raw': 'almonds-raw-1',
  'spread-peanut-butter': 'peanut-butter-1',
  'seeds-flax': 'flaxseeds-1',
};

const SPELLING_SYNONYMS: Record<string, string[]> = {
  chapatti: ['chapati', 'roti'],
  chapati: ['chapatti', 'roti'],
  roti: ['chapati', 'phulka'],
  sambhar: ['sambar'],
  sambar: ['sambhar'],
  alu: ['aloo', 'potato'],
  aloo: ['alu', 'potato'],
  potato: ['aloo', 'alu'],
  gobhi: ['gobi', 'cauliflower'],
  gobi: ['gobhi', 'cauliflower'],
  dahi: ['curd', 'yogurt'],
  curd: ['dahi', 'yogurt'],
  palak: ['spinach'],
  spinach: ['palak'],
  sabji: ['sabzi'],
  sabzi: ['sabji'],
  chhole: ['chole', 'chickpeas'],
  chole: ['chhole', 'chickpeas'],
  prawn: ['prawns', 'shrimp'],
  prawns: ['prawn', 'shrimp'],
  egg: ['eggs', 'omelette', 'bhurji'],
  eggs: ['egg', 'omelette', 'bhurji'],
  fish: ['rohu', 'katla', 'salmon', 'mackerel', 'tuna', 'bangda'],
  gajar: ['carrot'],
  carrot: ['gajar'],
};

function expandQueryTokens(rawQuery: string): string[] {
  return rawQuery
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function getSearchScore(food: NutritionReferenceItem, rawQuery: string): number {
  const q = rawQuery.toLowerCase().trim();
  if (!q) return 1;

  const nameLower = food.name.toLowerCase();
  const altsLower = food.alternateNames.map((a) => a.toLowerCase());
  const catLower = food.category.toLowerCase();

  if (nameLower === q || altsLower.includes(q)) return 100;
  if (nameLower.startsWith(q) || altsLower.some((a) => a.startsWith(q))) return 85;
  if (nameLower.includes(q) || altsLower.some((a) => a.includes(q))) return 65;

  const tokens = expandQueryTokens(q);
  const haystack = `${nameLower} ${altsLower.join(' ')} ${catLower}`;

  const allTokensMatch = tokens.every((tok) => {
    if (haystack.includes(tok)) return true;
    const syns = SPELLING_SYNONYMS[tok] || [];
    return syns.some((syn) => haystack.includes(syn));
  });

  if (allTokensMatch) return 45;
  return 0;
}

const FOOD_CATEGORIES: { id: string; label: string }[] = [
  { id: 'All', label: 'All Categories' },
  { id: 'Vegetables & Sabzis', label: 'Vegetables & Sabzis' },
  { id: 'Fruits', label: 'Fruits' },
  { id: 'Grains & Cereals', label: 'Grains & Cereals' },
  { id: 'Pulses & Legumes', label: 'Pulses & Legumes' },
  { id: 'Dairy & Alternatives', label: 'Dairy & Plant Protein' },
  { id: 'Eggs & Poultry', label: 'Eggs & Poultry' },
  { id: 'Meat & Fish', label: 'Fish, Seafood & Meat' },
  { id: 'Snacks & Prepared Foods', label: 'Indian Dishes & Snacks' },
  { id: 'Nuts & Seeds', label: 'Nuts & Seeds' },
  { id: 'Beverages', label: 'Beverages' },
  { id: 'Chutneys & Sauces', label: 'Chutneys & Sauces' },
  { id: 'Packaged Foods', label: 'Packaged Foods' },
];

export const FoodsView: React.FC = () => {
  const { user, updateFoodPrice, currency } = useApp();
  const customPrices = user?.customPrices || {};
  const profile = user?.profile;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietFilter, setDietFilter] = useState<string>('All');
  const [onlyProfileMatches, setOnlyProfileMatches] = useState<boolean>(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [editingFoodId, setEditingFoodId] = useState<string | null>(null);
  const [editPriceValue, setEditPriceValue] = useState<number>(0);

  // Interactive Food Details & Serving Calculator state
  const [selectedFood, setSelectedFood] = useState<NutritionReferenceItem | null>(null);
  const [calcMode, setCalcMode] = useState<'serving' | 'grams'>('serving');
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);
  const [customGrams, setCustomGrams] = useState<number>(100);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const getPriceKeyAndDefault = (food: NutritionReferenceItem) => {
    const legacyId = LEGACY_PRICE_ID_MAP[food.id];
    const legacyItem = legacyId ? INITIAL_FOOD_DATABASE.find((f) => f.id === legacyId) : undefined;
    const priceKey = legacyItem ? legacyItem.id : food.id;
    const defaultCost = legacyItem ? legacyItem.cost : food.costPerServing;
    return { priceKey, defaultCost };
  };

  const profileExclusionTokens = useMemo(() => {
    const tokens: string[] = [];
    (profile?.allergies || []).forEach((a) => {
      if (a && a.trim()) tokens.push(a.toLowerCase().trim());
    });
    if (profile?.healthInfo?.foodsToAvoid) {
      profile.healthInfo.foodsToAvoid
        .split(/[,;\n]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .forEach((t) => tokens.push(t));
    }
    if (profile?.healthInfo?.allergyDetails) {
      profile.healthInfo.allergyDetails
        .split(/[,;\n]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .forEach((t) => tokens.push(t));
    }
    return tokens;
  }, [profile]);

  const checkProfileFit = (food: NutritionReferenceItem) => {
    const pref = profile?.foodPreference || 'non_vegetarian';
    const dietAllowed =
      pref === 'vegan'
        ? food.dietType === 'vegan'
        : pref === 'vegetarian'
        ? food.dietType === 'vegan' || food.dietType === 'vegetarian'
        : pref === 'eggetarian'
        ? food.dietType === 'vegan' || food.dietType === 'vegetarian' || food.dietType === 'eggetarian'
        : true;

    const hay = `${food.name} ${food.category} ${food.alternateNames.join(' ')}`.toLowerCase();
    const hasConflict = profileExclusionTokens.some((tok) => {
      if (tok.length < 2) return false;
      if (hay.includes(tok)) return true;
      if ((tok.includes('milk') || tok.includes('dairy') || tok.includes('lactose')) && food.category === 'Dairy & Alternatives' && food.dietType !== 'vegan') return true;
      if (tok.includes('egg') && food.dietType === 'eggetarian') return true;
      if (tok.includes('gluten') && (hay.includes('wheat') || hay.includes('roti') || hay.includes('chapati') || hay.includes('bread'))) return true;
      return false;
    });

    const dailyBudget = profile?.calculatedMetrics?.targetDailyBudget || profile?.budgetAmount || 150;
    const { priceKey, defaultCost } = getPriceKeyAndDefault(food);
    const cost = customPrices[priceKey] ?? defaultCost;
    const budgetFriendly = cost <= Math.max(25, dailyBudget * 0.4);

    return { dietAllowed, hasConflict, budgetFriendly, isMatch: dietAllowed && !hasConflict && budgetFriendly };
  };

  const recommendedFoods = useMemo(() => {
    if (!profile) return [];
    const isGain = profile.goal === 'gain_weight';
    const isLoss = profile.goal === 'lose_weight';

    return NUTRITION_DATABASE.filter((food) => checkProfileFit(food).isMatch)
      .sort((a, b) => {
        if (isGain) {
          // Prioritize calorie & protein value per serving
          return (b.standardProtein * 6 + b.standardCalories * 0.1) - (a.standardProtein * 6 + a.standardCalories * 0.1);
        }
        if (isLoss) {
          // Prioritize protein + fiber density per 100 kcal
          const scoreA = (a.standardProtein * 4 + a.standardFiber * 3) / Math.max(30, a.standardCalories);
          const scoreB = (b.standardProtein * 4 + b.standardFiber * 3) / Math.max(30, b.standardCalories);
          return scoreB - scoreA;
        }
        return b.standardProtein / Math.max(1, b.costPerServing) - a.standardProtein / Math.max(1, a.costPerServing);
      })
      .slice(0, 6);
  }, [profile, profileExclusionTokens, customPrices]);

  const filteredFoods = useMemo(() => {
    const scored = NUTRITION_DATABASE.map((food) => ({
      food,
      score: getSearchScore(food, searchQuery),
    })).filter(({ food, score }) => {
      if (searchQuery.trim() && score === 0) return false;

      if (selectedCategory !== 'All' && food.category !== selectedCategory) return false;

      if (
        dietFilter === 'Veg' &&
        food.dietType !== 'vegetarian' &&
        food.dietType !== 'vegan'
      ) {
        return false;
      }
      if (dietFilter === 'Vegan' && food.dietType !== 'vegan') return false;
      if (dietFilter === 'Egg' && food.dietType !== 'eggetarian') return false;
      if (dietFilter === 'Non-Veg' && food.dietType !== 'non_vegetarian') return false;

      if (onlyProfileMatches && profile && !checkProfileFit(food).isMatch) {
        return false;
      }

      return true;
    });

    if (searchQuery.trim()) {
      scored.sort((a, b) => b.score - a.score);
    }

    return scored.map((entry) => entry.food);
  }, [searchQuery, selectedCategory, dietFilter, onlyProfileMatches, profile, profileExclusionTokens, customPrices]);

  const autocompleteSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return NUTRITION_DATABASE.map((food) => ({
      food,
      score: getSearchScore(food, searchQuery),
    }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((entry) => entry.food);
  }, [searchQuery]);

  const openFoodCalculator = (food: NutritionReferenceItem) => {
    setSelectedFood(food);
    setCalcMode('serving');
    setServingMultiplier(1);
    setCustomGrams(food.portionGrams);
    setShowSuggestions(false);
  };

  const activeCalculatorGrams = useMemo(() => {
    if (!selectedFood) return 100;
    if (calcMode === 'serving') {
      return Math.max(1, Math.round(selectedFood.portionGrams * servingMultiplier));
    }
    return Math.max(1, Math.round(customGrams));
  }, [selectedFood, calcMode, servingMultiplier, customGrams]);

  const calculatedNutrients = useMemo(() => {
    if (!selectedFood) return null;
    return calculateNutrientsForPortion(selectedFood, activeCalculatorGrams);
  }, [selectedFood, activeCalculatorGrams]);

  const handleStartEdit = (food: NutritionReferenceItem) => {
    const { priceKey, defaultCost } = getPriceKeyAndDefault(food);
    setEditingFoodId(food.id);
    setEditPriceValue(customPrices[priceKey] ?? defaultCost);
  };

  const handleSavePrice = async (food: NutritionReferenceItem) => {
    const { priceKey } = getPriceKeyAndDefault(food);
    await updateFoodPrice(priceKey, Math.max(0, editPriceValue));
    setEditingFoodId(null);
  };

  const handleResetPrice = async (food: NutritionReferenceItem) => {
    const { priceKey, defaultCost } = getPriceKeyAndDefault(food);
    await updateFoodPrice(priceKey, defaultCost);
    setEditingFoodId(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in text-white">
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex flex-wrap items-center gap-2.5 font-manrope">
            <span>Verified Food Database &amp; Serving Calculator</span>
            <span className="text-xs font-bold px-2.5 py-1 bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 rounded-full font-mono tabular-nums">
              {NUTRITION_DATABASE.length} Foods Loaded
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 font-light">
            Search any staple or dish (ICMR-NIN IFCT 2017 &amp; USDA FoodData Central), calculate custom gram or serving portions, and calibrate local market prices.
          </p>
        </div>
      </div>

      {/* Personalised Top Recommendations Strip */}
      {profile && recommendedFoods.length > 0 && (
        <div className="bg-gradient-to-br from-[#0e2118] via-[#0b1812] to-[#07100d] rounded-3xl p-5 sm:p-6 border border-[#a4ff78]/25 shadow-lg space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#a4ff78] shrink-0" />
              <h2 className="text-sm font-bold text-white font-manrope">
                Recommended for Your Profile{' '}
                <span className="text-zinc-400 font-mono text-xs font-normal tabular-nums">
                  ({profile.foodPreference.replace('_', ' ')} · {profile.goal.replace('_', ' ')} · {currency}{profile.calculatedMetrics?.targetDailyBudget || profile.budgetAmount}/day)
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOnlyProfileMatches((prev) => !prev)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition self-start sm:self-auto whitespace-nowrap shrink-0 ${
                onlyProfileMatches
                  ? 'bg-[#a4ff78] text-[#07100d] border-[#a4ff78]'
                  : 'bg-black/50 text-[#a4ff78] border-[#a4ff78]/30 hover:bg-[#a4ff78]/10'
              }`}
            >
              {onlyProfileMatches ? 'Showing Profile Matches Only' : 'Show Only My Profile Matches'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {recommendedFoods.map((rf) => {
              const { priceKey, defaultCost } = getPriceKeyAndDefault(rf);
              const cost = customPrices[priceKey] ?? defaultCost;
              return (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => openFoodCalculator(rf)}
                  className="p-3.5 rounded-2xl bg-black/50 hover:bg-black/70 border border-white/10 hover:border-[#a4ff78]/45 text-left transition space-y-1"
                >
                  <p className="text-xs font-bold text-white truncate font-manrope">{rf.name}</p>
                  <p className="text-[10px] text-zinc-400 truncate">{rf.standardPortion}</p>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-1">
                    <span className="text-[#a4ff78] font-bold">{rf.standardProtein}g P</span>
                    <span className="text-amber-300 font-bold">{currency}{cost}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Autocomplete and Filters */}
      <div className="bg-[#0b1812] rounded-3xl p-5 border border-white/10 shadow-md space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div ref={searchContainerRef} className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search Carrot, Dosa, Idli, Rice, Egg, Potato, Fish, Chicken, Spinach, Oats..."
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              className="w-full pl-10 pr-9 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs font-semibold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setShowSuggestions(false);
                }}
                aria-label="Clear food search"
                className="absolute right-3 top-2.5 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Live Autocomplete Dropdown */}
            {showSuggestions && searchQuery.trim().length >= 1 && autocompleteSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#0b1812] border border-white/15 rounded-2xl shadow-2xl overflow-hidden divide-y divide-white/10">
                {autocompleteSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery(item.name);
                      openFoodCalculator(item);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/5 flex items-center justify-between gap-3 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{item.name}</p>
                      <p className="text-[10px] text-zinc-400 truncate">
                        {item.category} · {item.standardPortion}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono font-bold tabular-nums text-[#a4ff78] shrink-0">
                      {item.standardCalories} kcal
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <Filter className="w-4 h-4 text-zinc-400 shrink-0" />
            <select
              aria-label="Filter by Diet Type"
              value={dietFilter}
              onChange={(e) => setDietFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78] transition-all"
            >
              <option value="All" className="bg-[#0b1812]">All Diets</option>
              <option value="Veg" className="bg-[#0b1812]">Vegetarian &amp; Vegan</option>
              <option value="Vegan" className="bg-[#0b1812]">Vegan Only</option>
              <option value="Egg" className="bg-[#0b1812]">Eggetarian</option>
              <option value="Non-Veg" className="bg-[#0b1812]">Non-Vegetarian</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-[#a4ff78] text-[#07100d]'
                  : 'bg-black/50 text-zinc-400 hover:text-white hover:bg-white/5 border border-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-zinc-400">
          <span className="font-mono tabular-nums">
            Showing <strong className="text-[#a4ff78]">{filteredFoods.length}</strong> of{' '}
            <strong className="text-white">{NUTRITION_DATABASE.length}</strong> verified foods
          </span>
          {(searchQuery.trim() || selectedCategory !== 'All' || dietFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setDietFilter('All');
              }}
              className="text-zinc-300 hover:text-white underline font-semibold whitespace-nowrap shrink-0"
            >
              Reset Search &amp; Filters
            </button>
          )}
        </div>
      </div>

      {/* Empty Search Message OR Foods Grid */}
      {filteredFoods.length === 0 ? (
        <div className="bg-[#0b1812] rounded-3xl p-10 border border-white/10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-300 border border-amber-500/25 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-white text-base font-manrope">
            {searchQuery.trim()
              ? `"${searchQuery.trim()}" is not currently in the database.`
              : 'No foods match the active filters.'}
          </h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            We never invent or fabricate nutrition numbers for unlisted items. Try another spelling, broaden the category/diet filter, or clear your search.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setDietFilter('All');
            }}
            className="px-4 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-xs rounded-xl transition whitespace-nowrap shrink-0"
          >
            View All Foods
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFoods.map((food) => {
            const { priceKey, defaultCost } = getPriceKeyAndDefault(food);
            const currentCost = customPrices[priceKey] ?? defaultCost;
            const isCustom = customPrices[priceKey] !== undefined && customPrices[priceKey] !== defaultCost;
            const isEditing = editingFoodId === food.id;

            const fit = profile ? checkProfileFit(food) : null;

            return (
              <div
                key={food.id}
                className="bg-[#0b1812] rounded-3xl p-5 border border-white/10 shadow-md flex flex-col justify-between space-y-4 hover:border-[#a4ff78]/40 transition-all duration-300"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider">
                        <span className="px-2 py-0.5 rounded-full bg-[#a4ff78]/10 text-[#a4ff78] border border-[#a4ff78]/25 font-bold">
                          {food.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border ${
                            food.dietType === 'vegan' || food.dietType === 'vegetarian'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                              : food.dietType === 'eggetarian'
                              ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                          }`}
                        >
                          {food.dietType.replace('_', ' ')}
                        </span>
                        {fit?.hasConflict ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold">
                            Allergy/Avoid
                          </span>
                        ) : fit?.isMatch ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 font-bold">
                            Profile Match
                          </span>
                        ) : null}
                        {food.isVariableDish && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
                            Estimate
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-white text-sm mt-2 font-manrope">
                        {food.name}
                      </h3>
                      <p className="text-[11px] text-zinc-400">
                        Serving: <strong className="text-zinc-200">{food.standardPortion}</strong>
                      </p>
                    </div>
                  </div>

                  {/* 5-Nutrient Breakdown: Calories, Protein, Carbs, Fat, Fibre */}
                  <div className="grid grid-cols-5 gap-1 p-2.5 bg-black/50 rounded-2xl text-center text-xs border border-white/10 font-mono tabular-nums">
                    <div>
                      <span className="text-[9px] text-zinc-400 uppercase block">Kcal</span>
                      <span className="font-bold text-white">{food.standardCalories}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-zinc-400 uppercase block">Prot</span>
                      <span className="font-bold text-[#a4ff78]">{food.standardProtein}g</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-zinc-400 uppercase block">Carbs</span>
                      <span className="font-bold text-zinc-200">{food.standardCarbs}g</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-zinc-400 uppercase block">Fat</span>
                      <span className="font-bold text-zinc-200">{food.standardFat}g</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-zinc-400 uppercase block">Fibre</span>
                      <span className="font-bold text-sky-300">{food.standardFiber}g</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono tabular-nums">
                    <span>
                      Per 100g: {food.caloriesPer100g} kcal · {food.proteinPer100g}g P · {food.fiberPer100g}g Fib
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                    <BookOpen className="w-3 h-3 text-[#a4ff78] shrink-0" />
                    <span className="truncate">{food.source}</span>
                  </div>
                </div>

                {/* Calculator + Local Price Controls */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-zinc-400 block font-mono uppercase">Est. Cost</span>
                    {!isEditing ? (
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <span className="text-sm font-bold text-amber-300">
                          {currency}{currentCost}
                        </span>
                        {isCustom && (
                          <span className="text-[10px] text-amber-300 font-semibold">
                            · Custom
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-zinc-400 font-bold">{currency}</span>
                        <input
                          type="number"
                          min="0"
                          max="5000"
                          value={editPriceValue}
                          onChange={(e) => setEditPriceValue(parseInt(e.target.value, 10) || 0)}
                          className="w-16 px-2 py-0.5 bg-black/60 border border-[#a4ff78] rounded font-mono font-bold tabular-nums text-xs text-white focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => openFoodCalculator(food)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#a4ff78]/10 hover:bg-[#a4ff78] text-[#a4ff78] hover:text-[#07100d] font-bold text-xs rounded-xl border border-[#a4ff78]/30 transition whitespace-nowrap shrink-0"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>Serving Calc</span>
                    </button>

                    {!isEditing ? (
                      <button
                        onClick={() => handleStartEdit(food)}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-200 font-semibold text-xs rounded-xl border border-white/10 transition whitespace-nowrap shrink-0"
                        title="Edit local store cost"
                      >
                        <Edit2 className="w-3 h-3 text-[#a4ff78]" />
                        <span>Price</span>
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => handleSavePrice(food)}
                          className="p-1.5 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] rounded-lg transition font-bold"
                          title="Save price"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleResetPrice(food)}
                          className="p-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg transition border border-white/10"
                          title="Reset to default"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Food Details & Serving Calculator Modal */}
      {selectedFood && calculatedNutrients && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-white">
          <div className="w-full max-w-lg bg-[#0b1812] rounded-3xl p-6 shadow-2xl border border-white/10 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#a4ff78]">
                  {selectedFood.category} · {selectedFood.dietType.replace('_', ' ')}
                  {selectedFood.isVariableDish ? ' · Prepared Dish Estimate' : ''}
                </p>
                <h3 className="font-bold text-lg text-white mt-1 font-manrope">
                  {selectedFood.name}
                </h3>
                <p className="text-xs text-zinc-400">
                  Standard Serving: <strong className="text-zinc-200">{selectedFood.standardPortion}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedFood(null)}
                aria-label="Close food details"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Serving Size Adjustment Mode */}
            <div className="p-4 bg-black/50 rounded-2xl border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#a4ff78] flex items-center gap-1.5 font-manrope">
                  <Scale className="w-4 h-4" />
                  <span>Adjust Serving Size</span>
                </span>
                <div className="inline-flex rounded-xl bg-white/5 p-0.5 border border-white/10 text-[11px] font-bold">
                  <button
                    onClick={() => setCalcMode('serving')}
                    className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap shrink-0 ${
                      calcMode === 'serving' ? 'bg-[#a4ff78] text-[#07100d]' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    By Servings
                  </button>
                  <button
                    onClick={() => setCalcMode('grams')}
                    className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap shrink-0 ${
                      calcMode === 'grams' ? 'bg-[#a4ff78] text-[#07100d]' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    By Grams / ml
                  </button>
                </div>
              </div>

              {calcMode === 'serving' ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {[0.5, 1, 1.5, 2, 3].map((mult) => (
                      <button
                        key={mult}
                        onClick={() => setServingMultiplier(mult)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold tabular-nums transition whitespace-nowrap shrink-0 ${
                          servingMultiplier === mult
                            ? 'bg-[#a4ff78] text-[#07100d]'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {mult}× ({Math.round(selectedFood.portionGrams * mult)}g)
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label className="text-zinc-400">Custom Multiplier:</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="20"
                      value={servingMultiplier}
                      onChange={(e) => setServingMultiplier(Math.max(0.25, parseFloat(e.target.value) || 1))}
                      className="w-24 px-2.5 py-1.5 bg-black/60 border border-white/10 rounded-lg font-mono font-bold tabular-nums text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                    />
                    <span className="text-zinc-400 font-mono tabular-nums">= {activeCalculatorGrams}g</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {[50, 100, 150, 200, 250].map((g) => (
                      <button
                        key={g}
                        onClick={() => setCustomGrams(g)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold tabular-nums transition whitespace-nowrap shrink-0 ${
                          customGrams === g
                            ? 'bg-[#a4ff78] text-[#07100d]'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {g}g
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label className="text-zinc-400">Custom Weight (g / ml):</label>
                    <input
                      type="number"
                      min="1"
                      max="2000"
                      value={customGrams}
                      onChange={(e) => setCustomGrams(Math.max(1, parseInt(e.target.value, 10) || 100))}
                      className="w-24 px-2.5 py-1.5 bg-black/60 border border-white/10 rounded-lg font-mono font-bold tabular-nums text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                    />
                    <span className="text-zinc-400 font-mono">grams / ml</span>
                  </div>
                </div>
              )}
            </div>

            {/* Live Scaled Nutrition Output */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-semibold">
                  Nutrition for <strong className="text-white font-mono tabular-nums">{activeCalculatorGrams}g / ml</strong>
                </span>
                <span className="text-amber-300 font-bold font-mono tabular-nums">
                  Est. Cost: {currency}
                  {Math.round(
                    ((customPrices[getPriceKeyAndDefault(selectedFood).priceKey] ??
                      getPriceKeyAndDefault(selectedFood).defaultCost) *
                      activeCalculatorGrams) /
                      Math.max(1, selectedFood.portionGrams)
                  )}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2 p-3.5 bg-black/50 rounded-2xl border border-white/10 text-center font-mono tabular-nums">
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Calories</span>
                  <strong className="text-base text-white">{calculatedNutrients.calories}</strong>
                  <span className="text-[9px] text-zinc-500 block">kcal</span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Protein</span>
                  <strong className="text-base text-[#a4ff78]">{calculatedNutrients.protein}g</strong>
                  <span className="text-[9px] text-zinc-500 block">macro</span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Carbs</span>
                  <strong className="text-base text-zinc-100">{calculatedNutrients.carbs}g</strong>
                  <span className="text-[9px] text-zinc-500 block">macro</span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Fat</span>
                  <strong className="text-base text-zinc-100">{calculatedNutrients.fat}g</strong>
                  <span className="text-[9px] text-zinc-500 block">macro</span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase block">Fibre</span>
                  <strong className="text-base text-sky-300">{calculatedNutrients.fiber}g</strong>
                  <span className="text-[9px] text-zinc-500 block">dietary</span>
                </div>
              </div>
            </div>

            {/* Scientific Source & Preparation Note */}
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-black/50 rounded-xl border border-white/10 flex items-start gap-2.5">
                <BookOpen className="w-4 h-4 text-[#a4ff78] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 block">
                    Verified Reference Source
                  </span>
                  <p className="text-zinc-200 font-semibold">{selectedFood.source}</p>
                </div>
              </div>

              {selectedFood.isVariableDish && (
                <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/25 flex items-start gap-2 text-amber-200">
                  <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Preparation Note:</strong>{' '}
                    {selectedFood.variableNote ||
                      'Nutritional values are standard recipe estimates and vary depending on cooking oil, ghee, and portion ratios.'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
