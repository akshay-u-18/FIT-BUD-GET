import { FoodItem, INITIAL_FOOD_DATABASE } from '../data/foodDatabase';
import { MealItemEntry, MealPlan, HealthInfo } from '../../server/db';

export interface DietGeneratorInput {
  targetCalories: number;
  targetProtein: number;
  foodPreference: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian' | 'mixed';
  allergies: string[];
  healthInfo?: HealthInfo;
  dailyBudget: number;
  customPrices?: Record<string, number>;
  workoutStatus?: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout';
  isWorkoutDay?: boolean;
  workoutType?: string;
  workoutDuration?: number;
  goal?: 'maintain_weight' | 'lose_weight' | 'gain_weight' | 'improve_general_fitness';
}

/**
 * Priority Order Filter:
 * 1. Serious allergies and medical safety restrictions
 * 2. Doctor-prescribed dietary restrictions
 * 3. User-selected food restrictions (avoid added sugar, low-salt, etc.)
 * 4. Nutrition and fitness goals
 * 5. Daily food budget
 * 6. Food preferences
 * Never recommend a food that directly violates a saved allergy or restriction.
 */
export function filterFoodsForUser(
  preference: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian' | 'mixed',
  allergies: string[],
  healthInfo?: HealthInfo,
  customPrices?: Record<string, number>
): FoodItem[] {
  // Aggregate all exclusion terms from all possible sources
  const exclusionTokens: string[] = [];

  // Source 1: Standard allergies array
  (allergies || []).forEach((a) => {
    if (a && a.trim()) exclusionTokens.push(a.toLowerCase().trim());
  });

  // Source 2: Dedicated "Foods I must avoid" text field
  if (healthInfo?.foodsToAvoid) {
    healthInfo.foodsToAvoid
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach((t) => exclusionTokens.push(t));
  }

  // Source 3: Personally avoided foods (legacy / synced)
  if (healthInfo?.personallyAvoidedFoods) {
    healthInfo.personallyAvoidedFoods
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach((t) => exclusionTokens.push(t));
  }

  // Source 4: Dedicated allergy details
  if (healthInfo?.allergyDetails) {
    healthInfo.allergyDetails
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach((t) => exclusionTokens.push(t));
  }

  // Source 5: Dedicated "Dietary instructions given by my doctor" text field
  if (healthInfo?.doctorInstructions) {
    healthInfo.doctorInstructions
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach((phrase) => {
        const clean = phrase.replace(/^(no|avoid|stop|limit|exclude|strictly no|cut)\s+/i, '').trim();
        if (clean) exclusionTokens.push(clean);
        exclusionTokens.push(phrase);
      });
  }

  // Source 6: Doctor restrictions details (legacy / synced)
  if (healthInfo?.doctorRestrictionsDetails) {
    healthInfo.doctorRestrictionsDetails
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach((t) => exclusionTokens.push(t));
  }

  // Check specific restriction flags
  const foodRestrictions = healthInfo?.foodRestrictions || [];
  const medicalConditions = healthInfo?.medicalConditions || [];

  const mustAvoidAddedSugar =
    foodRestrictions.includes('avoid_added_sugar') ||
    medicalConditions.some((c) => c.includes('diabetes'));

  const mustAvoidHighSalt =
    foodRestrictions.includes('low_salt') ||
    medicalConditions.some((c) => c.includes('high_blood_pressure'));

  // Effective diet preference with priority override
  let effectivePreference = preference;
  if (foodRestrictions.includes('vegan')) {
    effectivePreference = 'vegan';
  } else if (foodRestrictions.includes('vegetarian')) {
    effectivePreference = 'vegetarian';
  } else if (foodRestrictions.includes('non_vegetarian') && preference !== 'vegan' && preference !== 'vegetarian') {
    effectivePreference = 'non_vegetarian';
  }

  return INITIAL_FOOD_DATABASE.map((item) => {
    const customCost = customPrices?.[item.id];
    return customCost !== undefined ? { ...item, cost: customCost } : item;
  }).filter((item) => {
    const itemName = item.name.toLowerCase();
    const itemCat = item.category.toLowerCase();
    const itemAllergens = (item.allergens || []).map((a) => a.toLowerCase());

    // Check against all accumulated exclusion tokens
    const isExcluded = exclusionTokens.some((token) => {
      if (!token || token.length < 2) return false;

      // Exact substring matching in name or category
      if (itemName.includes(token) || itemCat.includes(token)) return true;

      // Allergen tag matches
      if (itemAllergens.some((a) => a.includes(token) || token.includes(a))) return true;

      // Specialized semantic matching for common allergens & food groups
      if ((token.includes('dairy') || token.includes('milk') || token.includes('lactose')) &&
          (itemCat.includes('dairy') || itemAllergens.includes('milk') || itemName.includes('milk') || itemName.includes('curd') || itemName.includes('paneer') || itemName.includes('yogurt'))) {
        return true;
      }

      if ((token.includes('gluten') || token.includes('wheat') || token.includes('atta')) &&
          (itemAllergens.includes('gluten') || itemName.includes('wheat') || itemName.includes('roti') || itemName.includes('chapati') || itemName.includes('bread'))) {
        return true;
      }

      if ((token.includes('egg') || token.includes('poultry egg')) &&
          (item.dietType === 'eggetarian' || itemAllergens.includes('eggs') || itemName.includes('egg'))) {
        return true;
      }

      if ((token.includes('peanut') || token.includes('groundnut')) &&
          (itemAllergens.includes('peanuts') || itemName.includes('peanut'))) {
        return true;
      }

      if ((token.includes('nut') || token.includes('tree nut') || token.includes('almond')) &&
          (itemAllergens.includes('nuts') || itemName.includes('almond') || itemName.includes('cashew') || itemName.includes('walnut'))) {
        return true;
      }

      if ((token.includes('soy') || token.includes('soya')) &&
          (itemAllergens.includes('soy') || itemName.includes('soya') || itemName.includes('tofu'))) {
        return true;
      }

      if ((token.includes('fish') || token.includes('seafood') || token.includes('prawn') || token.includes('shellfish')) &&
          (itemAllergens.includes('fish') || itemName.includes('fish') || itemName.includes('rohu') || itemName.includes('catla'))) {
        return true;
      }

      if ((token.includes('chicken') || token.includes('poultry') || token.includes('meat') || token.includes('pork') || token.includes('beef') || token.includes('mutton')) &&
          (item.dietType === 'non_vegetarian' || itemName.includes('chicken') || itemName.includes('fish') || itemName.includes('meat'))) {
        return true;
      }

      if (token.includes('mushroom') && itemName.includes('mushroom')) return true;

      return false;
    });

    if (isExcluded) return false;

    // Additional restriction: Avoid Added Sugar
    if (mustAvoidAddedSugar) {
      if (itemName.includes('added sugar') || itemName.includes('syrup') || itemName.includes('sweetened') || itemName.includes('dessert') || itemName.includes('candy')) {
        return false;
      }
    }

    // Additional restriction: Low Salt
    if (mustAvoidHighSalt) {
      if (itemName.includes('pickle') || itemName.includes('salted chips') || itemName.includes('cured')) {
        return false;
      }
    }

    // Check diet preference: Vegetarian STRICTLY excludes meat, fish, and eggs
    if (effectivePreference === 'vegan') {
      return item.dietType === 'vegan';
    }
    if (effectivePreference === 'vegetarian') {
      return item.dietType === 'vegan' || item.dietType === 'vegetarian';
    }
    if (effectivePreference === 'eggetarian') {
      return (
        item.dietType === 'vegan' ||
        item.dietType === 'vegetarian' ||
        item.dietType === 'eggetarian'
      );
    }

    // Non-vegetarian eats all verified foods
    return true;
  });
}

/**
 * Generates an affordable, health-aware, balanced 5-meal daily plan adhering strictly to:
 * 1. Health restrictions & doctor instructions (Priority 1 & 2)
 * 2. Calories, protein & macro targets (Priority 4)
 * 3. Daily food budget (Priority 5)
 * 4. Food preferences (Priority 6)
 */
export function generatePersonalizedDiet(input: DietGeneratorInput): MealPlan[] {
  const targetBudget = Math.max(40, input.dailyBudget || 100);
  const workoutStatus = input.workoutStatus || (input.isWorkoutDay === false ? 'rest_day' : 'workout_day');
  const isWorkoutDay = workoutStatus === 'workout_day';
  const isLightActivity = workoutStatus === 'light_activity';
  const isUnsure = workoutStatus === 'unsure';
  const isRestDay = workoutStatus === 'rest_day' || workoutStatus === 'missed_workout';

  const healthInfo = input.healthInfo;
  const medicalConditions = healthInfo?.medicalConditions || [];
  const foodRestrictions = healthInfo?.foodRestrictions || [];

  const hasDiabetes = medicalConditions.some((c) => c.includes('diabetes') || c.includes('blood sugar'));
  const hasKidney = medicalConditions.some((c) => c.includes('kidney'));
  const hasHeartOrCholesterol = medicalConditions.some((c) => c.includes('heart') || c.includes('cholesterol'));
  const hasDigestive = medicalConditions.some((c) => c.includes('digestive'));
  const avoidsAddedSugar = foodRestrictions.includes('avoid_added_sugar') || hasDiabetes;

  // 1. FILTER FOOD DATABASE WITH STRICT EXCLUSION
  const availableFoods = filterFoodsForUser(
    input.foodPreference,
    input.allergies,
    input.healthInfo,
    input.customPrices
  );

  const byId = (id: string): FoodItem | undefined => availableFoods.find((f) => f.id === id);

  // Helper to convert FoodItem to MealItemEntry with exact portion price
  const toEntry = (food: FoodItem, quantity: number = 1): MealItemEntry => {
    const qty = Math.max(0.25, Math.round(quantity * 100) / 100);
    const unitPrice = input.customPrices?.[food.id] ?? food.cost;
    const computedCost = Math.round(unitPrice * qty);

    return {
      foodId: food.id,
      name: food.name,
      servingSize: food.servingSize,
      quantity: qty,
      calories: Math.round(food.calories * qty),
      protein: Number((food.protein * qty).toFixed(1)),
      carbs: Math.round(food.carbs * qty),
      fat: Math.round(food.fat * qty),
      fiber: Number(((food.fiber ?? 2.0) * qty).toFixed(1)),
      cost: computedCost,
      marketRatePerUnit: food.marketRatePerUnit,
      referenceUnit: food.referenceUnit,
      pricingSourceNote: food.pricingSourceNote,
    };
  };

  // Safe pantry references from filtered pool
  const chapati = byId('chapati-1');
  const whiteRice = byId('white-rice-1');
  const brownRice = byId('brown-rice-1');
  // For blood sugar condition or diabetes: prefer brown rice or chapati over polished white rice
  const stapleRice = (hasDiabetes && brownRice) ? brownRice : (whiteRice || brownRice);

  const oats = byId('oats-1');
  const poha = byId('poha-1');
  const banana = byId('banana-1');
  const apple = byId('apple-1') || byId('guava-1');
  const guava = byId('guava-1') || byId('papaya-1') || byId('apple-1');
  const milk = byId('milk-cow-1');
  const curd = byId('curd-1');
  const moongDal = byId('moong-dal-1') || byId('chana-dal-1');
  const chanaDal = byId('chana-dal-1') || byId('toor-dal-1');
  const rajma = byId('rajma-1') || byId('chickpeas-chhole-1');
  const soya = byId('soya-chunks-1');
  const tofu = byId('tofu-1');
  const peanuts = byId('roasted-peanuts-1');
  const roastedChana = byId('roasted-chana-1');
  const sprouts = byId('sprouts-moong-1');
  const salad = byId('cucumber-tomato-salad-1');
  const sabzi = byId('spinach-palak-1') || byId('mixed-veg-curry-1');
  const eggs = byId('whole-eggs-2');
  const eggWhites = byId('egg-whites-3');
  const chicken = byId('chicken-curry-1');
  const chickenBreast = byId('chicken-breast-1');
  const fish = byId('fish-rohu-1');
  const paneer = byId('paneer-1');
  const flaxseeds = byId('flaxseeds-1');

  // Meal arrays
  let breakfastItems: MealItemEntry[] = [];
  let midMorningItems: MealItemEntry[] = [];
  let lunchItems: MealItemEntry[] = [];
  let eveningItems: MealItemEntry[] = [];
  let dinnerItems: MealItemEntry[] = [];

  // ==========================================
  // 1. TIER-BASED MEAL ASSEMBLY (Respects Health & Budget)
  // ==========================================

  // Ultra-frugal / Budget <= ₹110
  if (targetBudget <= 110) {
    // 1. Breakfast (~₹18-₹22)
    if (input.foodPreference === 'non_vegetarian' || input.foodPreference === 'eggetarian') {
      if (hasHeartOrCholesterol && eggWhites) {
        breakfastItems.push(toEntry(eggWhites, 1));
      } else if (eggs) {
        breakfastItems.push(toEntry(eggs, 1));
      }
      if (chapati) breakfastItems.push(toEntry(chapati, 1));
      if (!hasDiabetes && banana) breakfastItems.push(toEntry(banana, 1));
      else if (guava) breakfastItems.push(toEntry(guava, 1));
    } else {
      if (hasDiabetes && oats) {
        breakfastItems.push(toEntry(oats, 0.8)); // High fiber oats flattens glucose spike
      } else if (poha) {
        breakfastItems.push(toEntry(poha, 1));
      } else if (oats) {
        breakfastItems.push(toEntry(oats, 0.8));
      }
      if (milk && input.foodPreference !== 'vegan') breakfastItems.push(toEntry(milk, 1));
      if (!hasDiabetes && banana) breakfastItems.push(toEntry(banana, 1));
      else if (guava) breakfastItems.push(toEntry(guava, 1));
    }

    // 2. Mid-Morning Snack (~₹5)
    if (peanuts) {
      midMorningItems.push(toEntry(peanuts, 1));
    } else if (roastedChana) {
      midMorningItems.push(toEntry(roastedChana, 1));
    } else if (sprouts) {
      midMorningItems.push(toEntry(sprouts, 1));
    }

    // 3. Lunch (~₹24-₹28)
    if (chapati) lunchItems.push(toEntry(chapati, 1));
    if (moongDal) lunchItems.push(toEntry(moongDal, 1));
    if (curd && input.foodPreference !== 'vegan') lunchItems.push(toEntry(curd, 1));
    if (stapleRice) lunchItems.push(toEntry(stapleRice, 0.75));
    if (salad) lunchItems.push(toEntry(salad, hasDiabetes ? 1.2 : 0.8)); // Extra fiber for diabetes

    // 4. Evening Snack (~₹5)
    // Soya chunks: 21g protein for ₹5 (moderated if kidney condition)
    if (soya) {
      eveningItems.push(toEntry(soya, hasKidney ? 0.5 : 1));
    } else if (roastedChana) {
      eveningItems.push(toEntry(roastedChana, 1));
    } else if (sprouts) {
      eveningItems.push(toEntry(sprouts, 1));
    }

    // 5. Dinner (~₹18-₹22)
    if (stapleRice) dinnerItems.push(toEntry(stapleRice, 0.8));
    if (rajma) {
      dinnerItems.push(toEntry(rajma, 1));
    } else if (chanaDal) {
      dinnerItems.push(toEntry(chanaDal, 1));
    }
    if (sabzi) dinnerItems.push(toEntry(sabzi, 1));
  }
  // Moderate Budget: ₹111 to ₹170/day
  else if (targetBudget <= 170) {
    // 1. Breakfast (~₹25-₹30)
    if (oats) {
      breakfastItems.push(toEntry(oats, 1));
    } else if (chapati) {
      breakfastItems.push(toEntry(chapati, 1.5));
    }
    if (milk && input.foodPreference !== 'vegan') breakfastItems.push(toEntry(milk, 1));
    if (hasHeartOrCholesterol && flaxseeds) breakfastItems.push(toEntry(flaxseeds, 1));
    if (!hasDiabetes && banana) breakfastItems.push(toEntry(banana, 1));
    else if (apple) breakfastItems.push(toEntry(apple, 1));

    if ((input.foodPreference === 'non_vegetarian' || input.foodPreference === 'eggetarian')) {
      if (hasHeartOrCholesterol && eggWhites) breakfastItems.push(toEntry(eggWhites, 1));
      else if (eggs) breakfastItems.push(toEntry(eggs, 1));
    }

    // 2. Mid-Morning Snack (~₹8-₹12)
    if (roastedChana) midMorningItems.push(toEntry(roastedChana, 1));
    if (guava) midMorningItems.push(toEntry(guava, 1));
    else if (peanuts) midMorningItems.push(toEntry(peanuts, 1));

    // 3. Lunch (~₹38-₹45)
    if (input.foodPreference === 'non_vegetarian' && chicken) {
      lunchItems.push(toEntry(chicken, 1));
      if (chapati) lunchItems.push(toEntry(chapati, 1));
      if (stapleRice) lunchItems.push(toEntry(stapleRice, 1));
      if (salad) lunchItems.push(toEntry(salad, 1));
    } else {
      if (chapati) lunchItems.push(toEntry(chapati, 1.5));
      if (moongDal) lunchItems.push(toEntry(moongDal, 1));
      if (curd && input.foodPreference !== 'vegan') lunchItems.push(toEntry(curd, 1));
      if (stapleRice) lunchItems.push(toEntry(stapleRice, 1));
      if (salad) lunchItems.push(toEntry(salad, 1));
      if (paneer && !hasHeartOrCholesterol && targetBudget >= 145) {
        lunchItems.push(toEntry(paneer, 0.5));
      } else if (tofu && targetBudget >= 145) {
        lunchItems.push(toEntry(tofu, 0.6));
      }
    }

    // 4. Evening Snack (~₹10-₹15)
    if (soya) eveningItems.push(toEntry(soya, hasKidney ? 0.6 : 1));
    if (sprouts) eveningItems.push(toEntry(sprouts, 1));

    // 5. Dinner (~₹25-₹35)
    if (input.foodPreference === 'non_vegetarian' && fish && targetBudget >= 140) {
      dinnerItems.push(toEntry(fish, 1));
      if (stapleRice) dinnerItems.push(toEntry(stapleRice, 1));
      if (sabzi) dinnerItems.push(toEntry(sabzi, 1));
    } else {
      if (stapleRice) dinnerItems.push(toEntry(stapleRice, 1));
      if (rajma) dinnerItems.push(toEntry(rajma, 1));
      if (sabzi) dinnerItems.push(toEntry(sabzi, 1));
      if (chapati) dinnerItems.push(toEntry(chapati, 1));
    }
  }
  // High Budget: > ₹170/day
  else {
    // 1. Breakfast (~₹35-₹45)
    if (oats) breakfastItems.push(toEntry(oats, 1));
    if (milk && input.foodPreference !== 'vegan') breakfastItems.push(toEntry(milk, 1.25));
    if (hasHeartOrCholesterol && flaxseeds) breakfastItems.push(toEntry(flaxseeds, 1));
    if (!hasDiabetes && banana) breakfastItems.push(toEntry(banana, 1));
    else if (apple) breakfastItems.push(toEntry(apple, 1));

    if ((input.foodPreference === 'non_vegetarian' || input.foodPreference === 'eggetarian')) {
      if (hasHeartOrCholesterol && eggWhites) breakfastItems.push(toEntry(eggWhites, 1));
      else if (eggs) breakfastItems.push(toEntry(eggs, 1));
    }

    // 2. Mid-Morning Snack (~₹20-₹25)
    const almonds = byId('almonds-raw-1');
    if (almonds && !hasKidney) {
      midMorningItems.push(toEntry(almonds, 1));
    } else if (peanuts) {
      midMorningItems.push(toEntry(peanuts, 1.2));
    }
    if (guava) midMorningItems.push(toEntry(guava, 1));

    // 3. Lunch (~₹55-₹70)
    if (input.foodPreference === 'non_vegetarian' && (chickenBreast || chicken)) {
      const poultry = chickenBreast || chicken!;
      lunchItems.push(toEntry(poultry, hasKidney ? 0.75 : 1));
      if (chapati) lunchItems.push(toEntry(chapati, 1.5));
      if (stapleRice) lunchItems.push(toEntry(stapleRice, 1));
      if (salad) lunchItems.push(toEntry(salad, 1));
      if (curd) lunchItems.push(toEntry(curd, 1));
    } else {
      if (paneer && !hasHeartOrCholesterol) lunchItems.push(toEntry(paneer, 1));
      else if (tofu) lunchItems.push(toEntry(tofu, 1));
      if (chapati) lunchItems.push(toEntry(chapati, 1.5));
      if (moongDal) lunchItems.push(toEntry(moongDal, 1));
      if (curd) lunchItems.push(toEntry(curd, 1));
      if (salad) lunchItems.push(toEntry(salad, 1));
    }

    // 4. Evening Snack (~₹15-₹25)
    if (eggWhites && (input.foodPreference === 'non_vegetarian' || input.foodPreference === 'eggetarian')) {
      eveningItems.push(toEntry(eggWhites, 1));
    } else if (soya) {
      eveningItems.push(toEntry(soya, hasKidney ? 0.6 : 1));
      if (sprouts) eveningItems.push(toEntry(sprouts, 1));
    }

    // 5. Dinner (~₹45-₹60)
    if (input.foodPreference === 'non_vegetarian' && (fish || chicken)) {
      dinnerItems.push(toEntry(fish || chicken!, 1));
      if (stapleRice) dinnerItems.push(toEntry(stapleRice, 1));
      if (sabzi) dinnerItems.push(toEntry(sabzi, 1));
      if (salad) dinnerItems.push(toEntry(salad, 1));
    } else {
      if (stapleRice) dinnerItems.push(toEntry(stapleRice, 1));
      if (rajma) dinnerItems.push(toEntry(rajma, 1));
      if (sabzi) dinnerItems.push(toEntry(sabzi, 1));
      if (chapati) dinnerItems.push(toEntry(chapati, 1));
      if (curd) dinnerItems.push(toEntry(curd, 1));
    }
  }

  // ==========================================
  // 1.5. WORKOUT ACTIVITY CALIBRATION
  // ==========================================
  if (isWorkoutDay) {
    // WORKOUT DAY: Quick-acting natural energizer + post-workout recovery protein
    if (!hasDiabetes && banana && !eveningItems.some((i) => i.foodId === 'banana-1')) {
      eveningItems.push(toEntry(banana, 1));
    } else if (hasDiabetes && apple && !eveningItems.some((i) => i.foodId === 'apple-1')) {
      eveningItems.push(toEntry(apple, 1)); // Blood-sugar conscious pre-workout fruit
    }
    if (soya && !hasKidney && !eveningItems.some((i) => i.foodId === 'soya-chunks-1')) {
      eveningItems.push(toEntry(soya, 0.75));
    }
  } else if (isRestDay) {
    // REST DAY: Moderates high-glycemic starches, enhances fiber & restorative protein
    if (salad && !dinnerItems.some((i) => i.foodId === 'cucumber-tomato-salad-1')) {
      dinnerItems.push(toEntry(salad, 1));
    }
    dinnerItems = dinnerItems.map((item) => {
      if ((item.foodId === 'white-rice-1' || item.foodId === 'brown-rice-1') && item.quantity > 0.75) {
        return {
          ...item,
          quantity: 0.75,
          calories: Math.round(item.calories * 0.75),
          carbs: Math.round(item.carbs * 0.75),
          cost: Math.round(item.cost * 0.75),
        };
      }
      return item;
    });
  } else if (isLightActivity) {
    // LIGHT ACTIVITY: Hydrating fruit & steady mobility allowance
    const lightFruit = guava || apple || banana;
    if (lightFruit && !midMorningItems.some((i) => i.foodId === lightFruit.id)) {
      midMorningItems.push(toEntry(lightFruit, 1));
    }
  } else if (isUnsure) {
    // UNSURE: Steady sustaining staples (sprouts)
    if (sprouts && !midMorningItems.some((i) => i.foodId === 'sprouts-moong-1')) {
      midMorningItems.push(toEntry(sprouts, 1));
    }
  }

  // ==========================================
  // 1.7. GOAL & TARGET CALORIE CALIBRATION
  // ==========================================
  const sumItemsCalories = () =>
    [...breakfastItems, ...midMorningItems, ...lunchItems, ...eveningItems, ...dinnerItems].reduce(
      (sum, item) => sum + item.calories,
      0
    );
  const sumItemsCost = () =>
    [...breakfastItems, ...midMorningItems, ...lunchItems, ...eveningItems, ...dinnerItems].reduce(
      (sum, item) => sum + item.cost,
      0
    );

  const isWeightGainGoal =
    input.goal === 'gain_weight' ||
    (input.targetCalories > 0 && sumItemsCalories() < input.targetCalories - 250);
  const isWeightLossGoal =
    input.goal === 'lose_weight' ||
    (input.targetCalories > 0 && sumItemsCalories() > input.targetCalories + 220);

  if (isWeightGainGoal && sumItemsCost() < targetBudget - 6) {
    // Boost clean calories and protein with affordable staples within remaining budget
    if (chapati && sumItemsCost() + chapati.cost <= targetBudget) {
      lunchItems.push(toEntry(chapati, 1));
    }
    if (!hasDiabetes && banana && sumItemsCost() + banana.cost <= targetBudget && !breakfastItems.some((i) => i.foodId === 'banana-1')) {
      breakfastItems.push(toEntry(banana, 1));
    }
    if (peanuts && sumItemsCost() + peanuts.cost <= targetBudget && !eveningItems.some((i) => i.foodId === 'roasted-peanuts-1')) {
      eveningItems.push(toEntry(peanuts, 1));
    }
    if (stapleRice && sumItemsCalories() < input.targetCalories - 150 && sumItemsCost() + stapleRice.cost <= targetBudget) {
      dinnerItems = dinnerItems.map((i) =>
        i.foodId === stapleRice.id ? toEntry(stapleRice, Math.min(2, i.quantity + 0.5)) : i
      );
    }
  } else if (isWeightLossGoal) {
    // Moderate starchy carbs while preserving protein and adding low-kcal satiety
    const trimStaples = (items: MealItemEntry[]) =>
      items.map((item) => {
        if (item.foodId === 'white-rice-1' || item.foodId === 'brown-rice-1' || item.foodId === 'chapati-1') {
          const foodDef = availableFoods.find((f) => f.id === item.foodId);
          if (foodDef && item.quantity > 0.75) {
            return toEntry(foodDef, Math.max(0.75, Number((item.quantity * 0.75).toFixed(2))));
          }
        }
        return item;
      });
    lunchItems = trimStaples(lunchItems);
    dinnerItems = trimStaples(dinnerItems);
    if (salad && !dinnerItems.some((i) => i.foodId === salad.id) && sumItemsCost() + salad.cost <= targetBudget) {
      dinnerItems.push(toEntry(salad, 1));
    }
  }

  // ==========================================
  // 1.8. SAFE FALLBACK GUARD FOR HEAVILY RESTRICTED PROFILES
  // ==========================================
  // If extensive allergies or doctor restrictions emptied any meal, ensure a safe compliant item is included
  const ensureMealNotEmpty = (items: MealItemEntry[], mealName: string): MealItemEntry[] => {
    if (items.length > 0) return items;

    // Try finding ANY safe food from availableFoods
    const fallbackFood =
      availableFoods.find((f) => f.category === 'Vegetables' || f.category === 'Fruits') ||
      availableFoods[0];

    if (fallbackFood) {
      return [toEntry(fallbackFood, 1)];
    }

    // Absolute clinical safeguard if user has excluded literally all items in the database
    return [
      {
        foodId: 'safe-produce-custom',
        name: 'Personalized Clinical Safe Option',
        servingSize: '1 portion (prescribed safe foods)',
        quantity: 1,
        calories: 120,
        protein: 3.5,
        carbs: 22,
        fat: 1.0,
        fiber: 3.0,
        cost: 6,
        pricingSourceNote: 'Safeguard: Strict adherence to declared doctor restrictions and allergen exclusions.',
      },
    ];
  };

  breakfastItems = ensureMealNotEmpty(breakfastItems, 'Breakfast');
  midMorningItems = ensureMealNotEmpty(midMorningItems, 'Mid-Morning Snack');
  lunchItems = ensureMealNotEmpty(lunchItems, 'Lunch');
  eveningItems = ensureMealNotEmpty(eveningItems, 'Evening Snack');
  dinnerItems = ensureMealNotEmpty(dinnerItems, 'Dinner');

  // Helper to compile a meal with exact item costs
  const compileMeal = (
    id: string,
    name: MealPlan['name'],
    time: string,
    items: MealItemEntry[]
  ): MealPlan => {
    const refinedItems = items.map((item) => {
      const foodDef = availableFoods.find((f) => f.id === item.foodId);
      const unitCost = input.customPrices?.[item.foodId] ?? foodDef?.cost ?? item.cost;
      return {
        ...item,
        cost: Math.round(unitCost * item.quantity),
      };
    });

    const totalCalories = refinedItems.reduce((acc, i) => acc + i.calories, 0);
    const totalProtein = Number(refinedItems.reduce((acc, i) => acc + i.protein, 0).toFixed(1));
    const totalCarbs = refinedItems.reduce((acc, i) => acc + i.carbs, 0);
    const totalFat = refinedItems.reduce((acc, i) => acc + i.fat, 0);
    const totalFiber = Number(refinedItems.reduce((acc, i) => acc + (i.fiber || 0), 0).toFixed(1));
    const totalCost = refinedItems.reduce((acc, i) => acc + i.cost, 0);

    return {
      id,
      name,
      time,
      items: refinedItems,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalFiber,
      totalCost,
    };
  };

  let meals: MealPlan[] = [
    compileMeal('m1', 'Breakfast', '07:30', breakfastItems),
    compileMeal('m2', 'Mid-Morning Snack', '10:30', midMorningItems),
    compileMeal('m3', 'Lunch', '13:00', lunchItems),
    compileMeal('m4', 'Evening Snack', '17:30', eveningItems),
    compileMeal('m5', 'Dinner', '20:30', dinnerItems),
  ];

  // ==========================================
  // 2. STRICT BUDGET CONSTRAINT OPTIMIZATION
  // ==========================================
  const getPlannedTotal = (currentMeals: MealPlan[]) =>
    currentMeals.reduce((sum, m) => sum + m.totalCost, 0);

  let currentTotalCost = getPlannedTotal(meals);

  if (currentTotalCost > targetBudget) {
    // Optimization Pass 1: Cheaper alternative food swaps ONLY if the swap is in availableFoods
    meals = meals.map((meal) => {
      const updatedItems = meal.items.map((item) => {
        // Swap paneer for soya chunks if available
        if (item.foodId === 'paneer-1' && soya) {
          return toEntry(soya, 1);
        }
        // Swap chicken breast for chicken curry or eggs if available
        if (item.foodId === 'chicken-breast-1' && chicken) {
          return toEntry(chicken, 0.8);
        }
        // Swap almonds for peanuts if available
        if (item.foodId === 'almonds-raw-1' && peanuts) {
          return toEntry(peanuts, 1);
        }
        // Swap oats for poha if tight & not diabetic
        if (item.foodId === 'oats-1' && targetBudget <= 80 && poha && !hasDiabetes) {
          return toEntry(poha, 1);
        }
        return item;
      });

      return compileMeal(meal.id, meal.name, meal.time, updatedItems);
    });

    currentTotalCost = getPlannedTotal(meals);
  }

  // Optimization Pass 2: Gentle portion scaling if still over budget
  if (currentTotalCost > targetBudget) {
    const scaleFactor = Math.max(0.55, targetBudget / currentTotalCost);

    meals = meals.map((meal) => {
      const scaledItems = meal.items.map((item) => {
        const newQty = Math.max(0.5, Math.round(item.quantity * scaleFactor * 10) / 10);
        const foodDef = availableFoods.find((f) => f.id === item.foodId);
        if (!foodDef) return item;
        return toEntry(foodDef, newQty);
      });

      return compileMeal(meal.id, meal.name, meal.time, scaledItems);
    });

    currentTotalCost = getPlannedTotal(meals);
  }

  // Optimization Pass 3: Trim secondary items if tight budget still exceeded (keep >= 1 food per meal)
  if (currentTotalCost > targetBudget) {
    let safetyCounter = 0;
    while (currentTotalCost > targetBudget && safetyCounter < 20) {
      safetyCounter++;
      let trimmed = false;
      // Pick the meal with more than 1 item and remove its highest-cost item
      const candidateMeals = meals
        .filter((m) => m.items.length > 1)
        .sort((a, b) => b.totalCost - a.totalCost);

      if (candidateMeals.length === 0) break;

      const targetMealId = candidateMeals[0].id;
      meals = meals.map((meal) => {
        if (meal.id !== targetMealId || meal.items.length <= 1) return meal;
        let maxIdx = 0;
        for (let i = 1; i < meal.items.length; i++) {
          if (meal.items[i].cost > meal.items[maxIdx].cost) maxIdx = i;
        }
        const remaining = meal.items.filter((_, idx) => idx !== maxIdx);
        trimmed = true;
        return compileMeal(meal.id, meal.name, meal.time, remaining);
      });

      if (!trimmed) break;
      currentTotalCost = getPlannedTotal(meals);
    }
  }

  // Final exact cost reconciliation
  meals = meals.map((meal) => {
    const mealItemSum = meal.items.reduce((acc, i) => acc + i.cost, 0);
    return {
      ...meal,
      totalCost: mealItemSum,
    };
  });

  return meals;
}
