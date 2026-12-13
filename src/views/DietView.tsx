import React, { useState, useEffect } from 'react';
import {
  UtensilsCrossed,
  Sparkles,
  Wallet,
  AlertTriangle,
  ArrowRightLeft,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  DollarSign,
  Flame,
  Dumbbell,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Tag,
  Info,
  Clock,
  Check,
  User,
  Heart,
  Scale,
  Activity,
  Sliders,
  X,
  Moon,
  HelpCircle,
  ShieldAlert,
  HeartPulse,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { analyzeBudget, applyCheaperAlternative } from '../utils/budgetOptimizer';
import { INITIAL_FOOD_DATABASE, FoodItem } from '../data/foodDatabase';
import { MealPlan, MealItemEntry, UserProfile } from '../../server/db';
import { ASSETS } from '../assets/images';
import { EditBudgetModal } from '../components/EditBudgetModal';

export const DietView: React.FC = () => {
  const {
    user,
    updateProfile,
    updatePlan,
    regenerateAllPlans,
    setIsAnalyzeFoodModalOpen,
    currency,
    todayLog,
    setTodayWorkoutActivity,
    regenerateDietOnly,
    updateFoodPrice,
  } = useApp();

  const [isEditBudgetOpen, setIsEditBudgetOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);

  const profile = user?.profile;
  const meals = user?.plan?.meals || [];
  const dailyBudget = profile?.calculatedMetrics?.targetDailyBudget || profile?.budgetAmount || 150;

  const budgetAnalysis = analyzeBudget(meals, dailyBudget, user?.customPrices);

  // Workout Split reference from user plan
  const workoutSplit = user?.plan?.workoutSplit || [];
  const currentDayIndex = (new Date().getDay() + 6) % 7; // Monday = 0
  const scheduledTodayWorkout = workoutSplit[currentDayIndex];

  // Workout Activity Selection State: 4 exact options (+ legacy missed_workout fallback)
  const savedWorkoutStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' | undefined =
    todayLog.workoutStatus ??
    (todayLog.isWorkoutDay !== undefined
      ? todayLog.isWorkoutDay
        ? 'workout_day'
        : 'rest_day'
      : undefined);

  const isActivityAnswered = savedWorkoutStatus !== undefined;
  const [isChangingActivity, setIsChangingActivity] = useState<boolean>(false);

  const [selectedWorkoutStatus, setSelectedWorkoutStatus] = useState<
    'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout'
  >(
    savedWorkoutStatus ??
      (scheduledTodayWorkout && !scheduledTodayWorkout.isRestDay ? 'workout_day' : 'rest_day')
  );

  const [selectedWorkoutType, setSelectedWorkoutType] = useState<string>(
    todayLog.workoutType || scheduledTodayWorkout?.focus || 'Upper Body Strength'
  );
  const [selectedDuration, setSelectedDuration] = useState<number>(
    todayLog.workoutDuration || scheduledTodayWorkout?.estimatedTotalMinutes || profile?.workoutDurationMinutes || 45
  );

  // Confirmation modal when user has customized items and switches workout status
  const [confirmSwitchModal, setConfirmSwitchModal] = useState<{
    targetStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout';
    targetType: string;
    targetDuration: number;
  } | null>(null);

  // Modals for editing/adding items
  const [isAddFoodModalOpen, setIsAddFoodModalOpen] = useState(false);
  const [targetMealIdForAdd, setTargetMealIdForAdd] = useState<string>('m1');
  const [selectedFoodIdToAdd, setSelectedFoodIdToAdd] = useState<string>('oats-1');
  const [quantityToAdd, setQuantityToAdd] = useState<number>(1);
  const [foodSearchQuery, setFoodSearchQuery] = useState<string>('');
  const [foodCategoryFilter, setFoodCategoryFilter] = useState<string>('All');

  // Edit quantity modal
  const [editingItemInfo, setEditingItemInfo] = useState<{
    mealId: string;
    itemIndex: number;
    quantity: number;
  } | null>(null);

  // Edit custom unit price modal
  const [editingPriceFood, setEditingPriceFood] = useState<{
    foodId: string;
    name: string;
    currentPrice: number;
  } | null>(null);
  const [newPriceInput, setNewPriceInput] = useState<number>(0);

  // Profile quick editor form state
  const [profileForm, setProfileForm] = useState<{
    age: number;
    heightCm: number;
    weightKg: number;
    goal: 'maintain_weight' | 'lose_weight' | 'gain_weight' | 'improve_general_fitness';
    activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
    foodPreference: 'vegetarian' | 'non_vegetarian' | 'mixed' | 'eggetarian' | 'vegan';
    budgetAmount: number;
    allergies: string;
  }>({
    age: profile?.age || 25,
    heightCm: profile?.heightCm || 172,
    weightKg: profile?.weightKg || 68,
    goal: profile?.goal || 'improve_general_fitness',
    activityLevel: profile?.activityLevel || 'moderately_active',
    foodPreference: (profile?.foodPreference as any) || 'vegetarian',
    budgetAmount: profile?.budgetAmount || 150,
    allergies: (profile?.allergies || []).join(', '),
  });

  useEffect(() => {
    if (!profile) return;
    setProfileForm({
      age: profile.age || 25,
      heightCm: profile.heightCm || 172,
      weightKg: profile.weightKg || 68,
      goal: profile.goal || 'improve_general_fitness',
      activityLevel: profile.activityLevel || 'moderately_active',
      foodPreference: (profile.foodPreference as any) || 'vegetarian',
      budgetAmount: profile.budgetAmount || 150,
      allergies: (profile.allergies || []).join(', '),
    });
  }, [profile, isEditProfileModalOpen]);

  // Macro totals calculated directly from meal items
  const totalCalories = meals.reduce((sum, m) => sum + m.totalCalories, 0);
  const totalProtein = Number(meals.reduce((sum, m) => sum + m.totalProtein, 0).toFixed(1));
  const totalCarbs = meals.reduce((sum, m) => sum + m.totalCarbs, 0);
  const totalFat = meals.reduce((sum, m) => sum + m.totalFat, 0);
  const totalFiber = Number(
    meals
      .reduce(
        (sum, m) =>
          sum + (m.totalFiber ?? m.items.reduce((acc, i) => acc + (i.fiber ?? 2), 0)),
        0
      )
      .toFixed(1)
  );
  const totalPlannedCost = meals.reduce((sum, m) => sum + m.totalCost, 0);

  // Target metrics from profile calculation
  const targetCalories = profile?.calculatedMetrics?.targetCalories || 2000;
  const targetProtein = profile?.calculatedMetrics?.targetProteinGrams || 85;
  const targetCarbs = profile?.calculatedMetrics?.targetCarbsGrams || 230;
  const targetFat = profile?.calculatedMetrics?.targetFatGrams || 55;
  const targetFiber = 28;
  const isAdolescent = (profile?.age || 25) < 18;

  // Active workout status for display
  const activeWorkoutStatus =
    savedWorkoutStatus ??
    (scheduledTodayWorkout && !scheduledTodayWorkout.isRestDay ? 'workout_day' : 'rest_day');
  const currentWorkoutType = todayLog.workoutType || scheduledTodayWorkout?.focus || 'Scheduled Workout';
  const currentDuration = todayLog.workoutDuration || scheduledTodayWorkout?.estimatedTotalMinutes || 45;

  // Handle saving the user's workout activity answer
  const handleSaveWorkoutActivity = async (
    targetStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout',
    targetType: string,
    targetDuration: number
  ) => {
    if (user?.plan?.isCustomized) {
      setConfirmSwitchModal({
        targetStatus,
        targetType,
        targetDuration,
      });
      return;
    }

    await setTodayWorkoutActivity(targetStatus, targetType, targetDuration, true);
    setIsChangingActivity(false);
  };

  const handleConfirmSwitchWithChoice = async (shouldRegenerateMeals: boolean) => {
    if (!confirmSwitchModal) return;
    const { targetStatus, targetType, targetDuration } = confirmSwitchModal;

    if (shouldRegenerateMeals) {
      await setTodayWorkoutActivity(targetStatus, targetType, targetDuration, true);
    } else {
      await setTodayWorkoutActivity(targetStatus, targetType, targetDuration, false);
    }

    setConfirmSwitchModal(null);
    setIsChangingActivity(false);
  };

  const handleSaveProfileChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    const allergiesArray = profileForm.allergies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedProfile: UserProfile = {
      ...profile,
      age: Number(profileForm.age) || profile.age,
      heightCm: Number(profileForm.heightCm) || profile.heightCm,
      weightKg: Number(profileForm.weightKg) || profile.weightKg,
      goal: profileForm.goal,
      activityLevel: profileForm.activityLevel,
      foodPreference: profileForm.foodPreference as any,
      budgetAmount: Number(profileForm.budgetAmount) || profile.budgetAmount,
      allergies: allergiesArray,
    };

    await regenerateAllPlans(updatedProfile);
    setIsEditProfileModalOpen(false);
  };

  const handleApplyCheaperAlternative = async (
    mealId: string,
    originalFoodId: string,
    alternativeFoodId: string
  ) => {
    const updatedMeals = applyCheaperAlternative(
      meals,
      mealId,
      originalFoodId,
      alternativeFoodId,
      user?.customPrices
    );
    await updatePlan({ meals: updatedMeals });
  };

  const handleRemoveFood = async (mealId: string, itemIdx: number) => {
    const updatedMeals = meals.map((m) => {
      if (m.id !== mealId) return m;
      const items = m.items.filter((_, i) => i !== itemIdx);
      return {
        ...m,
        items,
        totalCalories: items.reduce((acc, i) => acc + i.calories, 0),
        totalProtein: Number(items.reduce((acc, i) => acc + i.protein, 0).toFixed(1)),
        totalCarbs: items.reduce((acc, i) => acc + i.carbs, 0),
        totalFat: items.reduce((acc, i) => acc + i.fat, 0),
        totalFiber: Number(items.reduce((acc, i) => acc + (i.fiber ?? 2), 0).toFixed(1)),
        totalCost: items.reduce((acc, i) => acc + i.cost, 0),
      };
    });
    await updatePlan({ meals: updatedMeals, isCustomized: true });
  };

  const handleSaveQuantityEdit = async () => {
    if (!editingItemInfo) return;
    const { mealId, itemIndex, quantity } = editingItemInfo;

    const updatedMeals = meals.map((m) => {
      if (m.id !== mealId) return m;
      const items = m.items.map((item, idx) => {
        if (idx !== itemIndex) return item;
        const foodDef = INITIAL_FOOD_DATABASE.find((f) => f.id === item.foodId);
        const safeQty = Math.max(0.25, item.quantity || 1);
        const unitCost = (user?.customPrices?.[item.foodId] ?? foodDef?.cost) || Math.round(item.cost / safeQty);
        const unitCal = foodDef ? foodDef.calories : item.calories / safeQty;
        const unitProt = foodDef ? foodDef.protein : item.protein / safeQty;
        const unitCarbs = foodDef ? foodDef.carbs : item.carbs / safeQty;
        const unitFat = foodDef ? foodDef.fat : item.fat / safeQty;
        const unitFiber = foodDef ? (foodDef.fiber ?? 2) : (item.fiber ?? 2) / safeQty;

        return {
          ...item,
          quantity,
          calories: Math.round(unitCal * quantity),
          protein: Number((unitProt * quantity).toFixed(1)),
          carbs: Math.round(unitCarbs * quantity),
          fat: Math.round(unitFat * quantity),
          fiber: Number((unitFiber * quantity).toFixed(1)),
          cost: Math.round(unitCost * quantity),
        };
      });

      return {
        ...m,
        items,
        totalCalories: items.reduce((acc, i) => acc + i.calories, 0),
        totalProtein: Number(items.reduce((acc, i) => acc + i.protein, 0).toFixed(1)),
        totalCarbs: items.reduce((acc, i) => acc + i.carbs, 0),
        totalFat: items.reduce((acc, i) => acc + i.fat, 0),
        totalFiber: Number(items.reduce((acc, i) => acc + (i.fiber ?? 2), 0).toFixed(1)),
        totalCost: items.reduce((acc, i) => acc + i.cost, 0),
      };
    });

    await updatePlan({ meals: updatedMeals, isCustomized: true });
    setEditingItemInfo(null);
  };

  const handleSaveCustomPrice = async () => {
    if (!editingPriceFood || newPriceInput <= 0) return;
    await updateFoodPrice(editingPriceFood.foodId, newPriceInput);
    setEditingPriceFood(null);
  };

  const handleAddFoodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const foodDef = INITIAL_FOOD_DATABASE.find((f) => f.id === selectedFoodIdToAdd);
    if (!foodDef) return;

    const unitCost = user?.customPrices?.[foodDef.id] ?? foodDef.cost;
    const newEntry: MealItemEntry = {
      foodId: foodDef.id,
      name: foodDef.name,
      servingSize: foodDef.servingSize,
      quantity: quantityToAdd,
      calories: Math.round(foodDef.calories * quantityToAdd),
      protein: Number((foodDef.protein * quantityToAdd).toFixed(1)),
      carbs: Math.round(foodDef.carbs * quantityToAdd),
      fat: Math.round(foodDef.fat * quantityToAdd),
      fiber: Number(((foodDef.fiber ?? 2.0) * quantityToAdd).toFixed(1)),
      cost: Math.round(unitCost * quantityToAdd),
      marketRatePerUnit: foodDef.marketRatePerUnit,
      referenceUnit: foodDef.referenceUnit,
      pricingSourceNote: foodDef.pricingSourceNote,
    };

    const updatedMeals = meals.map((m) => {
      if (m.id !== targetMealIdForAdd) return m;
      const items = [...m.items, newEntry];
      return {
        ...m,
        items,
        totalCalories: items.reduce((acc, i) => acc + i.calories, 0),
        totalProtein: Number(items.reduce((acc, i) => acc + i.protein, 0).toFixed(1)),
        totalCarbs: items.reduce((acc, i) => acc + i.carbs, 0),
        totalFat: items.reduce((acc, i) => acc + i.fat, 0),
        totalFiber: Number(items.reduce((acc, i) => acc + (i.fiber ?? 2), 0).toFixed(1)),
        totalCost: items.reduce((acc, i) => acc + i.cost, 0),
      };
    });

    await updatePlan({ meals: updatedMeals, isCustomized: true });
    setIsAddFoodModalOpen(false);
  };

  // Filtered list of foods for Add Food modal
  const filteredFoodsForAdd = INITIAL_FOOD_DATABASE.filter((f) => {
    if (foodCategoryFilter !== 'All' && f.category !== foodCategoryFilter) return false;
    // Strictly respect dietary preference restrictions
    if (profile?.foodPreference === 'vegan' && f.dietType !== 'vegan') {
      return false;
    }
    if (profile?.foodPreference === 'vegetarian' && f.dietType !== 'vegetarian' && f.dietType !== 'vegan') {
      return false;
    }
    if (profile?.foodPreference === 'eggetarian' && f.dietType === 'non_vegetarian') {
      return false;
    }
    if (foodSearchQuery.trim()) {
      const q = foodSearchQuery.toLowerCase();
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    }
    return true;
  });

  // Keep selectedFoodIdToAdd valid when category/search filters change
  useEffect(() => {
    if (filteredFoodsForAdd.length > 0 && !filteredFoodsForAdd.some((f) => f.id === selectedFoodIdToAdd)) {
      setSelectedFoodIdToAdd(filteredFoodsForAdd[0].id);
    }
  }, [filteredFoodsForAdd, selectedFoodIdToAdd]);

  const formatGoalLabel = (goalStr?: string) => {
    switch (goalStr) {
      case 'lose_weight':
        return 'Fat Loss & Lean Muscle';
      case 'gain_weight':
        return 'Muscle Hypertrophy & Bulk';
      case 'maintain_weight':
        return 'Weight Maintenance';
      case 'improve_general_fitness':
      default:
        return 'Stamina & General Fitness';
    }
  };

  const formatActivityLabel = (actStr?: string) => {
    switch (actStr) {
      case 'sedentary':
        return 'Sedentary (desk)';
      case 'lightly_active':
        return 'Lightly Active (1–3d)';
      case 'very_active':
        return 'Very Active (6–7d)';
      case 'moderately_active':
      default:
        return 'Moderately Active (3–5d)';
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Premium Showcase Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-zinc-900/90 via-[#0a1511] to-[#07100d] border border-white/10 shadow-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="absolute right-0 top-0 bottom-0 w-full md:w-2/5 opacity-25 md:opacity-45 pointer-events-none overflow-hidden">
          <img
            src={ASSETS.diet3D}
            alt="Personalized balanced nutrition plate"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a1511] via-[#0a1511]/85 to-transparent" />
        </div>

        <div className="relative z-10 space-y-2.5 max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 text-[11px] font-bold uppercase tracking-wider font-mono tabular-nums">
            {profile?.foodPreference ? profile.foodPreference.replace('_', ' ') : 'Vegetarian'} Plan · 5 Meals · Daily Target: {currency}{dailyBudget}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-manrope">
            Personalized Diet &amp; Nutrition Engine
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Every meal is calibrated for your protein target (<span className="text-white font-mono tabular-nums">{targetProtein}g</span>) and physical activity while keeping daily spending within <span className="text-white font-mono tabular-nums">{currency}{dailyBudget}</span>.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsAnalyzeFoodModalOpen(true)}
            className="flex items-center gap-2 px-5 py-3 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-xs rounded-2xl transition active:scale-95 font-manrope shadow-lg whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#07100d]" />
            <span>Scan Food AI</span>
          </button>
        </div>
      </div>

      {/* 1. COMPREHENSIVE PROFILE & MEASUREMENTS SUMMARY CARD */}
      <div className="bg-[#0a1511]/90 border border-white/10 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#a4ff78]/10 text-[#a4ff78] border border-[#a4ff78]/25 flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white font-manrope">
                  Your Body Measurements &amp; Planning Profile
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-white/5 text-zinc-400 border border-white/10 text-[10px] font-mono">
                  Saved Profile
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Scientific nutrition calculated using the Mifflin-St Jeor formula and sports nutrition guidelines.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setProfileForm({
                age: profile?.age || 25,
                heightCm: profile?.heightCm || 172,
                weightKg: profile?.weightKg || 68,
                goal: profile?.goal || 'improve_general_fitness',
                activityLevel: profile?.activityLevel || 'moderately_active',
                foodPreference: (profile?.foodPreference as any) || 'vegetarian',
                budgetAmount: profile?.budgetAmount || 150,
                allergies: (profile?.allergies || []).join(', '),
              });
              setIsEditProfileModalOpen(true);
            }}
            className="self-start sm:self-auto px-3.5 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 font-manrope whitespace-nowrap shrink-0"
          >
            <Sliders className="w-3.5 h-3.5 text-[#a4ff78]" />
            <span>Edit Details</span>
          </button>
        </div>

        {/* Measurements Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block">Height &amp; Weight</span>
            <span className="font-bold text-white font-mono tabular-nums">
              {profile?.heightCm || 172} cm · {profile?.weightKg || 68} kg
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block">Age &amp; BMI</span>
            <span className="font-bold text-[#a4ff78] font-mono tabular-nums">
              {profile?.age || 25} yrs · BMI {profile?.calculatedMetrics?.bmi || 23}
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block">Goal</span>
            <span className="font-bold text-white font-manrope">
              {formatGoalLabel(profile?.goal)}
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block">Daily Activity</span>
            <span className="font-bold text-zinc-200 font-manrope">
              {formatActivityLabel(profile?.activityLevel)}
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block">Food Preference</span>
            <span className="font-bold text-[#a4ff78] capitalize font-manrope">
              {profile?.foodPreference ? profile.foodPreference.replace('_', ' ') : 'Vegetarian'}
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block">Daily Budget</span>
            <span className="font-bold text-white font-mono tabular-nums">
              {currency}{dailyBudget} / day
            </span>
          </div>
        </div>

        {/* Why this plan suits the user explanation */}
        <div className="p-3.5 bg-[#a4ff78]/10 rounded-2xl border border-[#a4ff78]/20 flex items-start gap-2.5 text-xs text-zinc-200">
          <Info className="w-4 h-4 text-[#a4ff78] shrink-0 mt-0.5" />
          <div className="leading-snug">
            <strong className="text-white font-manrope">Why this plan suits you: </strong>
            Tailored for your <span className="font-mono tabular-nums">{profile?.weightKg || 68}kg</span> body weight, providing <span className="font-mono tabular-nums">{targetProtein}g</span> protein to match {formatGoalLabel(profile?.goal).toLowerCase()} demands within <span className="font-mono tabular-nums">{currency}{dailyBudget}/day</span>.
            {activeWorkoutStatus === 'workout_day'
              ? ' High-efficiency pre & post workout nutrients fuel physical output and glycogen recovery.'
              : activeWorkoutStatus === 'rest_day'
              ? ' Rest-day carbohydrate moderation aligns with lower physical expenditure while preserving tissue recovery protein.'
              : activeWorkoutStatus === 'light_activity'
              ? ' Balanced sustaining nutrition and hydration support gentle movement and joint mobility without surplus calories.'
              : activeWorkoutStatus === 'unsure'
              ? ' Flexible baseline energy maintains steady stamina whether you choose to exercise later or take it easy.'
              : ' Because a workout was missed today, energy intake was gently adjusted without drastic cuts, ensuring steady recovery.'}
            {profile?.healthInfo && (profile.healthInfo.allergyDetails || profile.healthInfo.doctorRestrictionsDetails || profile.healthInfo.personallyAvoidedFoods) && (
              <span className="text-[#a4ff78] font-medium block mt-1">
                Active dietary safeguards: Filtered out your declared allergens, doctor restrictions, and personal food exclusions.
              </span>
            )}
          </div>
        </div>

        {/* Medical Safety Notice Banner */}
        <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10 flex items-start gap-2.5 text-xs text-zinc-400">
          <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="leading-snug text-[11px]">
            <strong className="text-white font-manrope">Medical Safety Notice: </strong>
            FitBudget is a general fitness and nutrition planner, <em>not</em> a medical treatment system. It does not diagnose diseases, claim diets cure illness, or prescribe medical treatments. Never stop medication or contradict a doctor&apos;s prescribed diet. Always consult a qualified physician or registered dietitian for clinical dietary management.
          </div>
        </div>

        {/* Specific Condition Medical Advisory if present */}
        {profile?.calculatedMetrics?.medicalSafetyNotice && (
          <div className="p-3.5 bg-amber-500/10 rounded-2xl border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-snug text-[11px]">
              <strong className="text-amber-300 font-manrope">Clinical Safety Advisory: </strong>
              {profile.calculatedMetrics.medicalSafetyNotice}
            </div>
          </div>
        )}

        {/* Health Restrictions & Safeguards */}
        {profile?.healthInfo && (
          <div className="p-3.5 bg-black/50 rounded-2xl border border-[#a4ff78]/20 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#a4ff78]" />
              <span className="font-bold text-white text-[11px] uppercase tracking-wider font-manrope">
                Personalized Health Safeguards Active
              </span>
            </div>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {profile.healthInfo.medicalConditions?.filter(c => c !== 'none').map((cond, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-[10px] font-semibold font-manrope capitalize"
                >
                  {cond.replace(/_/g, ' ')}
                  {cond === 'other' && profile.healthInfo?.otherMedicalCondition && `: ${profile.healthInfo.otherMedicalCondition}`}
                </span>
              ))}
              {profile.healthInfo.foodRestrictions?.map((rest, idx) => (
                <span
                  key={`r-${idx}`}
                  className="px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/25 text-[10px] font-semibold font-manrope capitalize"
                >
                  {rest.replace(/_/g, ' ')}
                  {rest === 'other_restrictions' && profile.healthInfo?.otherFoodRestrictions && `: ${profile.healthInfo.otherFoodRestrictions}`}
                </span>
              ))}
              {(profile.healthInfo.foodsToAvoid || profile.healthInfo.allergyDetails || profile.healthInfo.personallyAvoidedFoods) && (
                <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/25 text-[10px] font-semibold font-manrope">
                  Foods Excluded: {profile.healthInfo.foodsToAvoid || profile.healthInfo.allergyDetails || profile.healthInfo.personallyAvoidedFoods}
                </span>
              )}
              {(profile.healthInfo.doctorInstructions || profile.healthInfo.doctorRestrictionsDetails) && (
                <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25 text-[10px] font-semibold font-manrope">
                  Doctor Instructions: {profile.healthInfo.doctorInstructions || profile.healthInfo.doctorRestrictionsDetails}
                </span>
              )}
              {profile.healthInfo.prescribedDietDetails?.trim() && !profile.healthInfo.doctorInstructions && (
                <span className="px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/25 text-[10px] font-semibold font-manrope">
                  Medically Prescribed: {profile.healthInfo.prescribedDietDetails}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Adolescent safety advisory if age < 18 */}
        {isAdolescent && (
          <div className="p-3.5 bg-amber-500/10 rounded-2xl border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span className="leading-snug text-[11px]">
              <strong>Adolescent Nutrition Advisory:</strong> Because you are under 18, nutrition targets prioritize healthy bone density, physical growth, and micronutrient sufficiency. Restrictive adult weight-loss cuts are not applied. Consult a healthcare provider for individualized pediatric guidance.
            </span>
          </div>
        )}
      </div>

      {/* 2. TODAY'S WORKOUT ACTIVITY & STATUS SELECTOR */}
      {(!isActivityAnswered || isChangingActivity) ? (
        <div className="bg-[#0a1511]/90 border border-[#a4ff78]/35 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#a4ff78]/10 text-[#a4ff78] border border-[#a4ff78]/25 flex items-center justify-center shrink-0">
                <Dumbbell className="w-5 h-5 text-[#a4ff78]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white font-manrope">
                  Are you planning to complete your workout today?
                </h2>
                <p className="text-xs text-zinc-400">
                  Please confirm your planned movement before generating today&apos;s diet plan. Your meal items, calorie targets, and protein timing are dynamically tailored to match today&apos;s activity.
                </p>
              </div>
            </div>

            {isChangingActivity && isActivityAnswered && (
              <button
                onClick={() => setIsChangingActivity(false)}
                className="text-xs text-zinc-400 hover:text-white underline self-start sm:self-auto font-mono whitespace-nowrap shrink-0"
              >
                Keep Current Selection
              </button>
            )}
          </div>

          {/* Connected Saved Workout Routine from Workout Section */}
          {scheduledTodayWorkout && (
            <div className="p-3.5 bg-black/50 rounded-2xl border border-[#a4ff78]/20 flex items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 text-[10px] font-mono font-bold uppercase tracking-wider">
                  {scheduledTodayWorkout.dayName}
                </span>
                <span className="text-zinc-300">
                  Saved Routine: <strong className="text-white">{scheduledTodayWorkout.focus}</strong>{' '}
                  <span className="text-zinc-400 font-mono tabular-nums">
                    ({scheduledTodayWorkout.estimatedTotalMinutes || 45} mins · {scheduledTodayWorkout.exercises?.length || 4} exercises)
                  </span>
                </span>
              </div>
              <span className="text-[11px] text-zinc-400 font-mono hidden sm:inline shrink-0">
                Synced with Workout Section
              </span>
            </div>
          )}

          {/* 4 Workout Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Option 1 */}
            <button
              type="button"
              onClick={() => setSelectedWorkoutStatus('workout_day')}
              className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                selectedWorkoutStatus === 'workout_day'
                  ? 'bg-[#a4ff78]/10 border-[#a4ff78]/60 text-white'
                  : 'bg-black/50 border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedWorkoutStatus === 'workout_day' ? 'border-[#a4ff78] bg-[#a4ff78]' : 'border-zinc-600'
                  }`}
                >
                  {selectedWorkoutStatus === 'workout_day' && <div className="w-1.5 h-1.5 rounded-full bg-[#07100d]" />}
                </div>
                <span className="font-bold text-sm text-white font-manrope">
                  1. Yes, I will complete my planned workout.
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Calibrated for training expenditure &amp; muscle recovery (<span className="font-mono tabular-nums">+180 kcal, 1.7g protein/kg</span>). Includes pre-workout energizers and post-workout protein.
              </p>
            </button>

            {/* Option 2 */}
            <button
              type="button"
              onClick={() => setSelectedWorkoutStatus('rest_day')}
              className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                selectedWorkoutStatus === 'rest_day'
                  ? 'bg-sky-500/10 border-sky-400/60 text-white'
                  : 'bg-black/50 border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedWorkoutStatus === 'rest_day' ? 'border-sky-400 bg-sky-400' : 'border-zinc-600'
                  }`}
                >
                  {selectedWorkoutStatus === 'rest_day' && <div className="w-1.5 h-1.5 rounded-full bg-[#07100d]" />}
                </div>
                <span className="font-bold text-sm text-white font-manrope">
                  2. No, today is a rest day.
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Restful recovery baseline (<span className="font-mono tabular-nums">-180 kcal, 1.5g protein/kg</span>). Moderates simple carbohydrates while preserving complete tissue repair protein.
              </p>
            </button>

            {/* Option 3 */}
            <button
              type="button"
              onClick={() => setSelectedWorkoutStatus('light_activity')}
              className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                selectedWorkoutStatus === 'light_activity'
                  ? 'bg-emerald-500/10 border-emerald-400/60 text-white'
                  : 'bg-black/50 border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedWorkoutStatus === 'light_activity' ? 'border-emerald-400 bg-emerald-400' : 'border-zinc-600'
                  }`}
                >
                  {selectedWorkoutStatus === 'light_activity' && <div className="w-1.5 h-1.5 rounded-full bg-[#07100d]" />}
                </div>
                <span className="font-bold text-sm text-white font-manrope">
                  3. I will do light activity only.
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Light movement, walking, or mobility (<span className="font-mono tabular-nums">-90 kcal, 1.6g protein/kg</span>). Steady hydration and balanced energy without excess surplus.
              </p>
            </button>

            {/* Option 4 */}
            <button
              type="button"
              onClick={() => setSelectedWorkoutStatus('unsure')}
              className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                selectedWorkoutStatus === 'unsure'
                  ? 'bg-violet-500/10 border-violet-400/60 text-white'
                  : 'bg-black/50 border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedWorkoutStatus === 'unsure' ? 'border-violet-400 bg-violet-400' : 'border-zinc-600'
                  }`}
                >
                  {selectedWorkoutStatus === 'unsure' && <div className="w-1.5 h-1.5 rounded-full bg-[#07100d]" />}
                </div>
                <span className="font-bold text-sm text-white font-manrope">
                  4. I am unsure.
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Flexible sustaining baseline (<span className="font-mono tabular-nums">-50 kcal, 1.6g protein/kg</span>). Steady stamina whether you decide to train later or take it easy.
              </p>
            </button>
          </div>

          {/* Workout Focus & Duration details (if workout_day) */}
          {selectedWorkoutStatus === 'workout_day' && (
            <div className="p-4 bg-black/50 rounded-2xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white font-manrope">
                  Saved Workout Settings
                </span>
                <span className="text-[11px] text-[#a4ff78] font-mono">
                  Using saved workout from Workout section
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5 font-manrope">
                    Workout Focus / Type (from Workout split)
                  </label>
                  <select
                    value={selectedWorkoutType}
                    onChange={(e) => setSelectedWorkoutType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    {scheduledTodayWorkout && (
                      <option value={scheduledTodayWorkout.focus} className="bg-zinc-950">
                        Today&apos;s Split: {scheduledTodayWorkout.focus} ({scheduledTodayWorkout.estimatedTotalMinutes}m)
                      </option>
                    )}
                    {workoutSplit
                      .filter((d) => d.focus !== scheduledTodayWorkout?.focus)
                      .map((d, idx) => (
                        <option key={idx} value={d.focus} className="bg-zinc-950">
                          {d.dayName}: {d.focus} ({d.estimatedTotalMinutes}m)
                        </option>
                      ))}
                    <option value="Upper Body Strength" className="bg-zinc-950">Upper Body Strength &amp; Hypertrophy</option>
                    <option value="Lower Body & Core" className="bg-zinc-950">Lower Body &amp; Core</option>
                    <option value="Full Body Conditioning" className="bg-zinc-950">Full Body Conditioning</option>
                    <option value="Cardio & HIIT" className="bg-zinc-950">Cardio / Running / HIIT</option>
                    <option value="Home Calisthenics" className="bg-zinc-950">Home Bodyweight Workout</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5 font-manrope">
                    Approximate Duration
                  </label>
                  <select
                    value={selectedDuration}
                    onChange={(e) => setSelectedDuration(parseInt(e.target.value, 10) || 45)}
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value={30} className="bg-zinc-950">30 minutes (Express session)</option>
                    <option value={45} className="bg-zinc-950">45 minutes (Standard session)</option>
                    <option value={60} className="bg-zinc-950">60 minutes (Intense session)</option>
                    <option value={75} className="bg-zinc-950">75 minutes (Comprehensive session)</option>
                  </select>
                </div>
              </div>
              <p className="text-[11px] text-zinc-400">
                You do not need to re-enter your exercises. All routine movements are linked directly from your Workout plan.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-zinc-400 font-mono">
              Saved for today · Editable anytime
            </span>
            <button
              onClick={() =>
                handleSaveWorkoutActivity(
                  selectedWorkoutStatus,
                  selectedWorkoutType,
                  selectedDuration
                )
              }
              className="px-6 py-2.5 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-xs rounded-xl transition font-manrope flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#07100d]" />
              <span>{isActivityAnswered ? "Update Today's Diet Plan" : "Generate Today's Diet Plan"}</span>
            </button>
          </div>
        </div>
      ) : (
        /* Compact Active Activity Bar */
        <div className="bg-[#0a1511]/90 border border-white/10 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-black ${
                activeWorkoutStatus === 'workout_day'
                  ? 'bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30'
                  : activeWorkoutStatus === 'rest_day'
                  ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                  : activeWorkoutStatus === 'light_activity'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : activeWorkoutStatus === 'unsure'
                  ? 'bg-violet-500/15 text-violet-400 border border-violet-500/30'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              {activeWorkoutStatus === 'workout_day' ? (
                <Dumbbell className="w-4 h-4" />
              ) : activeWorkoutStatus === 'rest_day' ? (
                <Moon className="w-4 h-4" />
              ) : activeWorkoutStatus === 'light_activity' ? (
                <Activity className="w-4 h-4" />
              ) : activeWorkoutStatus === 'unsure' ? (
                <HelpCircle className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-white font-manrope">
                  {activeWorkoutStatus === 'workout_day'
                    ? `1. Yes, completing planned workout — ${currentWorkoutType}`
                    : activeWorkoutStatus === 'rest_day'
                    ? '2. No, today is a rest day — Muscle Recovery & Tissue Repair'
                    : activeWorkoutStatus === 'light_activity'
                    ? '3. Doing light activity only — Gentle Mobility & Walks'
                    : activeWorkoutStatus === 'unsure'
                    ? '4. Unsure — Adaptable Energy Baseline'
                    : 'Missed Workout — Active Recovery Maintained'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/5 text-zinc-400 border border-white/10 text-[10px] font-mono tabular-nums">
                  {activeWorkoutStatus === 'workout_day' ? `${currentDuration}m` : '0m intense'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                {activeWorkoutStatus === 'workout_day'
                  ? 'Tuned for training output & post-workout muscle protein synthesis (+180 kcal, 1.7g protein/kg)'
                  : activeWorkoutStatus === 'rest_day'
                  ? 'Tuned for cellular tissue repair, sustained protein, and moderate carbs (-180 kcal, 1.5g protein/kg)'
                  : activeWorkoutStatus === 'light_activity'
                  ? 'Tuned for gentle mobility, walking, and steady hydration (-90 kcal, 1.6g protein/kg)'
                  : activeWorkoutStatus === 'unsure'
                  ? 'Tuned for steady flexible stamina, adaptable to whatever you decide later (-50 kcal, 1.6g protein/kg)'
                  : 'Session exercise calories gently removed, but recovery nutrition and protein remain steady'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsChangingActivity(true)}
            className="self-start sm:self-auto px-3.5 py-2 bg-white/5 hover:bg-white/10 text-zinc-200 hover:text-white rounded-xl text-xs font-semibold border border-white/10 transition font-manrope whitespace-nowrap shrink-0"
          >
            Change Workout Status
          </button>
        </div>
      )}

      {/* 3. BUDGET OPTIMIZATION BANNER & EXACT NUMBERS */}
      <div
        className={`p-5 rounded-3xl border shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${
          budgetAnalysis.isOverBudget
            ? 'bg-red-950/40 border-red-800 text-rose-200'
            : 'bg-[#0a1511]/90 border-white/10 text-zinc-200'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${
              budgetAnalysis.isOverBudget
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                : 'bg-[#a4ff78]/10 border-[#a4ff78]/25 text-[#a4ff78]'
            }`}
          >
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono uppercase tracking-[0.12em] text-zinc-400">
                Budget Status
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono font-bold text-[11px] tabular-nums border ${
                  budgetAnalysis.isOverBudget
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    : 'bg-[#a4ff78]/15 text-[#a4ff78] border-[#a4ff78]/30'
                }`}
              >
                {budgetAnalysis.isOverBudget
                  ? `Over Budget by ${currency}${budgetAnalysis.overBudgetAmount}`
                  : `Within Budget (${currency}${budgetAnalysis.remainingAmount} remaining)`}
              </span>
            </div>
            <p className="text-xs font-medium mt-1 text-zinc-300">
              Planned Daily Cost:{' '}
              <strong className="text-white font-mono tabular-nums">
                {currency}{budgetAnalysis.totalPlannedCost}
              </strong>{' '}
              / Target:{' '}
              <span className="font-mono tabular-nums">
                {currency}{dailyBudget}
              </span>{' '}
              per day.
              {budgetAnalysis.isOverBudget &&
                ' Tap any cheaper superfood swap below to stay within budget instantly.'}
            </p>
            {budgetAnalysis.isTightBudget && budgetAnalysis.tightBudgetAdvice && (
              <p className="text-[11px] text-amber-300/90 mt-1.5 flex items-center gap-1.5 font-medium">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>{budgetAnalysis.tightBudgetAdvice}</span>
              </p>
            )}
          </div>
        </div>

        {/* Quick Macro Breakdown Tiles with Estimated Progress */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold shrink-0 w-full lg:w-auto justify-between lg:justify-end">
          <div className="flex flex-wrap items-center gap-4 bg-black/50 px-4 py-2.5 rounded-2xl border border-white/10">
            <div>
              <span className="text-zinc-400 block text-[10px] font-mono uppercase">Calories*</span>
              <span className="font-bold text-white font-mono tabular-nums">
                {totalCalories} <span className="text-zinc-400 font-normal">/ {targetCalories}</span>
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block text-[10px] font-mono uppercase">Protein*</span>
              <span className="font-bold text-[#a4ff78] font-mono tabular-nums">
                {totalProtein}g <span className="text-zinc-400 font-normal">/ {targetProtein}g</span>
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block text-[10px] font-mono uppercase">Carbs*</span>
              <span className="font-bold text-zinc-200 font-mono tabular-nums">
                {totalCarbs}g <span className="text-zinc-400 font-normal">/ {targetCarbs}g</span>
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block text-[10px] font-mono uppercase">Fat*</span>
              <span className="font-bold text-zinc-200 font-mono tabular-nums">
                {totalFat}g <span className="text-zinc-400 font-normal">/ {targetFat}g</span>
              </span>
            </div>
            <div>
              <span className="text-zinc-400 block text-[10px] font-mono uppercase">Fibre*</span>
              <span className="font-bold text-emerald-400 font-mono tabular-nums">
                {totalFiber}g <span className="text-zinc-400 font-normal">/ {targetFiber}g</span>
              </span>
            </div>
            <div className="pl-2 border-l border-white/10">
              <span className="text-zinc-400 block text-[10px] font-mono uppercase">Daily Total</span>
              <span className="font-bold text-white font-mono tabular-nums">
                {currency}{budgetAnalysis.totalPlannedCost}
              </span>
            </div>
          </div>

          <button
            onClick={() => setIsEditBudgetOpen(true)}
            className="px-3.5 py-2.5 bg-white/5 hover:bg-white/10 text-white font-bold text-xs rounded-2xl border border-white/10 transition flex items-center gap-1.5 font-manrope whitespace-nowrap shrink-0"
            title="Adjust your food budget"
          >
            <Wallet className="w-3.5 h-3.5 text-[#a4ff78]" />
            <span>Edit Budget</span>
          </button>
        </div>
      </div>

      {/* Cheaper Alternatives Recommendations (Budget Optimizer) */}
      {budgetAnalysis.suggestions.length > 0 && (
        <div className="bg-[#0a1511]/90 border border-white/10 rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-zinc-200 font-bold text-xs font-manrope">
            <ArrowRightLeft className="w-4 h-4 text-[#a4ff78]" />
            <span>
              Budget Optimization Swaps (<span className="font-mono tabular-nums">{budgetAnalysis.suggestions.length}</span> recommended)
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Swap premium ingredients with budget-friendly superfoods providing equal or higher protein:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {budgetAnalysis.suggestions.map((sug, idx) => (
              <div
                key={idx}
                className="p-4 bg-black/50 rounded-2xl border border-white/10 flex flex-col justify-between text-xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-zinc-300">{sug.originalName}</span>
                    <span className="text-zinc-600 font-bold">→</span>
                    <span className="font-bold text-[#a4ff78]">{sug.alternativeName}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 font-bold text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0">
                    Save {currency}{sug.potentialSavings}
                  </span>
                </div>

                <p className="text-[11px] text-zinc-400 leading-snug">{sug.reason}</p>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-[11px] text-zinc-400 font-mono tabular-nums">
                    Protein: {sug.originalProtein}g → {sug.alternativeProtein}g
                  </span>
                  <button
                    onClick={() =>
                      handleApplyCheaperAlternative(
                        sug.mealId,
                        sug.originalFoodId,
                        sug.alternativeFoodId
                      )
                    }
                    className="px-3.5 py-1.5 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-[11px] rounded-xl transition active:scale-95 font-manrope whitespace-nowrap shrink-0"
                  >
                    Apply Swap
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Synchronized Daily Meal Price Breakdown Strip */}
      <div className="bg-[#0a1511]/90 border border-white/10 rounded-2xl px-5 py-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-zinc-400 font-semibold font-manrope">
          <ShieldCheck className="w-4 h-4 text-[#a4ff78] shrink-0" />
          <span>Synchronized Daily Meal Total:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono font-bold tabular-nums">
          {meals.map((m, idx) => (
            <span key={m.id} className="inline-flex items-center gap-1">
              <span className="px-2 py-0.5 rounded-full bg-black/50 border border-white/10 text-zinc-300">
                {m.name.split(' ')[0]}: <strong className="text-white">{currency}{m.totalCost}</strong>
              </span>
              {idx < meals.length - 1 && <span className="text-zinc-600">+</span>}
            </span>
          ))}
          <span className="text-zinc-500 font-bold">=</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#a4ff78]/15 border border-[#a4ff78]/30 text-[#a4ff78] font-bold">
            {currency}{totalPlannedCost} / day
          </span>
          <span className="text-zinc-400 font-sans font-medium text-[11px] ml-1 tabular-nums">
            (Daily Budget: {currency}{dailyBudget} · Remaining: {currency}{dailyBudget - totalPlannedCost})
          </span>
        </div>
      </div>

      {/* 4. THE 5 STRUCTURED MEAL CARDS */}
      <div className="space-y-4">
        {meals.map((meal) => (
          <div
            key={meal.id}
            className="bg-[#0a1511]/90 rounded-3xl border border-white/10 shadow-xl overflow-hidden"
          >
            {/* Meal Header */}
            <div className="px-6 py-4 bg-black/50 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 bg-white/5 text-[#a4ff78] font-bold text-xs rounded-full border border-white/10 font-mono tabular-nums">
                  {meal.time}
                </span>
                <div>
                  <h3 className="font-bold text-white text-base font-manrope">{meal.name}</h3>
                  <span className="text-[11px] text-zinc-400 font-mono tabular-nums">
                    {meal.items.length} items planned
                  </span>
                </div>
              </div>

              {/* Meal Total Macros & Add Button */}
              <div className="flex items-center gap-4 text-xs">
                {/* Mobile Meal Price Tag */}
                <span className="sm:hidden px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-white font-bold text-xs font-mono tabular-nums">
                  {currency}{meal.totalCost}
                </span>

                <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono tabular-nums text-zinc-400">
                  <span><strong className="text-white">{meal.totalCalories}</strong> kcal</span>
                  <span><strong className="text-[#a4ff78]">{meal.totalProtein}g</strong> protein</span>
                  <span><strong className="text-zinc-200">{meal.totalCarbs}g</strong> carbs</span>
                  <span><strong className="text-zinc-200">{meal.totalFat}g</strong> fat</span>
                  <span><strong className="text-emerald-400">{meal.totalFiber ?? 2}g</strong> fibre</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-white font-bold">{currency}{meal.totalCost}</span>
                </div>

                <button
                  onClick={() => {
                    setTargetMealIdForAdd(meal.id);
                    setIsAddFoodModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-200 hover:text-white border border-white/10 rounded-xl text-xs font-semibold transition font-manrope whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-[#a4ff78]" />
                  <span>Add Food</span>
                </button>
              </div>
            </div>

            {/* Meal Items List */}
            <div className="p-4 sm:p-6 divide-y divide-white/10">
              {meal.items.map((item, itemIdx) => {
                const foodDef = INITIAL_FOOD_DATABASE.find((f) => f.id === item.foodId);
                const rateText = item.marketRatePerUnit
                  ? `Rate: ${currency}${item.marketRatePerUnit}/${item.referenceUnit || 'unit'}`
                  : foodDef?.marketRatePerUnit
                  ? `Rate: ${currency}${foodDef.marketRatePerUnit}/${foodDef.referenceUnit || 'unit'}`
                  : null;

                return (
                  <div
                    key={`${item.foodId}-${itemIdx}`}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-sm font-manrope">{item.name}</span>
                        <span className="text-[11px] text-zinc-400">({item.servingSize})</span>
                        {rateText && (
                          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] text-zinc-400 font-mono tabular-nums">
                            {rateText}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 font-mono tabular-nums">
                        <span>Qty: <strong className="text-zinc-200">{item.quantity}x</strong></span>
                        <span className="text-zinc-600">·</span>
                        <span>{item.calories} kcal</span>
                        <span className="text-zinc-600">·</span>
                        <span className="text-[#a4ff78] font-bold">{item.protein}g Protein</span>
                        <span className="text-zinc-600">·</span>
                        <span>{item.carbs}g Carbs</span>
                        <span className="text-zinc-600">·</span>
                        <span>{item.fat}g Fat</span>
                        <span className="text-zinc-600">·</span>
                        <span className="text-emerald-400 font-medium">{item.fiber ?? 2}g Fibre</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 shrink-0">
                      <span className="font-bold text-white text-sm sm:text-right font-mono tabular-nums">
                        {currency}{item.cost}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            setEditingItemInfo({
                              mealId: meal.id,
                              itemIndex: itemIdx,
                              quantity: item.quantity,
                            })
                          }
                          className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition"
                          title="Edit quantity multiplier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => {
                            const unitCost = (user?.customPrices?.[item.foodId] ?? foodDef?.cost) || item.cost;
                            setEditingPriceFood({
                              foodId: item.foodId,
                              name: item.name,
                              currentPrice: unitCost,
                            });
                            setNewPriceInput(unitCost);
                          }}
                          className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition"
                          title="Edit local food price"
                        >
                          <Tag className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleRemoveFood(meal.id, itemIdx)}
                          className="p-1.5 text-zinc-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition"
                          title="Remove food"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Edit Quantity Modal */}
      {editingItemInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4">
            <h3 className="font-bold text-base text-white font-manrope">Edit Food Quantity</h3>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Serving Multiplier</label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                max="10"
                value={editingItemInfo.quantity}
                onChange={(e) =>
                  setEditingItemInfo({
                    ...editingItemInfo,
                    quantity: parseFloat(e.target.value) || 1,
                  })
                }
                className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl font-mono font-bold tabular-nums text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
              />
              <p className="text-[11px] text-zinc-400 mt-1.5">e.g. 1.5 = 1.5x of base serving portion</p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditingItemInfo(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuantityEdit}
                className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-xs rounded-xl transition font-manrope whitespace-nowrap shrink-0"
              >
                Update Quantity
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Custom Food Price Modal */}
      {editingPriceFood && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#a4ff78]" />
              <h3 className="font-bold text-base text-white font-manrope">Edit Local Food Price</h3>
            </div>
            <p className="text-xs text-zinc-400 leading-snug">
              Set the price per serving for <strong className="text-white">{editingPriceFood.name}</strong> according to your local grocery or mandi rate.
            </p>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Price per Standard Serving ({currency})
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="500"
                value={newPriceInput}
                onChange={(e) => setNewPriceInput(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl font-mono font-bold tabular-nums text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditingPriceFood(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCustomPrice}
                className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-xs rounded-xl transition font-manrope whitespace-nowrap shrink-0"
              >
                Save Custom Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Measurements & Profile Modal */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-[#a4ff78]" />
                <h3 className="font-bold text-base text-white font-manrope">Edit Measurements &amp; Diet Parameters</h3>
              </div>
              <button
                onClick={() => setIsEditProfileModalOpen(false)}
                aria-label="Close profile parameters modal"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfileChanges} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Age (years)</label>
                  <input
                    type="number"
                    min="12"
                    max="100"
                    value={profileForm.age}
                    onChange={(e) => setProfileForm({ ...profileForm, age: parseInt(e.target.value, 10) || 25 })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Height (cm)</label>
                  <input
                    type="number"
                    min="100"
                    max="230"
                    value={profileForm.heightCm}
                    onChange={(e) => setProfileForm({ ...profileForm, heightCm: parseInt(e.target.value, 10) || 170 })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="35"
                    max="200"
                    value={profileForm.weightKg}
                    onChange={(e) => setProfileForm({ ...profileForm, weightKg: parseFloat(e.target.value) || 65 })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Fitness Goal</label>
                  <select
                    value={profileForm.goal}
                    onChange={(e) => setProfileForm({ ...profileForm, goal: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value="lose_weight" className="bg-zinc-950">Fat Loss &amp; Caloric Deficit</option>
                    <option value="improve_general_fitness" className="bg-zinc-950">General Fitness &amp; Stamina</option>
                    <option value="gain_weight" className="bg-zinc-950">Muscle Hypertrophy &amp; Surplus</option>
                    <option value="maintain_weight" className="bg-zinc-950">Weight Maintenance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Daily Activity Level</label>
                  <select
                    value={profileForm.activityLevel}
                    onChange={(e) => setProfileForm({ ...profileForm, activityLevel: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value="sedentary" className="bg-zinc-950">Sedentary (Desk job, minimal movement)</option>
                    <option value="lightly_active" className="bg-zinc-950">Lightly Active (1–3 days/week)</option>
                    <option value="moderately_active" className="bg-zinc-950">Moderately Active (3–5 days/week)</option>
                    <option value="very_active" className="bg-zinc-950">Very Active (6–7 days/week hard exercise)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Food Preference</label>
                  <select
                    value={profileForm.foodPreference}
                    onChange={(e) => setProfileForm({ ...profileForm, foodPreference: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value="vegetarian" className="bg-zinc-950">Vegetarian (Strict: No meat, fish, or eggs)</option>
                    <option value="vegan" className="bg-zinc-950">Vegan (100% Plant-Based: No dairy, eggs, or meat)</option>
                    <option value="mixed" className="bg-zinc-950">Mixed / Flexitarian (Includes eggs &amp; balanced staples)</option>
                    <option value="non_vegetarian" className="bg-zinc-950">Non-Vegetarian (Poultry, fish, eggs, dairy, plants)</option>
                    <option value="eggetarian" className="bg-zinc-950">Eggetarian (Vegetarian + Eggs)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5 font-semibold">Daily Food Budget ({currency})</label>
                  <input
                    type="number"
                    step="5"
                    min="40"
                    max="1000"
                    value={profileForm.budgetAmount}
                    onChange={(e) => setProfileForm({ ...profileForm, budgetAmount: parseFloat(e.target.value) || 150 })}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1.5 font-semibold">Allergies / Dietary Restrictions</label>
                <input
                  type="text"
                  placeholder="e.g. peanuts, lactose, gluten (comma separated)"
                  value={profileForm.allergies}
                  onChange={(e) => setProfileForm({ ...profileForm, allergies: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-white font-medium placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditProfileModalOpen(false)}
                  className="px-4 py-2 text-zinc-400 hover:text-white whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold rounded-xl transition font-manrope whitespace-nowrap shrink-0"
                >
                  Save &amp; Recalculate Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal when switching Workout Status on customized plan */}
      {confirmSwitchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-base text-white font-manrope">Customized Diet Plan</h3>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              You have previously edited or added custom foods in your daily meal plan. Switching to{' '}
              <strong className="text-white capitalize">
                {confirmSwitchModal.targetStatus.replace('_', ' ')}
              </strong>{' '}
              can calibrate your diet.
            </p>
            <p className="text-xs text-zinc-400">
              Would you like to recalculate your meal items to match today&apos;s recovery needs, or keep your custom foods and only adjust target bars?
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleConfirmSwitchWithChoice(false)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs rounded-xl transition whitespace-nowrap shrink-0"
              >
                Keep My Custom Foods
              </button>
              <button
                type="button"
                onClick={() => handleConfirmSwitchWithChoice(true)}
                className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-bold text-xs rounded-xl transition font-manrope whitespace-nowrap shrink-0"
              >
                Recalculate Meal Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Food from Database Modal */}
      {isAddFoodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-bold text-base text-white font-manrope">Add Food to Meal</h3>
              <button
                onClick={() => setIsAddFoodModalOpen(false)}
                aria-label="Close add food modal"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddFoodSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Search Food</label>
                <input
                  type="text"
                  placeholder="Search oats, paneer, eggs, dal, rice..."
                  value={foodSearchQuery}
                  onChange={(e) => setFoodSearchQuery(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Category Filter</label>
                <select
                  value={foodCategoryFilter}
                  onChange={(e) => setFoodCategoryFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  <option value="All" className="bg-zinc-950">All Categories</option>
                  <option value="Grains & Cereals" className="bg-zinc-950">Grains &amp; Cereals</option>
                  <option value="Pulses & Legumes" className="bg-zinc-950">Pulses &amp; Legumes</option>
                  <option value="Dairy" className="bg-zinc-950">Dairy</option>
                  <option value="Plant Protein" className="bg-zinc-950">Plant Protein</option>
                  <option value="Eggs & Meat" className="bg-zinc-950">Eggs &amp; Poultry</option>
                  <option value="Vegetables" className="bg-zinc-950">Vegetables</option>
                  <option value="Fruits" className="bg-zinc-950">Fruits</option>
                  <option value="Nuts & Seeds" className="bg-zinc-950">Nuts &amp; Seeds</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Select Food Item</label>
                <select
                  value={selectedFoodIdToAdd}
                  onChange={(e) => setSelectedFoodIdToAdd(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  {filteredFoodsForAdd.length === 0 ? (
                    <option value="" className="bg-zinc-950 text-zinc-400">
                      No matching foods for current filter
                    </option>
                  ) : (
                    filteredFoodsForAdd.map((f) => {
                      const price = user?.customPrices?.[f.id] ?? f.cost;
                      return (
                        <option key={f.id} value={f.id} className="bg-zinc-950 text-white">
                          {f.name} ({f.servingSize}) — {f.protein}g Prot, {currency}{price}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Quantity / Servings</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="10"
                  value={quantityToAdd}
                  onChange={(e) => setQuantityToAdd(parseFloat(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl font-mono font-bold tabular-nums text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddFoodModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={filteredFoodsForAdd.length === 0}
                  className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] disabled:opacity-50 text-[#07100d] font-bold text-xs rounded-xl transition font-manrope whitespace-nowrap shrink-0"
                >
                  Add to Meal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Edit Budget Modal */}
      <EditBudgetModal isOpen={isEditBudgetOpen} onClose={() => setIsEditBudgetOpen(false)} />
    </div>
  );
};
