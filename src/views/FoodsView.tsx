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
        ? food.dietType === 'vegan' ||
          food.dietType === 'vegetarian' ||
          food.dietType === 'eggetarian'
        : true;

    const hay = `${food.name} ${food.category} ${food.alternateNames.join(' ')}`.toLowerCase();
    const hasConflict = profileExclusionTokens.some((tok) => {
      if (tok.length < 2) return false;
      if (hay.includes(tok)) return true;
      if (
        (tok.includes('milk') || tok.includes('dairy') || tok.includes('lactose')) &&
        food.category === 'Dairy & Alternatives' &&
        food.dietType !== 'vegan'
      ) {
        return true;
      }
      if (tok.includes('egg') && food.dietType === 'eggetarian') return true;
      if (
        tok.includes('gluten') &&
        (hay.includes('wheat') || hay.includes('roti') || hay.includes('chapati') || hay.includes('bread'))
      ) {
        return true;
      }
      return false;
    });

    const dailyBudget =
      profile?.calculatedMetrics?.targetDailyBudget || profile?.budgetAmount || 150;
    const { priceKey, defaultCost } = getPriceKeyAndDefault(food);
    const cost = customPrices[priceKey] ?? defaultCost;
    const budgetFriendly = cost <= Math.max(25, dailyBudget * 0.4);

    return {
      dietAllowed,
      hasConflict,
      budgetFriendly,
      isMatch: dietAllowed && !hasConflict && budgetFriendly,
    };
  };

  const recommendedFoods = useMemo(() => {
    if (!profile) return [];
    const isGain = profile.goal === 'gain_weight';
    const isLoss = profile.goal === 'lose_weight';

    return NUTRITION_DATABASE.filter((food) => checkProfileFit(food).isMatch)
      .sort((a, b) => {
        if (isGain) {
          return (
            b.standardProtein * 6 +
            b.standardCalories * 0.1 -
            (a.standardProtein * 6 + a.standardCalories * 0.1)
          );
        }
        if (isLoss) {
          const scoreA =
            (a.standardProtein * 4 + a.standardFiber * 3) / Math.max(30, a.standardCalories);
          const scoreB =
            (b.standardProtein * 4 + b.standardFiber * 3) / Math.max(30, b.standardCalories);
          return scoreB - scoreA;
        }
        return (
          b.standardProtein / Math.max(1, b.costPerServing) -
          a.standardProtein / Math.max(1, a.costPerServing)
        );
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

      if (onlyProfileMatches && profile && !checkProfileFit(food).isMatch) return false;
      return true;
    });

    if (searchQuery.trim()) {
      scored.sort((a, b) => b.score - a.score);
    }

    return scored.map((entry) => entry.food);
  }, [
    searchQuery,
    selectedCategory,
    dietFilter,
    onlyProfileMatches,
    profile,
    profileExclusionTokens,
    customPrices,
  ]);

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
    <div className="space-y-8 pb-12 animate-fade-in text-[#E8F5EE]">
      {/* Header */}
      <div className="pb-6 border-b border-[#6EE7B7]/20 space-y-2">
        <p className="kicker-label text-[#67E8F9] tabular-nums">
          ICMR-NIN IFCT 2017 &amp; USDA FoodData Central · <span className="text-[#BEF264]">{NUTRITION_DATABASE.length}</span> Foods Loaded
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.08]">
          <span className="font-normal text-[#A7F3D0]">Verified </span>
          <span className="font-bold text-gradient-mint">Food Database</span>{' '}
          <span className="font-bold text-white">&amp; </span>
          <span className="font-bold text-gradient-aqua">Serving Calculator</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#E8F5EE] max-w-2xl">
          Search staples or dishes, scale gram or serving portions, and adjust local grocery market rates.
        </p>
      </div>

      {/* Personalised Top Recommendations Strip */}
      {profile && recommendedFoods.length > 0 && (
        <section className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#6EE7B7]/18 bg-[#083022]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-[#34D399] shrink-0" />
              <span className="font-display font-bold text-white">
                Recommended for <span className="text-[#A7F3D0]">Your Profile</span>
              </span>
              <span className="text-[#C7E8D5] capitalize tabular-nums">
                ({profile.foodPreference.replace('_', ' ')} · {profile.goal.replace('_', ' ')} ·{' '}
                <span className="text-[#5EEAD4] font-semibold">
                  {currency}
                  {profile.calculatedMetrics?.targetDailyBudget || profile.budgetAmount}/day
                </span>
                )
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOnlyProfileMatches((prev) => !prev)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition self-start sm:self-auto whitespace-nowrap cursor-pointer ${
                onlyProfileMatches
                  ? 'bg-[#15803D] text-white border-[#4ADE80]/40 shadow-sm'
                  : 'bg-[#083324]/60 text-[#E8F5EE] border-[#6EE7B7]/28 hover:bg-[#0C4430]/75'
              }`}
            >
              {onlyProfileMatches ? 'Showing Profile Matches Only' : 'Filter to Profile Matches'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18">
            {recommendedFoods.map((rf) => {
              const { priceKey, defaultCost } = getPriceKeyAndDefault(rf);
              const cost = customPrices[priceKey] ?? defaultCost;
              return (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => openFoodCalculator(rf)}
                  className="p-4 hover:bg-[#083022]/45 text-left transition space-y-1 cursor-pointer"
                >
                  <p className="font-display text-xs font-bold text-white truncate">
                    {rf.name}
                  </p>
                  <p className="text-[11px] text-[#C7E8D5] truncate">{rf.standardPortion}</p>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="stat-value text-[#34D399] font-bold">{rf.standardProtein}g P</span>
                    <span className="stat-value text-[#A7F3D0] font-bold">
                      {currency}
                      {cost}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Autocomplete and Filters */}
      <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-5 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div ref={searchContainerRef} className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-[#5EEAD4] absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search Carrot, Dosa, Idli, Rice, Egg, Potato, Fish, Chicken, Spinach..."
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              className="w-full pl-10 pr-9 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-white placeholder-[#C7E8D5]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShowSuggestions(false);
                }}
                aria-label="Clear food search"
                className="absolute right-3 top-2.5 text-[#C7E8D5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {showSuggestions &&
              searchQuery.trim().length >= 1 &&
              autocompleteSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#052218]/92 backdrop-blur-xl border border-[#6EE7B7]/28 rounded-xl shadow-[0_16px_40px_rgba(2,12,8,0.45)] overflow-hidden divide-y divide-[#6EE7B7]/18">
                  {autocompleteSuggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery(item.name);
                        openFoodCalculator(item);
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#083324]/70 flex items-center justify-between gap-3 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-white truncate">{item.name}</p>
                        <p className="text-[11px] text-[#C7E8D5] truncate">
                          {item.category} · {item.standardPortion}
                        </p>
                      </div>
                      <span className="stat-value text-xs font-bold text-[#34D399] shrink-0">
                        {item.standardCalories} kcal
                      </span>
                    </button>
                  ))}
                </div>
              )}
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#5EEAD4] shrink-0" />
            <select
              aria-label="Filter by Diet Type"
              value={dietFilter}
              onChange={(e) => setDietFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-white focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
            >
              <option value="All">All Diets</option>
              <option value="Veg">Vegetarian &amp; Vegan</option>
              <option value="Vegan">Vegan Only</option>
              <option value="Egg">Eggetarian</option>
              <option value="Non-Veg">Non-Vegetarian</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-sm'
                  : 'bg-[#041D15]/48 text-[#C7E8D5] hover:text-white border border-[#6EE7B7]/22 hover:bg-[#083022]/55'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#6EE7B7]/18 text-xs text-[#C7E8D5]">
          <span className="tabular-nums">
            Showing <strong className="font-display text-white">{filteredFoods.length}</strong> of{' '}
            <strong className="font-display text-[#A7F3D0]">{NUTRITION_DATABASE.length}</strong> verified foods
          </span>
          {(searchQuery.trim() || selectedCategory !== 'All' || dietFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setDietFilter('All');
              }}
              className="text-[#34D399] hover:underline font-semibold whitespace-nowrap cursor-pointer"
            >
              Reset Search &amp; Filters
            </button>
          )}
        </div>
      </div>

      {/* Foods Grid */}
      {filteredFoods.length === 0 ? (
        <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-10 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-amber-300 mx-auto" />
          <h3 className="font-display font-bold text-white text-base">
            {searchQuery.trim()
              ? `"${searchQuery.trim()}" is not currently in the database.`
              : 'No foods match the active filters.'}
          </h3>
          <p className="text-xs text-[#C7E8D5] max-w-md mx-auto">
            Try another spelling, broaden the category filter, or reset search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setDietFilter('All');
            }}
            className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg transition cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
          >
            View All Foods
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFoods.map((food) => {
            const { priceKey, defaultCost } = getPriceKeyAndDefault(food);
            const currentCost = customPrices[priceKey] ?? defaultCost;
            const isCustom =
              customPrices[priceKey] !== undefined && customPrices[priceKey] !== defaultCost;
            const isEditing = editingFoodId === food.id;
            const fit = profile ? checkProfileFit(food) : null;

            return (
              <div
                key={food.id}
                className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-5 border border-[#6EE7B7]/22 hover:border-[#4ADE80]/45 shadow-[0_12px_32px_rgba(2,14,10,0.34)] flex flex-col justify-between space-y-4 transition"
              >
                <div className="space-y-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#5EEAD4] capitalize">
                      <span>{food.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{food.dietType.replace('_', ' ')}</span>
                      {fit?.hasConflict && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-rose-300 font-bold">Allergy/Avoid</span>
                        </>
                      )}
                      {!fit?.hasConflict && fit?.isMatch && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#34D399] font-bold">Profile Match</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display font-bold text-white text-base sm:text-lg mt-1 leading-snug">
                      {food.name}
                    </h3>
                    <p className="text-xs text-[#C7E8D5]">
                      Serving: <strong className="text-[#A7F3D0] font-medium">{food.standardPortion}</strong>
                    </p>
                  </div>

                  {/* 5-Nutrient Breakdown */}
                  <div className="grid grid-cols-5 divide-x divide-[#6EE7B7]/18 py-2 bg-[#083022]/52 rounded-lg text-center text-xs border border-[#6EE7B7]/20">
                    <div>
                      <span className="text-[11px] text-[#C7E8D5] block">Kcal</span>
                      <span className="stat-value font-extrabold text-white">{food.standardCalories}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#C7E8D5] block">Prot</span>
                      <span className="stat-value font-extrabold text-[#34D399]">{food.standardProtein}g</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#C7E8D5] block">Carbs</span>
                      <span className="stat-value font-extrabold text-[#FDE68A]">{food.standardCarbs}g</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#C7E8D5] block">Fat</span>
                      <span className="stat-value font-extrabold text-[#A7F3D0]">{food.standardFat}g</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#C7E8D5] block">Fibre</span>
                      <span className="stat-value font-extrabold text-[#67E8F9]">{food.standardFiber}g</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#C7E8D5] tabular-nums">
                    Per 100g: {food.caloriesPer100g} kcal · {food.proteinPer100g}g P ·{' '}
                    {food.fiberPer100g}g Fib
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-[#C7E8D5]">
                    <BookOpen className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                    <span className="truncate">{food.source}</span>
                  </div>
                </div>

                {/* Calculator + Local Price Controls */}
                <div className="pt-3 border-t border-[#6EE7B7]/18 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[#C7E8D5] block">Est. Cost</span>
                    {!isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <span className="stat-value text-sm font-bold text-[#A7F3D0]">
                          {currency}
                          {currentCost}
                        </span>
                        {isCustom && (
                          <span className="text-[11px] text-[#34D399] font-semibold">· Custom</span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-[#C7E8D5] font-semibold">{currency}</span>
                        <input
                          type="number"
                          min="0"
                          max="5000"
                          value={editPriceValue}
                          onChange={(e) => setEditPriceValue(parseInt(e.target.value, 10) || 0)}
                          className="w-16 px-2 py-0.5 bg-[#041D15]/80 border border-[#4ADE80] rounded font-semibold tabular-nums text-xs text-white"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openFoodCalculator(food)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg transition whitespace-nowrap cursor-pointer shadow-[0_2px_8px_rgba(2,18,12,0.28)]"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>Serving Calc</span>
                    </button>

                    {!isEditing ? (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(food)}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#E8F5EE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition whitespace-nowrap cursor-pointer"
                        title="Edit local store cost"
                      >
                        <Edit2 className="w-3 h-3 text-[#34D399]" />
                        <span>Price</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSavePrice(food)}
                          className="p-1.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white rounded-lg transition cursor-pointer"
                          title="Save price"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetPrice(food)}
                          className="p-1.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] rounded-lg transition border border-[#6EE7B7]/28 cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#6EE7B7]/18">
              <div>
                <p className="font-display text-xs font-semibold text-[#5EEAD4] capitalize">
                  {selectedFood.category} · {selectedFood.dietType.replace('_', ' ')}
                </p>
                <h3 className="font-display font-bold text-lg text-white mt-0.5">
                  {selectedFood.name}
                </h3>
                <p className="text-xs text-[#C7E8D5]">
                  Standard Serving:{' '}
                  <strong className="text-[#A7F3D0]">{selectedFood.standardPortion}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFood(null)}
                aria-label="Close food details"
                className="p-1.5 rounded-lg bg-[#083022]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-[#083022]/52 rounded-xl border border-[#6EE7B7]/20 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[#34D399] flex items-center gap-1.5">
                  <Scale className="w-4 h-4" />
                  <span>Adjust Serving Size</span>
                </span>
                <div className="inline-flex rounded-lg bg-[#041D15]/60 p-0.5 border border-[#6EE7B7]/22 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCalcMode('serving')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      calcMode === 'serving'
                        ? 'bg-[#15803D] text-white shadow-sm'
                        : 'text-[#C7E8D5] hover:text-white'
                    }`}
                  >
                    By Servings
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcMode('grams')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      calcMode === 'grams'
                        ? 'bg-[#15803D] text-white shadow-sm'
                        : 'text-[#C7E8D5] hover:text-white'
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
                        type="button"
                        onClick={() => setServingMultiplier(mult)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition cursor-pointer ${
                          servingMultiplier === mult
                            ? 'bg-[#15803D] text-white border border-[#4ADE80]/30'
                            : 'bg-[#041D15]/55 text-[#E8F5EE] border border-[#6EE7B7]/22 hover:bg-[#083324]/65'
                        }`}
                      >
                        {mult}× ({Math.round(selectedFood.portionGrams * mult)}g)
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label className="text-[#C7E8D5]">Custom Multiplier:</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="20"
                      value={servingMultiplier}
                      onChange={(e) =>
                        setServingMultiplier(Math.max(0.25, parseFloat(e.target.value) || 1))
                      }
                      className="w-24 px-2.5 py-1.5 bg-[#041D15]/75 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-white text-xs"
                    />
                    <span className="text-[#C7E8D5] tabular-nums">
                      = {activeCalculatorGrams}g
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {[50, 100, 150, 200, 250].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setCustomGrams(g)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition cursor-pointer ${
                          customGrams === g
                            ? 'bg-[#15803D] text-white border border-[#4ADE80]/30'
                            : 'bg-[#041D15]/55 text-[#E8F5EE] border border-[#6EE7B7]/22 hover:bg-[#083324]/65'
                        }`}
                      >
                        {g}g
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label className="text-[#C7E8D5]">Custom Weight (g / ml):</label>
                    <input
                      type="number"
                      min="1"
                      max="2000"
                      value={customGrams}
                      onChange={(e) =>
                        setCustomGrams(Math.max(1, parseInt(e.target.value, 10) || 100))
                      }
                      className="w-24 px-2.5 py-1.5 bg-[#041D15]/75 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-white text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#C7E8D5] font-medium">
                  Nutrition for{' '}
                  <strong className="font-display text-white font-bold tabular-nums">
                    {activeCalculatorGrams}g / ml
                  </strong>
                </span>
                <span className="stat-value text-[#34D399] font-bold">
                  Est. Cost: {currency}
                  {Math.round(
                    ((customPrices[getPriceKeyAndDefault(selectedFood).priceKey] ??
                      getPriceKeyAndDefault(selectedFood).defaultCost) *
                      activeCalculatorGrams) /
                      Math.max(1, selectedFood.portionGrams)
                  )}
                </span>
              </div>

              <div className="grid grid-cols-5 divide-x divide-[#6EE7B7]/18 p-3 bg-[#083022]/52 rounded-xl border border-[#6EE7B7]/20 text-center">
                <div>
                  <span className="text-[11px] text-[#C7E8D5] block">Calories</span>
                  <strong className="stat-value text-lg font-extrabold text-white">
                    {calculatedNutrients.calories}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#C7E8D5] block">Protein</span>
                  <strong className="stat-value text-lg font-extrabold text-[#34D399]">
                    {calculatedNutrients.protein}g
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#C7E8D5] block">Carbs</span>
                  <strong className="stat-value text-lg font-extrabold text-[#A7F3D0]">
                    {calculatedNutrients.carbs}g
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#C7E8D5] block">Fat</span>
                  <strong className="stat-value text-lg font-extrabold text-white">{calculatedNutrients.fat}g</strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#C7E8D5] block">Fibre</span>
                  <strong className="stat-value text-lg font-extrabold text-[#5EEAD4]">
                    {calculatedNutrients.fiber}g
                  </strong>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-[#083022]/55 rounded-lg border border-[#6EE7B7]/20 flex items-start gap-2.5">
                <BookOpen className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] text-[#C7E8D5] block">Verified Reference Source</span>
                  <p className="text-[#A7F3D0] font-semibold">{selectedFood.source}</p>
                </div>
              </div>

              {selectedFood.isVariableDish && (
                <div className="p-3 bg-amber-950/60 rounded-lg border border-amber-400/35 flex items-start gap-2 text-amber-100">
                  <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-200">Preparation Note:</strong>{' '}
                    {selectedFood.variableNote ||
                      'Nutritional values are standard recipe estimates and vary depending on cooking oil and portion ratios.'}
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
