import React, { useState } from 'react';
import {
  Dumbbell,
  UtensilsCrossed,
  Camera,
  ArrowRight,
  CheckCircle2,
  Clock,
  Activity,
  Sliders,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../assets/images';
import { EditBudgetModal } from '../components/EditBudgetModal';
import { SpotlightHero } from '../components/SpotlightHero';

export const HomePage: React.FC = () => {
  const {
    user,
    todayLog,
    saveTodayLog,
    setActiveTab,
    setIsCheckInModalOpen,
    setIsAnalyzeFoodModalOpen,
    setIsOnboardingOpen,
    setIsSlidesModalOpen,
    currency,
    welcomeMessage,
    dismissWelcomeMessage,
  } = useApp();

  const [isEditBudgetOpen, setIsEditBudgetOpen] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

  // Interactive Protein Calculator state (synced to profile)
  const [calcWeight, setCalcWeight] = useState<number>(user?.profile?.weightKg || 70);
  const [calcGoal, setCalcGoal] = useState<'lose_weight' | 'maintain_weight' | 'gain_weight'>(
    user?.profile?.goal === 'gain_weight' ||
      user?.profile?.goal === 'lose_weight' ||
      user?.profile?.goal === 'maintain_weight'
      ? user.profile.goal
      : 'lose_weight'
  );

  // Interactive Budget Simulator state (synced to profile)
  const [simulatedBudget, setSimulatedBudget] = useState<number>(
    user?.profile?.calculatedMetrics?.targetDailyBudget || user?.profile?.budgetAmount || 100
  );

  React.useEffect(() => {
    if (!user?.profile) return;
    setCalcWeight(user.profile.weightKg || 70);
    if (
      user.profile.goal === 'lose_weight' ||
      user.profile.goal === 'maintain_weight' ||
      user.profile.goal === 'gain_weight'
    ) {
      setCalcGoal(user.profile.goal);
    }
    const b = user.profile.calculatedMetrics?.targetDailyBudget || user.profile.budgetAmount;
    if (b) {
      setSimulatedBudget(Math.min(250, Math.max(50, b)));
    }
  }, [user?.profile]);

  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  const profile = user?.profile;
  const metrics = profile?.calculatedMetrics;
  const userMeals = user?.plan?.meals || [];
  const workoutSplit = user?.plan?.workoutSplit || [];
  const todayIdx = (new Date().getDay() + 6) % 7;
  const todayWorkout = workoutSplit[todayIdx] || workoutSplit[0];
  const routineDoneCount = todayLog.routineEventsCompleted?.length || 0;
  const routineTotalCount = user?.plan?.dailyRoutine?.length || 0;

  const formatGoalLabel = (g?: string) => {
    if (g === 'gain_weight') return 'Weight Gain';
    if (g === 'lose_weight') return 'Weight Loss';
    if (g === 'maintain_weight') return 'Maintain Weight';
    return 'General Fitness';
  };

  const formatActivityLabel = (a?: string) => {
    if (a === 'lightly_active' || a === 'sedentary') return 'Low Activity';
    if (a === 'moderately_active') return 'Moderate Activity';
    if (a === 'very_active') return 'High Activity';
    return 'Moderate Activity';
  };

  const targetCal = metrics?.targetCalories || 2150;
  const targetProt = metrics?.targetProteinGrams || 135;
  const dailyBudget = metrics?.targetDailyBudget || profile?.budgetAmount || 150;

  const calConsumed = todayLog.caloriesConsumed || 0;
  const protConsumed = todayLog.proteinConsumed || 0;
  const foodSpent = todayLog.foodSpent || 0;
  const waterMl = todayLog.waterIntakeMl || 0;

  const calPercent = Math.min(100, Math.round((calConsumed / targetCal) * 100));
  const protPercent = Math.min(100, Math.round((protConsumed / targetProt) * 100));
  const budgetPercent = Math.min(100, Math.round((foodSpent / dailyBudget) * 100));
  const waterTargetMl = 2500;
  const waterPercent = Math.min(100, Math.round((waterMl / waterTargetMl) * 100));

  const handleAddWater = async (amount: number) => {
    await saveTodayLog({ waterIntakeMl: Math.max(0, waterMl + amount) });
  };

  const handleToggleWorkout = async () => {
    await saveTodayLog({ workoutCompleted: !todayLog.workoutCompleted });
  };

  const proteinMultiplier =
    calcGoal === 'lose_weight' ? 2.0 : calcGoal === 'gain_weight' ? 1.8 : 1.6;

  const calculatedProteinTarget = Math.round(calcWeight * proteinMultiplier);
  const calculatedCalorieTarget = Math.round(
    calcGoal === 'lose_weight'
      ? calcWeight * 28
      : calcGoal === 'gain_weight'
      ? calcWeight * 36
      : calcWeight * 32
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistSuccess(true);
    setTimeout(() => {
      setIsOnboardingOpen(true);
    }, 600);
  };

  const getBudgetTierDetails = (amount: number) => {
    if (amount <= 80) {
      return {
        tier: 'Frugal Muscle Tier',
        proteinEstimate: '85g – 95g Protein',
        sampleMeals: [
          'Poha with Roasted Peanuts (₹8)',
          'Sautéed Soya Chunks 40g (₹5 / 21g protein)',
          '2 Rotis + Yellow Moong Dal + Curd (₹16)',
          'Steamed Rice + Rajma Curry + Greens (₹19)',
        ],
        keyStaples: 'Soya Chunks, Moong Dal, Whole Wheat, Peanuts, Curd',
      };
    } else if (amount <= 130) {
      return {
        tier: 'Standard Athlete Tier',
        proteinEstimate: '110g – 130g Protein',
        sampleMeals: [
          '2 Whole Eggs + 2 Rotis + Banana (₹21)',
          'Roasted Bhuna Chana + Sprouted Moong (₹11)',
          '2 Rotis + Chana Dal + Steamed Rice + Curd + Salad (₹24)',
          'Soya Chunks Evening Snack (₹5 / 21g protein)',
          'Steamed Rice + Homestyle Rajma + Seasonal Sabzi (₹19)',
        ],
        keyStaples: 'Eggs, Soya Chunks, Whole Milk, Moong Dal, Curd, Bananas',
      };
    } else {
      return {
        tier: 'High-Performance Tier',
        proteinEstimate: '140g – 165g Protein',
        sampleMeals: [
          'Rolled Oats with Milk + Banana + 2 Eggs (₹33)',
          'Raw Almonds + Local Guava (₹27)',
          'Homestyle Chicken Curry / Fresh Paneer + Rotis + Salad (₹42)',
          '3 Boiled Egg Whites / Soya Chunks (₹19)',
          'Pan-seared Fresh Fish / Rajma + Steamed Rice + Sabzi (₹36)',
        ],
        keyStaples: 'Chicken Breast, Fresh Fish, Paneer, Oats, Eggs, Almonds',
      };
    }
  };

  const tierInfo = getBudgetTierDetails(simulatedBudget);

  const faqs = [
    {
      q: 'How does FitBudget guarantee staying under my food budget?',
      a: 'FitBudget calculates portion prices down to the exact gram using current Indian retail and Mandi benchmark rates. If your target is ₹100/day, the planner prioritizes high protein-per-rupee staples like soya chunks (21g protein for ₹5), whole eggs, yellow moong dal, curd, and whole wheat rotis so your 5 daily meals stay within budget.',
    },
    {
      q: 'Can I customize my diet if I am vegetarian, eggetarian, or vegan?',
      a: 'Yes. FitBudget supports strict Vegetarian, Eggetarian, Non-Vegetarian, and Vegan preferences, plus full allergen filtering for gluten, dairy, nuts, and soy. Every meal plan adapts strictly to your dietary boundaries.',
    },
    {
      q: 'How does the AI Food Scanner work?',
      a: 'Upload or snap a photo of any home-cooked meal or restaurant dish. FitBudget analyzes ingredients, estimates portion weights, and calculates caloric and macronutrient totals in seconds.',
    },
    {
      q: 'Is FitBudget completely free?',
      a: 'Core personalized diet planning, calorie and protein targets, workout splits, routine scheduling, and daily progress tracking are free to use without a subscription.',
    },
  ];

  return (
    <div className="bg-transparent text-[#E8F5EE] font-sans">
      {/* Post-Setup Welcome Banner */}
      {welcomeMessage && (
        <div className="bg-[#083022]/65 backdrop-blur-md border-b border-[#6EE7B7]/22">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs sm:text-sm font-semibold text-white">{welcomeMessage}</p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => scrollToSection('explore-dashboard')}
                className="text-xs font-bold text-[#34D399] hover:underline whitespace-nowrap cursor-pointer"
              >
                View Plan
              </button>
              <button
                type="button"
                onClick={dismissWelcomeMessage}
                className="text-xs text-[#C7E8D5] hover:text-white px-1.5 py-0.5 cursor-pointer"
                aria-label="Dismiss welcome message"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Split Daylight Hero */}
      <SpotlightHero />

      {/* 2. Daily Dashboard & Operations Brief */}
      <div
        id="explore-dashboard"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20 py-12 sm:py-16"
      >
        {profile && (
          <section className="space-y-8">
            {/* Editorial Welcome Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#6EE7B7]/20">
              <div className="space-y-2">
                <p className="kicker-label text-[#67E8F9]">
                  Personalised Fitness Overview
                </p>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] tracking-[-0.03em] leading-[1.08]">
                  <span className="font-normal text-[#C7E8D5]">Welcome back, </span>
                  <span className="font-bold text-gradient-mint">{user?.name || 'Athlete'}</span>
                </h2>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C7E8D5] pt-0.5 tabular-nums">
                  <span className="font-display font-bold text-[#A7F3D0]">
                    {formatGoalLabel(profile.goal)}
                  </span>
                  <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
                  <span>{formatActivityLabel(profile.activityLevel)}</span>
                  <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
                  <span className="capitalize text-[#E8F5EE]">{profile.foodPreference.replace('_', ' ')}</span>
                  <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
                  <span className="stat-value font-bold text-[#BEF264]">
                    Budget {currency}{dailyBudget}/day
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="px-4 py-2 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm border border-[#6EE7B7]/28 text-xs font-semibold text-[#ECFAF2] transition whitespace-nowrap cursor-pointer shadow-[0_2px_10px_rgba(2,14,10,0.25)]"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('diet')}
                  className="px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white text-xs font-semibold transition whitespace-nowrap cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
                >
                  View Full Diet Plan
                </button>
              </div>
            </div>

            {/* Unboxed 4-Metric KPI Strip */}
            <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18">
              {/* Calories */}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#C7E8D5]">Calories Consumed</span>
                  <span className="stat-value font-bold text-[#34D399]">
                    {calPercent}%
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="stat-value text-3xl sm:text-4xl font-extrabold text-white">
                    {calConsumed}
                  </span>
                  <span className="text-xs text-[#C7E8D5] tabular-nums">
                    / {targetCal} kcal
                  </span>
                </div>
                <div className="w-full bg-[#031912]/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-[#34D399] rounded-full transition-all duration-500"
                    style={{ width: `${calPercent}%` }}
                  />
                </div>
              </div>

              {/* Protein */}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#C7E8D5]">Protein Intake</span>
                  <span className="stat-value font-bold text-[#34D399]">
                    {protPercent}%
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#34D399]">
                    {protConsumed}g
                  </span>
                  <span className="text-xs text-[#C7E8D5] tabular-nums">
                    / {targetProt}g
                  </span>
                </div>
                <div className="w-full bg-[#031912]/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-[#4ADE80] rounded-full transition-all duration-500"
                    style={{ width: `${protPercent}%` }}
                  />
                </div>
              </div>

              {/* Daily Spend */}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#C7E8D5]">Daily Food Spend</span>
                  <span className="stat-value font-bold text-[#BEF264]">
                    {budgetPercent}%
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#BEF264]">
                    {currency}{foodSpent}
                  </span>
                  <span className="text-xs text-[#C7E8D5] tabular-nums">
                    / {currency}{dailyBudget}
                  </span>
                </div>
                <div className="w-full bg-[#031912]/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-[#5EEAD4] rounded-full transition-all duration-500"
                    style={{ width: `${budgetPercent}%` }}
                  />
                </div>
              </div>

              {/* Hydration */}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#C7E8D5]">Hydration</span>
                  <button
                    type="button"
                    onClick={() => handleAddWater(250)}
                    className="px-2 py-0.5 rounded bg-[#083324]/70 hover:bg-[#0C4430]/85 text-[11px] font-semibold text-[#67E8F9] border border-[#6EE7B7]/28 transition cursor-pointer"
                  >
                    +250ml
                  </button>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#67E8F9]">
                    {waterMl} ml
                  </span>
                  <span className="text-xs text-[#C7E8D5] tabular-nums">
                    / 2500 ml
                  </span>
                </div>
                <div className="w-full bg-[#031912]/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-[#34D399] rounded-full transition-all duration-500"
                    style={{ width: `${waterPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Asymmetric Today's Schedule & Nutrition Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 Cols: Today's 5-Meal Plan Table */}
              <div className="lg:col-span-7 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#6EE7B7]/20 bg-[#083022]/52 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">
                      Today&apos;s <span className="text-[#A7F3D0]">Planned Meals</span>
                    </h3>
                    <p className="text-xs text-[#C7E8D5] tabular-nums">
                      <span className="font-semibold text-white">{userMeals.reduce((s, m) => s + m.totalCalories, 0)} kcal</span> total ·{' '}
                      <span className="font-semibold text-[#34D399]">{currency}{userMeals.reduce((s, m) => s + m.totalCost, 0)}</span> planned cost
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('diet')}
                    className="text-xs font-semibold text-[#34D399] hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span>Customize Plan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-[#6EE7B7]/16">
                  {userMeals.slice(0, 5).map((meal) => (
                    <div
                      key={meal.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#083022]/45 transition"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-display font-semibold text-white">{meal.name}</span>
                          <span className="text-[#5EEAD4] font-medium tabular-nums">· {meal.time}</span>
                        </div>
                        <p className="text-xs text-[#C7E8D5] truncate">
                          {meal.items.map((i) => i.name).slice(0, 3).join(', ')}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="stat-value block text-xs font-bold text-white">
                          {currency}{meal.totalCost}
                        </span>
                        <span className="stat-value block text-[11px] font-semibold text-[#34D399]">
                          {meal.totalProtein}g protein
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 5 Cols: Today's Workout & Routine Status */}
              <div className="lg:col-span-5 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#6EE7B7]/20 bg-[#083022]/52 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">
                      Today&apos;s <span className="text-[#5EEAD4]">Training &amp; Routine</span>
                    </h3>
                    <p className="text-xs text-[#C7E8D5] capitalize">
                      {profile.equipment.replace(/_/g, ' ')} · {profile.experience} level
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleWorkout}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                      todayLog.workoutCompleted
                        ? 'bg-[#15803D] text-white border-[#4ADE80]/50 shadow-[0_2px_8px_rgba(2,18,12,0.28)]'
                        : 'bg-[#083324]/60 text-[#E8F5EE] border-[#6EE7B7]/28 hover:bg-[#0C4430]/75'
                    }`}
                  >
                    {todayLog.workoutCompleted ? 'Workout Done' : 'Mark Done'}
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-bold text-white">
                      {todayWorkout?.isRestDay
                        ? 'Active Recovery & Mobility'
                        : todayWorkout?.focus || 'Full Body Training'}
                    </span>
                    <span className="stat-value text-xs font-semibold text-[#5EEAD4] shrink-0">
                      {todayWorkout?.estimatedTotalMinutes || 45} mins
                    </span>
                  </div>

                  <div className="divide-y divide-[#6EE7B7]/16 border-y border-[#6EE7B7]/18">
                    {(todayWorkout?.exercises || []).slice(0, 3).map((ex) => (
                      <div key={ex.id} className="py-2.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#E8F5EE] truncate pr-3">{ex.name}</span>
                        <span className="stat-value font-semibold text-[#A7F3D0] shrink-0">
                          {ex.sets} × {ex.reps}
                        </span>
                      </div>
                    ))}
                    {(!todayWorkout?.exercises || todayWorkout.exercises.length === 0) && (
                      <p className="py-3 text-xs text-[#C7E8D5]">
                        Light walking, hydration, and gentle mobility recommended today.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#C7E8D5] tabular-nums">
                    <span>
                      Weight: <strong className="stat-value text-white">{todayLog.weightKg || profile.weightKg} kg</strong>
                    </span>
                    <span>
                      Routine: <strong className="stat-value text-[#34D399]">{routineDoneCount}/{routineTotalCount} completed</strong>
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab('workout')}
                      className="text-xs font-semibold text-[#34D399] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Start Workout &amp; Timer</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('routine')}
                      className="text-xs font-semibold text-[#C7E8D5] hover:text-white hover:underline cursor-pointer"
                    >
                      View Schedule
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3. Interactive Goal & Budget Simulators (Editorial Asymmetric Band) */}
        <section className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-2xl p-6 sm:p-10 space-y-10">
          {/* Live Goal Simulator */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#6EE7B7]/20">
              <div className="flex items-center gap-3">
                <Sliders className="w-5 h-5 text-[#34D399] shrink-0" />
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    Live Goal &amp; <span className="text-[#A7F3D0]">Protein Simulator</span>
                  </h3>
                  <p className="text-xs text-[#C7E8D5]">
                    Preview daily protein, calorie, and grocery cost targets by bodyweight
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#041D15]/60 backdrop-blur-sm rounded-lg border border-[#6EE7B7]/22 self-start sm:self-auto">
                {(['lose_weight', 'maintain_weight', 'gain_weight'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setCalcGoal(g)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      calcGoal === g
                        ? 'bg-[#15803D] text-white shadow-sm'
                        : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
                    }`}
                  >
                    {g === 'lose_weight'
                      ? 'Fat Loss'
                      : g === 'gain_weight'
                      ? 'Hypertrophy'
                      : 'Maintain'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-[#C7E8D5]">Body Weight</span>
                  <span className="stat-value font-bold text-white text-sm">
                    {calcWeight} kg ({Math.round(calcWeight * 2.205)} lbs)
                  </span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="130"
                  value={calcWeight}
                  onChange={(e) => setCalcWeight(Number(e.target.value))}
                  className="w-full accent-[#34D399] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#C7E8D5] tabular-nums">
                  <span>40 kg</span>
                  <span>70 kg</span>
                  <span>100 kg</span>
                  <span>130 kg</span>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-3 divide-x divide-[#6EE7B7]/18 border border-[#6EE7B7]/22 rounded-xl bg-[#083022]/52 backdrop-blur-sm">
                <div className="p-4">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">Protein Target</span>
                  <span className="stat-value text-2xl sm:text-3xl font-extrabold text-[#34D399]">
                    {calculatedProteinTarget}g
                  </span>
                  <span className="text-[11px] text-[#C7E8D5] block">per day</span>
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">Daily Energy</span>
                  <span className="stat-value text-2xl sm:text-3xl font-extrabold text-white">
                    {calculatedCalorieTarget}
                  </span>
                  <span className="text-[11px] text-[#C7E8D5] block">kcal / day</span>
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">Est. Spend</span>
                  <span className="stat-value text-2xl sm:text-3xl font-extrabold text-[#A7F3D0]">
                    {currency}{Math.round(calculatedProteinTarget * 0.95)}
                  </span>
                  <span className="text-[11px] text-[#C7E8D5] block">daily budget</span>
                </div>
              </div>
            </div>
          </div>

          <hr className="border-[#6EE7B7]/20" />

          {/* Interactive Budget Simulator */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="kicker-label text-[#67E8F9]">
                  Realistic Grocery Price Engineering
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.025em]">
                  <span className="font-normal text-[#C7E8D5]">Test Any Daily Budget: </span>
                  <span className="text-gradient-aqua">See What You Can Eat</span>
                </h3>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#BEF264]">
                  {currency}{simulatedBudget}
                </span>
                <span className="text-xs text-[#C7E8D5]"> / day ceiling</span>
              </div>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                min="50"
                max="250"
                step="10"
                value={simulatedBudget}
                onChange={(e) => setSimulatedBudget(Number(e.target.value))}
                className="w-full accent-[#34D399] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#C7E8D5] tabular-nums">
                <span>₹50/day</span>
                <span>₹100/day</span>
                <span>₹180/day</span>
                <span>₹250/day</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-4 p-5 rounded-xl bg-[#083022]/55 backdrop-blur-sm border border-[#6EE7B7]/22 space-y-4">
                <div>
                  <span className="font-display text-xs font-semibold text-[#5EEAD4] block">{tierInfo.tier}</span>
                  <h4 className="stat-value text-xl font-extrabold text-white mt-1">
                    {tierInfo.proteinEstimate}
                  </h4>
                  <p className="text-xs text-[#C7E8D5] mt-2 leading-relaxed">
                    Staples: <strong className="font-semibold text-[#A7F3D0]">{tierInfo.keyStaples}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsEditBudgetOpen(true)}
                  className="w-full py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs transition cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
                >
                  Apply {currency}{simulatedBudget} to My Account
                </button>
              </div>

              <div className="md:col-span-8 bg-[#041D15]/52 backdrop-blur-sm border border-[#6EE7B7]/20 rounded-xl divide-y divide-[#6EE7B7]/16 overflow-hidden">
                <div className="px-4 py-2.5 bg-[#083022]/60 font-display text-xs font-semibold text-[#A7F3D0]">
                  Sample Full-Day Meal Plan at {currency}{simulatedBudget}/day
                </div>
                {tierInfo.sampleMeals.map((meal, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-3 flex items-center justify-between text-xs text-[#E8F5EE]"
                  >
                    <span>{meal}</span>
                    <span className="text-[11px] text-[#5EEAD4] font-semibold shrink-0">
                      Portion Verified
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Platform Capabilities — Asymmetric Editorial Grid with Photography */}
        <section id="features" className="space-y-8">
          <div className="max-w-2xl space-y-2.5">
            <p className="kicker-label text-[#67E8F9]">Core Platform Capabilities</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.08]">
              <span className="font-normal text-[#C7E8D5]">Everything required to stay </span>
              <span className="font-bold text-gradient-mint">consistent without overspending</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Feature 1 with Photography */}
            <div
              onClick={() => setActiveTab('diet')}
              className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 hover:border-[#4ADE80]/45 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden cursor-pointer group transition flex flex-col justify-between"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#041D15]/65">
                <img
                  src={ASSETS.diet3D}
                  alt="Balanced whole-food meal bowl"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#5EEAD4]">
                    <UtensilsCrossed className="w-4 h-4 text-[#34D399]" />
                    <span>01. Nutrition Engineering</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    Generative <span className="text-[#A7F3D0]">5-Meal Diet Systems</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-[#C7E8D5] leading-relaxed">
                    Generates complete daily meal plans calibrated to your bodyweight, fitness goal, and grocery budget down to the gram and rupee.
                  </p>
                </div>
                <div className="pt-4 border-t border-[#6EE7B7]/18 flex items-center justify-between text-xs font-semibold text-[#34D399]">
                  <span>Open Diet Planner</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </div>

            {/* Feature 2 with Photography */}
            <div
              onClick={() => setActiveTab('workout')}
              className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 hover:border-[#4ADE80]/45 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden cursor-pointer group transition flex flex-col justify-between"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#041D15]/65">
                <img
                  src={ASSETS.gym3D}
                  alt="Training space with dumbbells and wooden plyo box"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#5EEAD4]">
                    <Dumbbell className="w-4 h-4 text-[#34D399]" />
                    <span>02. Progressive Training</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    Periodized Splits &amp; <span className="text-[#5EEAD4]">114-Exercise Library</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-[#C7E8D5] leading-relaxed">
                    Structured weekly splits with synchronized biomechanical form demonstrations and an integrated rest countdown timer.
                  </p>
                </div>
                <div className="pt-4 border-t border-[#6EE7B7]/18 flex items-center justify-between text-xs font-semibold text-[#34D399]">
                  <span>Open Workout System</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div
              onClick={() => setIsAnalyzeFoodModalOpen(true)}
              className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 hover:border-[#4ADE80]/45 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-6 cursor-pointer group transition flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#5EEAD4]">
                  <Camera className="w-4 h-4 text-[#34D399]" />
                  <span>03. Instant Recognition</span>
                </div>
                <h3 className="font-display text-xl font-bold text-white">
                  AI Vision <span className="text-[#A7F3D0]">Food Scanner</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#C7E8D5] leading-relaxed">
                  Upload a photo of any home-cooked dish or restaurant meal to inspect estimated calories, protein, carbs, and fats in seconds.
                </p>
              </div>
              <div className="pt-4 border-t border-[#6EE7B7]/18 flex items-center justify-between text-xs font-semibold text-[#34D399]">
                <span>Launch Food Scanner</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>

            {/* Feature 4 */}
            <div
              onClick={() => setActiveTab('routine')}
              className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 hover:border-[#4ADE80]/45 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-6 cursor-pointer group transition flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#5EEAD4]">
                  <Clock className="w-4 h-4 text-[#34D399]" />
                  <span>04. Daily Structure</span>
                </div>
                <h3 className="font-display text-xl font-bold text-white">
                  Circadian <span className="text-[#5EEAD4]">Routine Timeline</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#C7E8D5] leading-relaxed">
                  Aligns meals, work focus blocks, hydration reminders, and workout windows around your wake-up and sleep schedule.
                </p>
              </div>
              <div className="pt-4 border-t border-[#6EE7B7]/18 flex items-center justify-between text-xs font-semibold text-[#34D399]">
                <span>Open Daily Routine</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Comparison Matrix Table */}
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="kicker-label text-[#67E8F9]">Platform Comparison</p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.025em]">
              <span className="font-normal text-[#C7E8D5]">How </span>
              <span className="font-bold text-gradient-lime">FitBudget</span>{' '}
              <span className="font-bold text-white">Compares</span>
            </h2>
          </div>

          <div className="overflow-x-auto bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#6EE7B7]/22 bg-[#083022]/65 text-[#C7E8D5] font-display text-xs">
                  <th className="py-3.5 px-5 font-semibold">Dimension</th>
                  <th className="py-3.5 px-5 font-bold text-[#A7F3D0] bg-[#0D4A35]/60">FitBudget</th>
                  <th className="py-3.5 px-5 font-semibold">Personal Trainer</th>
                  <th className="py-3.5 px-5 font-semibold">Generic Calorie Apps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6EE7B7]/16 text-[#E8F5EE]">
                <tr>
                  <td className="py-3.5 px-5 font-medium">Monthly Cost</td>
                  <td className="py-3.5 px-5 font-display font-bold text-[#34D399] bg-[#0D4A35]/45 tabular-nums">
                    ₹0 Free
                  </td>
                  <td className="py-3.5 px-5 text-[#C7E8D5] tabular-nums">₹8,000 – ₹15,000</td>
                  <td className="py-3.5 px-5 text-[#C7E8D5] tabular-nums">₹800 – ₹1,200/mo</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium">Grocery Budget Control</td>
                  <td className="py-3.5 px-5 font-semibold text-[#A7F3D0] bg-[#0D4A35]/45">
                    Exact portion-cost optimization
                  </td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Ignored</td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">No budget controls</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium">AI Vision Food Scanner</td>
                  <td className="py-3.5 px-5 font-semibold text-[#5EEAD4] bg-[#0D4A35]/45">
                    Multimodal photo analysis
                  </td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Manual check-ins</td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Manual text entry</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium">Indian Food Database</td>
                  <td className="py-3.5 px-5 font-semibold text-[#34D399] bg-[#0D4A35]/45">
                    171 local staples &amp; recipes
                  </td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Generic estimates</td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Western biased</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium">Periodized Workouts</td>
                  <td className="py-3.5 px-5 font-semibold text-[#A7F3D0] bg-[#0D4A35]/45">
                    Included with form guides
                  </td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Included</td>
                  <td className="py-3.5 px-5 text-[#C7E8D5]">Paywalled tier</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Editorial Note + FAQ + CTA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Testimonial & Quick Plan CTA */}
          <div className="lg:col-span-5 bg-[#052419]/62 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-6 sm:p-8 space-y-6">
            <blockquote className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
              &ldquo;FitBudget replaced hours of spreadsheets with a clear five-meal plan and workout split that actually{' '}
              <span className="text-[#A7F3D0]">fits my grocery budget.</span>&rdquo;
            </blockquote>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#15803D] border border-[#4ADE80]/30 text-white flex items-center justify-center font-display font-bold text-xs shrink-0 shadow-sm">
                MV
              </div>
              <div>
                <span className="block font-display font-semibold text-sm text-white">Marcus Vance</span>
                <span className="block text-xs text-[#C7E8D5]">
                  Competitive Athlete &amp; Software Engineer
                </span>
              </div>
            </div>

            <form
              onSubmit={handleWaitlistSubmit}
              className="pt-4 border-t border-[#6EE7B7]/20 space-y-2.5"
            >
              <label className="block font-display text-xs font-semibold text-[#A7F3D0]">
                Save or update your personal plan
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="flex-1 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg px-3.5 py-2.5 text-white text-xs placeholder:text-[#C7E8D5]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
                <button
                  id="waitlist-submit-btn"
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs transition whitespace-nowrap cursor-pointer shadow-[0_4px_12px_rgba(2,18,12,0.3)]"
                >
                  {waitlistSuccess ? 'Plan Ready' : 'Update Plan'}
                </button>
              </div>
            </form>
          </div>

          {/* Right: Clean Hairline FAQ Accordion */}
          <div className="lg:col-span-7 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl divide-y divide-[#6EE7B7]/16 overflow-hidden">
            <div className="px-6 py-4 bg-[#083022]/55">
              <h3 className="font-display text-base font-bold text-white">
                Frequently Asked <span className="text-[#A7F3D0]">Questions</span>
              </h3>
            </div>
            {faqs.map((faq, idx) => {
              const isOpen = expandedFaq === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-display font-semibold text-sm text-white hover:bg-[#083022]/45 transition cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#34D399] transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-xs sm:text-sm text-[#C7E8D5] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 7. Product Footer */}
      <footer className="bg-[#041D15]/72 backdrop-blur-md border-t border-[#6EE7B7]/22 pt-12 pb-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#6EE7B7]/20">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-[#6EE7B7]/35 bg-[#020A07] shrink-0 shadow-[0_2px_12px_rgba(2,18,12,0.45)] flex items-center justify-center">
                <img
                  src="/assets/aistudio/FitBudget_Logo_Under_1MB.jpg_156396c9.jpeg"
                  alt="FitBudget Logo"
                  className="w-full h-full object-cover scale-[1.18]"
                />
              </div>
              <span className="font-display text-xl font-bold tracking-[-0.03em] text-white">
                fit<span className="text-gradient-mint">budget</span>
              </span>
            </div>
            <p className="text-xs text-[#C7E8D5] max-w-sm leading-relaxed">
              Practical fitness and nutrition planning built around realistic grocery pricing, balanced meals, and sustainable training.
            </p>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-[#A7F3D0] mb-3">Product Tools</h4>
            <ul className="space-y-2 text-xs text-[#C7E8D5]">
              <li>
                <button onClick={() => setActiveTab('diet')} className="hover:text-[#34D399] transition cursor-pointer">
                  Personalized Diet Planner
                </button>
              </li>
              <li>
                <button onClick={() => setIsAnalyzeFoodModalOpen(true)} className="hover:text-[#34D399] transition cursor-pointer">
                  AI Food Vision Scanner
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('workout')} className="hover:text-[#34D399] transition cursor-pointer">
                  Periodized Workout Split
                </button>
              </li>
              <li>
                <button onClick={() => setIsEditBudgetOpen(true)} className="hover:text-[#34D399] transition cursor-pointer">
                  Daily Grocery Budget Optimizer
                </button>
              </li>
              <li>
                <button
                  onClick={() => setIsSlidesModalOpen(true)}
                  className="text-[#34D399] font-semibold hover:underline transition cursor-pointer"
                >
                  Interactive Pitch Deck (12 Slides)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-[#5EEAD4] mb-3">Navigation</h4>
            <ul className="space-y-2 text-xs text-[#C7E8D5]">
              <li>
                <button onClick={() => setActiveTab('settings')} className="hover:text-[#34D399] transition cursor-pointer">
                  Profile &amp; Biometrics
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('progress')} className="hover:text-[#34D399] transition cursor-pointer">
                  Analytics &amp; Trends
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('foods')} className="hover:text-[#34D399] transition cursor-pointer">
                  Indian Food Database
                </button>
              </li>
              <li>
                <button onClick={() => scrollToSection('features')} className="hover:text-[#34D399] transition cursor-pointer">
                  Features Overview
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#C7E8D5]">
          <p>© {new Date().getFullYear()} FitBudget Systems. All rights reserved.</p>
          <div className="flex gap-3 mt-2 sm:mt-0">
            <span>Non-Medical Lifestyle Platform</span>
            <span>·</span>
            <span>Verified Food Composition Data</span>
          </div>
        </div>
      </footer>

      <EditBudgetModal isOpen={isEditBudgetOpen} onClose={() => setIsEditBudgetOpen(false)} />
    </div>
  );
};
