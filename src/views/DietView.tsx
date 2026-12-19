import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Wallet,
  AlertTriangle,
  ArrowRightLeft,
  Plus,
  Trash2,
  Edit2,
  Dumbbell,
  ShieldCheck,
  Tag,
  Info,
  Sliders,
  X,
  Moon,
  HelpCircle,
  ShieldAlert,
  HeartPulse,
  Activity,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { analyzeBudget, applyCheaperAlternative } from '../utils/budgetOptimizer';
import { INITIAL_FOOD_DATABASE } from '../data/foodDatabase';
import { MealItemEntry, UserProfile } from '../../server/db';
import { ASSETS } from '../assets/images';
import { EditBudgetModal } from '../components/EditBudgetModal';

export const DietView: React.FC = () => {
  const {
    user,
    updatePlan,
    regenerateAllPlans,
    setIsAnalyzeFoodModalOpen,
    currency,
    todayLog,
    setTodayWorkoutActivity,
    updateFoodPrice,
  } = useApp();

  const [isEditBudgetOpen, setIsEditBudgetOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);

  const profile = user?.profile;
  const meals = user?.plan?.meals || [];
  const dailyBudget =
    profile?.calculatedMetrics?.targetDailyBudget || profile?.budgetAmount || 150;

  const budgetAnalysis = analyzeBudget(meals, dailyBudget, user?.customPrices);

  const workoutSplit = user?.plan?.workoutSplit || [];
  const currentDayIndex = (new Date().getDay() + 6) % 7;
  const scheduledTodayWorkout = workoutSplit[currentDayIndex];

  const savedWorkoutStatus:
    | 'workout_day'
    | 'rest_day'
    | 'light_activity'
    | 'unsure'
    | 'missed_workout'
    | undefined =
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
    todayLog.workoutDuration ||
      scheduledTodayWorkout?.estimatedTotalMinutes ||
      profile?.workoutDurationMinutes ||
      45
  );

  const [confirmSwitchModal, setConfirmSwitchModal] = useState<{
    targetStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout';
    targetType: string;
    targetDuration: number;
  } | null>(null);

  const [isAddFoodModalOpen, setIsAddFoodModalOpen] = useState(false);
  const [targetMealIdForAdd, setTargetMealIdForAdd] = useState<string>('m1');
  const [selectedFoodIdToAdd, setSelectedFoodIdToAdd] = useState<string>('oats-1');
  const [quantityToAdd, setQuantityToAdd] = useState<number>(1);
  const [foodSearchQuery, setFoodSearchQuery] = useState<string>('');
  const [foodCategoryFilter, setFoodCategoryFilter] = useState<string>('All');

  const [editingItemInfo, setEditingItemInfo] = useState<{
    mealId: string;
    itemIndex: number;
    quantity: number;
  } | null>(null);

  const [editingPriceFood, setEditingPriceFood] = useState<{
    foodId: string;
    name: string;
    currentPrice: number;
  } | null>(null);
  const [newPriceInput, setNewPriceInput] = useState<number>(0);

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

  const targetCalories = profile?.calculatedMetrics?.targetCalories || 2000;
  const targetProtein = profile?.calculatedMetrics?.targetProteinGrams || 85;
  const targetCarbs = profile?.calculatedMetrics?.targetCarbsGrams || 230;
  const targetFat = profile?.calculatedMetrics?.targetFatGrams || 55;
  const targetFiber = 28;
  const isAdolescent = (profile?.age || 25) < 18;

  const activeWorkoutStatus =
    savedWorkoutStatus ??
    (scheduledTodayWorkout && !scheduledTodayWorkout.isRestDay ? 'workout_day' : 'rest_day');
  const currentWorkoutType =
    todayLog.workoutType || scheduledTodayWorkout?.focus || 'Scheduled Workout';
  const currentDuration =
    todayLog.workoutDuration || scheduledTodayWorkout?.estimatedTotalMinutes || 45;

  const handleSaveWorkoutActivity = async (
    targetStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout',
    targetType: string,
    targetDuration: number
  ) => {
    if (user?.plan?.isCustomized) {
      setConfirmSwitchModal({ targetStatus, targetType, targetDuration });
      return;
    }
    await setTodayWorkoutActivity(targetStatus, targetType, targetDuration, true);
    setIsChangingActivity(false);
  };

  const handleConfirmSwitchWithChoice = async (shouldRegenerateMeals: boolean) => {
    if (!confirmSwitchModal) return;
    const { targetStatus, targetType, targetDuration } = confirmSwitchModal;
    await setTodayWorkoutActivity(targetStatus, targetType, targetDuration, shouldRegenerateMeals);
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
        const unitCost =
          (user?.customPrices?.[item.foodId] ?? foodDef?.cost) || Math.round(item.cost / safeQty);
        const unitCal = foodDef ? foodDef.calories : item.calories / safeQty;
        const unitProt = foodDef ? foodDef.protein : item.protein / safeQty;
        const unitCarbs = foodDef ? foodDef.carbs : item.carbs / safeQty;
        const unitFat = foodDef ? foodDef.fat : item.fat / safeQty;
        const unitFiber = foodDef ? foodDef.fiber ?? 2 : (item.fiber ?? 2) / safeQty;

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

  const filteredFoodsForAdd = INITIAL_FOOD_DATABASE.filter((f) => {
    if (foodCategoryFilter !== 'All' && f.category !== foodCategoryFilter) return false;
    if (profile?.foodPreference === 'vegan' && f.dietType !== 'vegan') return false;
    if (
      profile?.foodPreference === 'vegetarian' &&
      f.dietType !== 'vegetarian' &&
      f.dietType !== 'vegan'
    ) {
      return false;
    }
    if (profile?.foodPreference === 'eggetarian' && f.dietType === 'non_vegetarian') return false;
    if (foodSearchQuery.trim()) {
      const q = foodSearchQuery.toLowerCase();
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    }
    return true;
  });

  useEffect(() => {
    if (
      filteredFoodsForAdd.length > 0 &&
      !filteredFoodsForAdd.some((f) => f.id === selectedFoodIdToAdd)
    ) {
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
      default:
        return 'Moderately Active (3–5d)';
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in text-[#E8F5EE]">
      {/* Editorial Asymmetric Header Banner */}
      <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-2.5">
            <p className="kicker-label text-[#67E8F9] tabular-nums">
              {profile?.foodPreference ? profile.foodPreference.replace('_', ' ') : 'Vegetarian'} Plan · 5 Meals · Daily Target{' '}
              <span className="text-[#BEF264]">{currency}{dailyBudget}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.08]">
              <span className="font-normal text-[#A7F3D0]">Precision </span>
              <span className="font-bold text-gradient-mint">Diet &amp; Nutrition</span>
              <span className="font-bold text-white"> Plan</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#E8F5EE] leading-relaxed max-w-xl">
              Calibrated for your <strong className="stat-value text-[#34D399] font-extrabold">{targetProtein}g</strong> protein goal and daily activity while keeping grocery spend within{' '}
              <strong className="stat-value text-[#BEF264] font-extrabold">{currency}{dailyBudget}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsAnalyzeFoodModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Scan Food with AI</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditBudgetOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] border border-[#6EE7B7]/28 font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wallet className="w-4 h-4 text-[#34D399]" />
              <span>Edit Daily Budget</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditProfileModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] border border-[#6EE7B7]/28 font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sliders className="w-4 h-4 text-[#5EEAD4]" />
              <span>Edit Parameters</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 min-h-[200px] bg-[#041D15]/65 border-t lg:border-t-0 lg:border-l border-[#6EE7B7]/20">
          <img
            src={ASSETS.diet3D}
            alt="Personalized balanced nutrition bowl"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Body Measurements & Planning Profile Strip */}
      <section className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18 text-xs">
          <div className="p-4 space-y-1">
            <span className="text-[11px] text-[#C7E8D5] block">Height &amp; Weight</span>
            <span className="stat-value font-bold text-white">
              {profile?.heightCm || 172} cm · {profile?.weightKg || 68} kg
            </span>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] text-[#C7E8D5] block">Age &amp; BMI</span>
            <span className="stat-value font-bold text-[#34D399]">
              {profile?.age || 25} yrs · BMI {profile?.calculatedMetrics?.bmi || 23}
            </span>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] text-[#C7E8D5] block">Goal</span>
            <span className="font-display font-bold text-[#A7F3D0]">{formatGoalLabel(profile?.goal)}</span>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] text-[#C7E8D5] block">Activity Level</span>
            <span className="font-display font-bold text-white">
              {formatActivityLabel(profile?.activityLevel)}
            </span>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] text-[#C7E8D5] block">Food Preference</span>
            <span className="font-display font-bold text-[#5EEAD4] capitalize">
              {profile?.foodPreference ? profile.foodPreference.replace('_', ' ') : 'Vegetarian'}
            </span>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] text-[#C7E8D5] block">Daily Budget</span>
            <span className="stat-value font-bold text-[#34D399]">
              {currency}{dailyBudget} / day
            </span>
          </div>
        </div>

        {/* Clinical & Personal Explanations (Clean Hairline Sections) */}
        <div className="border-t border-[#6EE7B7]/18 px-5 py-4 bg-[#083022]/52 flex items-start gap-3 text-xs text-[#E8F5EE]">
          <Info className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-display text-[#A7F3D0]">Why this plan suits you: </strong>
            Tailored for your <span className="stat-value font-semibold text-white">{profile?.weightKg || 68}kg</span> bodyweight, providing{' '}
            <span className="stat-value font-semibold text-[#34D399]">{targetProtein}g</span> protein to match{' '}
            {formatGoalLabel(profile?.goal).toLowerCase()} demands within{' '}
            <span className="stat-value font-semibold text-[#A7F3D0]">{currency}{dailyBudget}/day</span>.{' '}
            {activeWorkoutStatus === 'workout_day'
              ? 'Includes pre- and post-workout carbohydrates and recovery protein.'
              : activeWorkoutStatus === 'rest_day'
              ? 'Rest-day carbohydrate moderation preserves recovery protein without surplus energy.'
              : activeWorkoutStatus === 'light_activity'
              ? 'Balanced sustaining nutrition and hydration support gentle movement.'
              : activeWorkoutStatus === 'unsure'
              ? 'Flexible baseline energy supports steady stamina throughout the day.'
              : 'Gentle recovery adjustment applied without restrictive cuts.'}
          </div>
        </div>

        <div className="border-t border-[#6EE7B7]/18 px-5 py-3.5 flex items-start gap-3 text-xs text-[#C7E8D5]">
          <ShieldAlert className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" />
          <div className="leading-relaxed text-[11px]">
            <strong className="text-white font-semibold">Medical Safety Notice: </strong>
            FitBudget is a general fitness and nutrition planner, not a medical treatment system. Always consult a qualified physician or registered dietitian for clinical dietary management.
          </div>
        </div>

        {profile?.calculatedMetrics?.medicalSafetyNotice && (
          <div className="border-t border-amber-400/35 bg-amber-950/60 px-5 py-3.5 flex items-start gap-3 text-xs text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="leading-relaxed text-[11px]">
              <strong>Clinical Safety Advisory: </strong>
              {profile.calculatedMetrics.medicalSafetyNotice}
            </div>
          </div>
        )}

        {profile?.healthInfo &&
          ((profile.healthInfo.medicalConditions?.filter((c) => c !== 'none').length ?? 0) > 0 ||
            (profile.healthInfo.foodRestrictions?.length ?? 0) > 0 ||
            profile.healthInfo.foodsToAvoid ||
            profile.healthInfo.allergyDetails ||
            profile.healthInfo.doctorInstructions ||
            profile.healthInfo.prescribedDietDetails) && (
            <div className="border-t border-[#6EE7B7]/18 px-5 py-3.5 flex flex-wrap items-center gap-2 text-xs text-[#DCF2E7]">
              <HeartPulse className="w-4 h-4 text-[#6EE7B7] shrink-0" />
              <span className="font-semibold text-[#F2FBF6]">Active Health Safeguards:</span>
              <span className="text-[#A7D7BE]">
                {[
                  ...(profile.healthInfo.medicalConditions || [])
                    .filter((c) => c !== 'none')
                    .map((c) =>
                      c === 'other' && profile.healthInfo?.otherMedicalCondition
                        ? profile.healthInfo.otherMedicalCondition
                        : c.replace(/_/g, ' ')
                    ),
                  ...(profile.healthInfo.foodRestrictions || []).map((r) =>
                    r === 'other_restrictions' && profile.healthInfo?.otherFoodRestrictions
                      ? profile.healthInfo.otherFoodRestrictions
                      : r.replace(/_/g, ' ')
                  ),
                  profile.healthInfo.foodsToAvoid ||
                  profile.healthInfo.allergyDetails ||
                  profile.healthInfo.personallyAvoidedFoods
                    ? `Excluded: ${
                        profile.healthInfo.foodsToAvoid ||
                        profile.healthInfo.allergyDetails ||
                        profile.healthInfo.personallyAvoidedFoods
                      }`
                    : '',
                  profile.healthInfo.doctorInstructions ||
                  profile.healthInfo.doctorRestrictionsDetails
                    ? `Doctor notes: ${
                        profile.healthInfo.doctorInstructions ||
                        profile.healthInfo.doctorRestrictionsDetails
                      }`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          )}

        {isAdolescent && (
          <div className="border-t border-amber-400/35 bg-amber-950/60 px-5 py-3.5 flex items-start gap-3 text-xs text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span className="text-[11px] leading-relaxed">
              <strong>Adolescent Nutrition Advisory:</strong> Nutrition targets prioritize healthy growth and micronutrient sufficiency without restrictive adult calorie cuts.
            </span>
          </div>
        )}
      </section>

      {/* Workout Activity & Status Calibration */}
      {!isActivityAnswered || isChangingActivity ? (
        <section className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/28 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#6EE7B7]/18">
            <div className="flex items-start gap-3">
              <Dumbbell className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Are you planning to complete your <span className="text-[#A7F3D0]">workout today?</span>
                </h2>
                <p className="text-xs text-[#C7E8D5]">
                  Calibrates calorie targets and pre/post-workout food selections for today.
                </p>
              </div>
            </div>

            {isChangingActivity && isActivityAnswered && (
              <button
                type="button"
                onClick={() => setIsChangingActivity(false)}
                className="text-xs font-semibold text-[#C7E8D5] hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Keep Current Selection
              </button>
            )}
          </div>

          {scheduledTodayWorkout && (
            <div className="px-4 py-3 bg-[#083022]/55 rounded-lg border border-[#6EE7B7]/22 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                <strong className="font-display text-[#34D399]">{scheduledTodayWorkout.dayName}:</strong>{' '}
                <span className="font-semibold text-white">{scheduledTodayWorkout.focus}</span>{' '}
                <span className="text-[#C7E8D5] tabular-nums">
                  ({scheduledTodayWorkout.estimatedTotalMinutes || 45} mins ·{' '}
                  {scheduledTodayWorkout.exercises?.length || 4} exercises)
                </span>
              </span>
              <span className="text-[11px] font-semibold text-[#5EEAD4]">Synced with Workout Plan</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                id: 'workout_day' as const,
                title: '1. Yes, I will complete my planned workout.',
                desc: 'Calibrated for training expenditure & muscle recovery (+180 kcal, 1.7g protein/kg).',
              },
              {
                id: 'rest_day' as const,
                title: '2. No, today is a rest day.',
                desc: 'Recovery baseline (-180 kcal, 1.5g protein/kg) moderating simple carbs.',
              },
              {
                id: 'light_activity' as const,
                title: '3. I will do light activity only.',
                desc: 'Walking or mobility support (-90 kcal, 1.6g protein/kg).',
              },
              {
                id: 'unsure' as const,
                title: '4. I am unsure.',
                desc: 'Flexible sustaining baseline (-50 kcal, 1.6g protein/kg).',
              },
            ].map((opt) => {
              const selected = selectedWorkoutStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedWorkoutStatus(opt.id)}
                  className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                    selected
                      ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 text-[#F2FBF6]'
                      : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:text-[#F2FBF6]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? 'border-[#4ADE80] bg-[#15803D]' : 'border-[#6EE7B7]/45'
                      }`}
                    >
                      {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="font-semibold text-sm text-[#F2FBF6]">
                      {opt.title}
                    </span>
                  </div>
                  <p className="text-xs text-[#A7D7BE] pl-6 leading-snug">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          {selectedWorkoutStatus === 'workout_day' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#6EE7B7]/18">
              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Workout Focus / Type
                </label>
                <select
                  value={selectedWorkoutType}
                  onChange={(e) => setSelectedWorkoutType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {scheduledTodayWorkout && (
                    <option value={scheduledTodayWorkout.focus}>
                      Today&apos;s Split: {scheduledTodayWorkout.focus} (
                      {scheduledTodayWorkout.estimatedTotalMinutes}m)
                    </option>
                  )}
                  {workoutSplit
                    .filter((d) => d.focus !== scheduledTodayWorkout?.focus)
                    .map((d, idx) => (
                      <option key={idx} value={d.focus}>
                        {d.dayName}: {d.focus} ({d.estimatedTotalMinutes}m)
                      </option>
                    ))}
                  <option value="Upper Body Strength">Upper Body Strength &amp; Hypertrophy</option>
                  <option value="Lower Body & Core">Lower Body &amp; Core</option>
                  <option value="Full Body Conditioning">Full Body Conditioning</option>
                  <option value="Cardio & HIIT">Cardio / Running / HIIT</option>
                  <option value="Home Calisthenics">Home Bodyweight Workout</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Approximate Duration
                </label>
                <select
                  value={selectedDuration}
                  onChange={(e) => setSelectedDuration(parseInt(e.target.value, 10) || 45)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  <option value={30}>30 minutes (Express session)</option>
                  <option value={45}>45 minutes (Standard session)</option>
                  <option value={60}>60 minutes (Intense session)</option>
                  <option value={75}>75 minutes (Comprehensive session)</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#6EE7B7]/18">
            <span className="text-xs text-[#A7D7BE]">Saved for today · Editable anytime</span>
            <button
              type="button"
              onClick={() =>
                handleSaveWorkoutActivity(selectedWorkoutStatus, selectedWorkoutType, selectedDuration)
              }
              className="px-5 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {isActivityAnswered ? "Update Today's Diet Plan" : "Generate Today's Diet Plan"}
            </button>
          </div>
        </section>
      ) : (
        <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#083022]/70 border border-[#6EE7B7]/20 text-[#6EE7B7] flex items-center justify-center shrink-0">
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
              <p className="text-xs font-bold text-[#F2FBF6]">
                {activeWorkoutStatus === 'workout_day'
                  ? `Planned Workout: ${currentWorkoutType} · ${currentDuration}m`
                  : activeWorkoutStatus === 'rest_day'
                  ? 'Rest Day · Muscle Recovery & Tissue Repair'
                  : activeWorkoutStatus === 'light_activity'
                  ? 'Light Activity · Mobility & Walks'
                  : activeWorkoutStatus === 'unsure'
                  ? 'Flexible Baseline'
                  : 'Recovery Mode'}
              </p>
              <p className="text-[11px] text-[#A7D7BE]">
                {activeWorkoutStatus === 'workout_day'
                  ? 'Tuned for training output & post-workout protein synthesis (+180 kcal, 1.7g/kg)'
                  : activeWorkoutStatus === 'rest_day'
                  ? 'Tuned for tissue repair with moderate carbs (-180 kcal, 1.5g/kg)'
                  : 'Balanced hydration and protein retention applied to meal portions'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsChangingActivity(true)}
            className="self-start sm:self-auto px-3.5 py-1.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#ECFAF2] rounded-lg text-xs font-semibold border border-[#6EE7B7]/28 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Change Status
          </button>
        </div>
      )}

      {/* Daily Macro Totals & Budget Overview (Clean Unboxed Metrics Grid) */}
      <section
        className={`bg-[#052419]/58 backdrop-blur-md border shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden ${
          budgetAnalysis.isOverBudget ? 'border-rose-400/40' : 'border-[#6EE7B7]/22'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            budgetAnalysis.isOverBudget
              ? 'bg-rose-950/60 border-rose-400/35'
              : 'bg-[#083022]/55 border-[#6EE7B7]/20'
          }`}
        >
            <div className="flex items-center gap-2.5 text-xs">
            <Wallet
              className={`w-4 h-4 ${
                budgetAnalysis.isOverBudget ? 'text-rose-300' : 'text-[#34D399]'
              }`}
            />
            <span className="font-display font-bold text-white">
              {budgetAnalysis.isOverBudget
                ? `Over Daily Budget by ${currency}${budgetAnalysis.overBudgetAmount}`
                : `Within Daily Budget · ${currency}${budgetAnalysis.remainingAmount} remaining`}
            </span>
            <span className="stat-value text-[#A7F3D0]">
              ({currency}{budgetAnalysis.totalPlannedCost} / {currency}{dailyBudget})
            </span>
          </div>

          {budgetAnalysis.isTightBudget && budgetAnalysis.tightBudgetAdvice && (
            <span className="text-[11px] text-amber-300">{budgetAnalysis.tightBudgetAdvice}</span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18 text-xs">
          <div className="p-4 space-y-0.5">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Calories</span>
            <strong className="stat-value text-xl sm:text-2xl font-extrabold text-white">{totalCalories}</strong>{' '}
            <span className="text-[#C7E8D5] tabular-nums">/ {targetCalories}</span>
          </div>
          <div className="p-4 space-y-0.5">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Protein</span>
            <strong className="stat-value text-xl sm:text-2xl font-extrabold text-[#34D399]">{totalProtein}g</strong>{' '}
            <span className="text-[#C7E8D5] tabular-nums">/ {targetProtein}g</span>
          </div>
          <div className="p-4 space-y-0.5">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Carbs</span>
            <strong className="stat-value text-xl sm:text-2xl font-extrabold text-[#FDE68A]">{totalCarbs}g</strong>{' '}
            <span className="text-[#C7E8D5] tabular-nums">/ {targetCarbs}g</span>
          </div>
          <div className="p-4 space-y-0.5">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Fat</span>
            <strong className="stat-value text-xl sm:text-2xl font-extrabold text-[#A7F3D0]">{totalFat}g</strong>{' '}
            <span className="text-[#C7E8D5] tabular-nums">/ {targetFat}g</span>
          </div>
          <div className="p-4 space-y-0.5">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Fibre</span>
            <strong className="stat-value text-xl sm:text-2xl font-extrabold text-[#67E8F9]">{totalFiber}g</strong>{' '}
            <span className="text-[#C7E8D5] tabular-nums">/ {targetFiber}g</span>
          </div>
          <div className="p-4 space-y-0.5">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Planned Cost</span>
            <strong className="stat-value text-xl sm:text-2xl font-extrabold text-[#BEF264]">
              {currency}{totalPlannedCost}
            </strong>{' '}
            <span className="text-[#C7E8D5] tabular-nums">/ {currency}{dailyBudget}</span>
          </div>
        </div>
      </section>

      {/* Budget Optimization Swaps */}
      {budgetAnalysis.suggestions.length > 0 && (
        <section className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#6EE7B7]/20 bg-[#083022]/55 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display text-xs font-bold text-white">
              <ArrowRightLeft className="w-4 h-4 text-[#34D399]" />
              <span>
                Recommended Budget Swaps <span className="text-[#A7F3D0]">({budgetAnalysis.suggestions.length})</span>
              </span>
            </div>
            <span className="text-xs text-[#C7E8D5]">
              Lower grocery spend while matching protein
            </span>
          </div>

          <div className="divide-y divide-[#6EE7B7]/16">
            {budgetAnalysis.suggestions.map((sug, idx) => (
              <div
                key={idx}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#C7E8D5]">{sug.originalName}</span>
                    <span className="text-[#C7E8D5]">→</span>
                    <span className="font-display font-bold text-[#34D399]">{sug.alternativeName}</span>
                    <span className="stat-value font-bold text-[#5EEAD4]">
                      · Save {currency}{sug.potentialSavings}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#C7E8D5]">
                    {sug.reason} · Protein: {sug.originalProtein}g → {sug.alternativeProtein}g
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleApplyCheaperAlternative(
                      sug.mealId,
                      sug.originalFoodId,
                      sug.alternativeFoodId
                    )
                  }
                  className="self-start sm:self-auto px-3.5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Apply Swap
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Synchronized Daily Meal Cost Breakdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 rounded-xl text-xs">
        <div className="flex items-center gap-2 font-display font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-[#34D399] shrink-0" />
          <span>Meal Cost Breakdown:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums text-[#C7E8D5]">
          {meals.map((m, idx) => (
            <span key={m.id}>
              {m.name.split(' ')[0]} <strong className="stat-value text-[#A7F3D0]">{currency}{m.totalCost}</strong>
              {idx < meals.length - 1 ? ' + ' : ''}
            </span>
          ))}
          <span>=</span>
          <strong className="stat-value font-bold text-[#34D399]">
            {currency}{totalPlannedCost}/day
          </strong>
        </div>
      </div>

      {/* 5 Structured Meal Tables */}
      <div className="space-y-6">
        {meals.map((meal) => (
          <section
            key={meal.id}
            className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden"
          >
            {/* Meal Header */}
            <div className="px-5 py-4 bg-[#083022]/55 border-b border-[#6EE7B7]/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="stat-value text-xs font-bold text-[#67E8F9]">
                  {meal.time}
                </span>
                <h3 className="font-display font-bold text-lg text-white">{meal.name}</h3>
                <span className="text-xs text-[#A7F3D0] tabular-nums">
                  · {meal.items.length} items
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <div className="hidden sm:flex items-center gap-3 text-xs tabular-nums text-[#C7E8D5]">
                  <span>
                    <strong className="stat-value text-white">{meal.totalCalories}</strong> kcal
                  </span>
                  <span>
                    <strong className="stat-value text-[#34D399]">{meal.totalProtein}g</strong> P
                  </span>
                  <span>
                    <strong className="stat-value text-[#A7F3D0]">{meal.totalCarbs}g</strong> C
                  </span>
                  <span>
                    <strong className="stat-value text-white">{meal.totalFat}g</strong> F
                  </span>
                  <span>
                    <strong className="stat-value text-[#5EEAD4]">{currency}{meal.totalCost}</strong>
                  </span>
                </div>

                <span className="sm:hidden stat-value font-bold text-[#34D399]">
                  {currency}{meal.totalCost}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setTargetMealIdForAdd(meal.id);
                    setIsAddFoodModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#E8F5EE] border border-[#6EE7B7]/28 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#34D399]" />
                  <span>Add Food</span>
                </button>
              </div>
            </div>

            {/* Meal Items Rows */}
            <div className="divide-y divide-[#6EE7B7]/16">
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
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[#083022]/45 transition"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-semibold text-white text-sm">
                          {item.name}
                        </span>
                        <span className="text-xs text-[#C7E8D5]">
                          {item.servingSize}
                          {rateText ? ` · ${rateText}` : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#C7E8D5] tabular-nums">
                        <span>
                          Qty <strong className="text-white font-semibold">{item.quantity}x</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.calories} kcal</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#34D399] font-semibold">{item.protein}g Protein</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.carbs}g Carbs</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.fat}g Fat</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#5EEAD4]">{item.fiber ?? 2}g Fibre</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="stat-value font-bold text-[#A7F3D0] text-sm">
                        {currency}{item.cost}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingItemInfo({
                              mealId: meal.id,
                              itemIndex: itemIdx,
                              quantity: item.quantity,
                            })
                          }
                          className="p-1.5 text-[#C7E8D5] hover:text-white rounded-lg hover:bg-[#083324]/70 transition cursor-pointer"
                          title="Edit quantity multiplier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const unitCost =
                              (user?.customPrices?.[item.foodId] ?? foodDef?.cost) || item.cost;
                            setEditingPriceFood({
                              foodId: item.foodId,
                              name: item.name,
                              currentPrice: unitCost,
                            });
                            setNewPriceInput(unitCost);
                          }}
                          className="p-1.5 text-[#C7E8D5] hover:text-white rounded-lg hover:bg-[#083324]/70 transition cursor-pointer"
                          title="Edit local food price"
                        >
                          <Tag className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFood(meal.id, itemIdx)}
                          className="p-1.5 text-[#C7E8D5] hover:text-rose-300 rounded-lg hover:bg-rose-950/60 transition cursor-pointer"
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
          </section>
        ))}
      </div>

      {/* Edit Quantity Modal */}
      {editingItemInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4">
            <h3 className="font-display font-bold text-base text-white">Edit Food Quantity</h3>
            <div>
              <label className="block text-xs font-semibold text-[#A7D7BE] mb-1.5">
                Serving Multiplier
              </label>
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
                className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-[#F2FBF6] text-sm focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
              />
              <p className="text-[11px] text-[#A7D7BE] mt-1.5">
                e.g. 1.5 = 1.5x of base serving portion
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#6EE7B7]/18">
              <button
                type="button"
                onClick={() => setEditingItemInfo(null)}
                className="px-4 py-2 text-xs font-semibold text-[#A7D7BE] hover:text-[#F2FBF6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuantityEdit}
                className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer"
              >
                Update Quantity
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Custom Food Price Modal */}
      {editingPriceFood && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#34D399]" />
              <h3 className="font-display font-bold text-base text-white">
                Edit Local Food Price
              </h3>
            </div>
            <p className="text-xs text-[#C7E8D5] leading-snug">
              Set the price per serving for{' '}
              <strong className="text-[#A7F3D0]">{editingPriceFood.name}</strong> according to your
              local grocery rate.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#A7F3D0] mb-1.5">
                Price per Standard Serving ({currency})
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="500"
                value={newPriceInput}
                onChange={(e) => setNewPriceInput(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-white text-sm focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#6EE7B7]/18">
              <button
                type="button"
                onClick={() => setEditingPriceFood(null)}
                className="px-4 py-2 text-xs font-semibold text-[#C7E8D5] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCustomPrice}
                className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer"
              >
                Save Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Measurements & Profile Modal */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#6EE7B7]/18">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#5EEAD4]" />
                <h3 className="font-display font-bold text-base text-white">
                  Edit Measurements &amp; <span className="text-[#A7F3D0]">Diet Parameters</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditProfileModalOpen(false)}
                aria-label="Close profile parameters modal"
                className="p-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfileChanges} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">Age (years)</label>
                  <input
                    type="number"
                    min="12"
                    max="100"
                    value={profileForm.age}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, age: parseInt(e.target.value, 10) || 25 })
                    }
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-semibold tabular-nums focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">Height (cm)</label>
                  <input
                    type="number"
                    min="100"
                    max="230"
                    value={profileForm.heightCm}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        heightCm: parseInt(e.target.value, 10) || 170,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-semibold tabular-nums focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="35"
                    max="200"
                    value={profileForm.weightKg}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        weightKg: parseFloat(e.target.value) || 65,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-semibold tabular-nums focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">Fitness Goal</label>
                  <select
                    value={profileForm.goal}
                    onChange={(e) => setProfileForm({ ...profileForm, goal: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-medium focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  >
                    <option value="lose_weight">Fat Loss &amp; Caloric Deficit</option>
                    <option value="improve_general_fitness">General Fitness &amp; Stamina</option>
                    <option value="gain_weight">Muscle Hypertrophy &amp; Surplus</option>
                    <option value="maintain_weight">Weight Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">
                    Daily Activity Level
                  </label>
                  <select
                    value={profileForm.activityLevel}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, activityLevel: e.target.value as any })
                    }
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-medium focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  >
                    <option value="sedentary">Sedentary (Desk job, minimal movement)</option>
                    <option value="lightly_active">Lightly Active (1–3 days/week)</option>
                    <option value="moderately_active">Moderately Active (3–5 days/week)</option>
                    <option value="very_active">Very Active (6–7 days/week)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">Food Preference</label>
                  <select
                    value={profileForm.foodPreference}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, foodPreference: e.target.value as any })
                    }
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-medium focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  >
                    <option value="vegetarian">Vegetarian (No meat, fish, or eggs)</option>
                    <option value="vegan">Vegan (100% Plant-Based)</option>
                    <option value="mixed">Mixed / Flexitarian</option>
                    <option value="non_vegetarian">Non-Vegetarian</option>
                    <option value="eggetarian">Eggetarian (Vegetarian + Eggs)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#A7D7BE] mb-1.5 font-semibold">
                    Daily Food Budget ({currency})
                  </label>
                  <input
                    type="number"
                    step="5"
                    min="40"
                    max="1000"
                    value={profileForm.budgetAmount}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        budgetAmount: parseFloat(e.target.value) || 150,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] font-semibold tabular-nums focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#A7D7BE] mb-1.5 font-semibold">
                  Allergies / Dietary Restrictions
                </label>
                <input
                  type="text"
                  placeholder="e.g. peanuts, lactose, gluten"
                  value={profileForm.allergies}
                  onChange={(e) => setProfileForm({ ...profileForm, allergies: e.target.value })}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#6EE7B7]/18">
                <button
                  type="button"
                  onClick={() => setIsEditProfileModalOpen(false)}
                  className="px-4 py-2 text-[#A7D7BE] hover:text-[#F2FBF6] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold rounded-lg transition cursor-pointer"
                >
                  Save &amp; Recalculate Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmSwitchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-display font-bold text-base text-white">
                Customized Diet Plan
              </h3>
            </div>
            <p className="text-xs text-[#C7E8D5] leading-relaxed">
              You have customized items in your daily meal plan. Switching to{' '}
              <strong className="text-[#A7F3D0] capitalize">
                {confirmSwitchModal.targetStatus.replace('_', ' ')}
              </strong>{' '}
              can recalculate your meal plan or keep your custom foods while adjusting targets.
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-3 border-t border-[#6EE7B7]/18">
              <button
                type="button"
                onClick={() => handleConfirmSwitchWithChoice(false)}
                className="px-4 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 border border-[#6EE7B7]/28 text-[#E8F5EE] font-semibold text-xs rounded-lg transition cursor-pointer"
              >
                Keep My Custom Foods
              </button>
              <button
                type="button"
                onClick={() => handleConfirmSwitchWithChoice(true)}
                className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer"
              >
                Recalculate Meal Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Food from Database Modal */}
      {isAddFoodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#6EE7B7]/18">
              <h3 className="font-display font-bold text-base text-white">Add Food to Meal</h3>
              <button
                type="button"
                onClick={() => setIsAddFoodModalOpen(false)}
                aria-label="Close add food modal"
                className="p-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddFoodSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#A7D7BE] mb-1.5">
                  Search Food
                </label>
                <input
                  type="text"
                  placeholder="Search oats, paneer, eggs, dal, rice..."
                  value={foodSearchQuery}
                  onChange={(e) => setFoodSearchQuery(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A7D7BE] mb-1.5">
                  Category Filter
                </label>
                <select
                  value={foodCategoryFilter}
                  onChange={(e) => setFoodCategoryFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  <option value="Grains & Cereals">Grains &amp; Cereals</option>
                  <option value="Pulses & Legumes">Pulses &amp; Legumes</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Plant Protein">Plant Protein</option>
                  <option value="Eggs & Meat">Eggs &amp; Poultry</option>
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruits">Fruits</option>
                  <option value="Nuts & Seeds">Nuts &amp; Seeds</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A7D7BE] mb-1.5">
                  Select Food Item
                </label>
                <select
                  value={selectedFoodIdToAdd}
                  onChange={(e) => setSelectedFoodIdToAdd(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {filteredFoodsForAdd.length === 0 ? (
                    <option value="">No matching foods for current filter</option>
                  ) : (
                    filteredFoodsForAdd.map((f) => {
                      const price = user?.customPrices?.[f.id] ?? f.cost;
                      return (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.servingSize}) — {f.protein}g Prot, {currency}{price}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A7D7BE] mb-1.5">
                  Quantity / Servings
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="10"
                  value={quantityToAdd}
                  onChange={(e) => setQuantityToAdd(parseFloat(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-[#F2FBF6] text-sm focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#6EE7B7]/18">
                <button
                  type="button"
                  onClick={() => setIsAddFoodModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#A7D7BE] hover:text-[#F2FBF6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={filteredFoodsForAdd.length === 0}
                  className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 disabled:opacity-50 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer"
                >
                  Add to Meal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EditBudgetModal isOpen={isEditBudgetOpen} onClose={() => setIsEditBudgetOpen(false)} />
    </div>
  );
};
