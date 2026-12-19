import React, { useState } from 'react';
import {
  TrendingDown,
  Wallet,
  Dumbbell,
  Droplets,
  Flame,
  CheckCircle2,
  Zap,
  Shield,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectSmartAdjustments } from '../utils/smartAdjustments';
import { analyzeBudget, applyCheaperAlternative } from '../utils/budgetOptimizer';
import { ASSETS } from '../assets/images';

export const ProgressView: React.FC = () => {
  const {
    user,
    todayLog,
    saveTodayLog,
    setIsCheckInModalOpen,
    updatePlan,
    updateProfile,
    updateNotificationSettings,
    currency,
  } = useApp();

  const logs = user?.logs || [];
  const profile = user?.profile;
  const plan = user?.plan;

  const [quickWeight, setQuickWeight] = useState<string>(
    String(todayLog.weightKg || profile?.weightKg || 65)
  );
  const [quickSavedMsg, setQuickSavedMsg] = useState<string>('');

  React.useEffect(() => {
    setQuickWeight(String(todayLog.weightKg || profile?.weightKg || 65));
  }, [todayLog.weightKg, profile?.weightKg]);

  const [timeRange, setTimeRange] = useState<'7' | '30'>('7');
  const [activeChart, setActiveChart] = useState<
    'weight' | 'calories' | 'protein' | 'spending' | 'water'
  >('weight');

  const daysCount = parseInt(timeRange, 10);
  const visibleLogs = logs.slice(-daysCount);

  const totalLoggedDays = visibleLogs.length || 1;
  const completedWorkouts = visibleLogs.filter((l) => l.workoutCompleted).length;
  const avgCalories = Math.round(
    visibleLogs.reduce((acc, l) => acc + (l.caloriesConsumed || 0), 0) / totalLoggedDays
  );
  const avgProtein = Number(
    (visibleLogs.reduce((acc, l) => acc + (l.proteinConsumed || 0), 0) / totalLoggedDays).toFixed(1)
  );
  const avgSpending = Math.round(
    visibleLogs.reduce((acc, l) => acc + (l.foodSpent || 0), 0) / totalLoggedDays
  );

  const weightStart = visibleLogs[0]?.weightKg || profile?.weightKg || 65;
  const weightEnd = visibleLogs[visibleLogs.length - 1]?.weightKg || profile?.weightKg || 65;
  const weightDelta = Number((weightEnd - weightStart).toFixed(1));

  const [appliedAdjustments, setAppliedAdjustments] = useState<string[]>([]);
  const [adjustmentFeedback, setAdjustmentFeedback] = useState<string>('');

  const smartAdjustments =
    user && profile && plan ? detectSmartAdjustments(logs, profile, plan) : [];

  const handleApplyAdjustment = async (adj: any) => {
    if (!profile || !plan) return;
    if (adj.type === 'breakfast_time') {
      const updatedMeals = plan.meals.map((m) => (m.id === 'm1' ? { ...m, time: '10:00' } : m));
      const updatedRoutine = plan.dailyRoutine.map((r) =>
        r.id === 'r-bfast' ? { ...r, time: '10:00' } : r
      );
      await updatePlan({ meals: updatedMeals, dailyRoutine: updatedRoutine });
      setAdjustmentFeedback('First meal shifted to 10:00 AM in your Diet and Routine.');
    } else if (adj.type === 'workout_time') {
      const newPreferred = adj.proposedChanges.newValue;
      await updateProfile({ ...profile, preferredWorkoutTime: newPreferred });
      setAdjustmentFeedback(
        `Preferred workout schedule updated to ${String(newPreferred).toUpperCase()}.`
      );
    } else if (adj.type === 'budget_reduction') {
      const dailyBudget =
        profile.calculatedMetrics?.targetDailyBudget || profile.budgetAmount || 150;
      const analysis = analyzeBudget(plan.meals, dailyBudget, user?.customPrices);
      let updatedMeals = plan.meals;
      analysis.suggestions.forEach((sug) => {
        updatedMeals = applyCheaperAlternative(
          updatedMeals,
          sug.mealId,
          sug.originalFoodId,
          sug.alternativeFoodId,
          user?.customPrices
        );
      });
      await updatePlan({ meals: updatedMeals });
      setAdjustmentFeedback(
        analysis.suggestions.length > 0
          ? `Applied ${analysis.suggestions.length} budget-saving protein swap(s) to your daily meals.`
          : 'Your current meal plan is already optimized for your daily budget.'
      );
    } else if (adj.type === 'hydration_boost') {
      const baseNotifs = user?.notificationSettings || {
        enabled: true,
        breakfastReminder: true,
        breakfastTime: '07:15',
        lunchReminder: true,
        lunchTime: '12:45',
        dinnerReminder: true,
        dinnerTime: '20:00',
        snackReminder: true,
        workoutReminder: true,
        workoutTime: '17:45',
        waterReminder: true,
        checkInReminder: true,
        checkInTime: '21:30',
        sleepReminder: true,
        sleepTime: '22:15',
        weeklyProgress: true,
      };
      await updateNotificationSettings({ ...baseNotifs, enabled: true, waterReminder: true });
      setAdjustmentFeedback('Regular hydration reminders enabled in your Preferences.');
    }
    setAppliedAdjustments((prev) => (prev.includes(adj.id) ? prev : [...prev, adj.id]));
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in text-[#E8F5EE]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#6EE7B7]/20">
        <div className="space-y-2">
          <p className="kicker-label text-[#67E8F9] tabular-nums">
            Tracking History · <span className="text-[#BEF264]">{logs.length}</span> Days Logged
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.08]">
            <span className="font-bold text-white">Progress </span>
            <span className="font-normal text-[#A7F3D0]">&amp; Adherence </span>
            <span className="font-bold text-gradient-aqua">Analytics</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#E8F5EE]">
            Trends across weight, protein intake, workout consistency, and daily grocery spending.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-[#041D15]/60 backdrop-blur-sm p-1 rounded-lg border border-[#6EE7B7]/22 self-start">
          <button
            type="button"
            onClick={() => setTimeRange('7')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
              timeRange === '7'
                ? 'bg-[#15803D] text-white shadow-sm'
                : 'text-[#C7E8D5] hover:text-white'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setTimeRange('30')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
              timeRange === '30'
                ? 'bg-[#15803D] text-white shadow-sm'
                : 'text-[#C7E8D5] hover:text-white'
            }`}
          >
            Last 30 Days
          </button>
        </div>
      </div>

      {/* Quick Daily Logger Strip */}
      <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="font-display text-xs font-semibold text-[#5EEAD4] capitalize block">
              Profile Targets ({profile?.goal?.replace('_', ' ') || 'Fitness'})
            </span>
            <p className="text-xs text-[#C7E8D5] mt-0.5 tabular-nums">
              Target:{' '}
              <strong className="font-display text-white">
                {profile?.calculatedMetrics?.targetCalories || 2000} kcal
              </strong>{' '}
              ·{' '}
              <strong className="font-display text-[#34D399]">
                {profile?.calculatedMetrics?.targetProteinGrams || 90}g protein
              </strong>{' '}
              ·{' '}
              <strong className="font-display text-[#A7F3D0]">
                {currency}
                {profile?.calculatedMetrics?.targetDailyBudget || profile?.budgetAmount || 150}/day
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCheckInModalOpen(true)}
            className="self-start md:self-auto px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
          >
            Log Full Daily Check-In
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#6EE7B7]/18 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[#C7E8D5] font-medium">Today&apos;s Weight (kg):</span>
            <input
              type="number"
              step="0.1"
              min="25"
              max="250"
              value={quickWeight}
              onChange={(e) => setQuickWeight(e.target.value)}
              className="w-20 px-2.5 py-1.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold text-white tabular-nums focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
            />
            <button
              type="button"
              onClick={async () => {
                const w = Number(quickWeight);
                if (!w || w < 25 || w > 250) return;
                await saveTodayLog({ weightKg: w });
                setQuickSavedMsg('Weight updated');
                setTimeout(() => setQuickSavedMsg(''), 1800);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#E8F5EE] font-semibold border border-[#6EE7B7]/28 transition cursor-pointer"
            >
              Update
            </button>
          </div>

          <button
            type="button"
            onClick={async () => {
              await saveTodayLog({ waterIntakeMl: (todayLog.waterIntakeMl || 0) + 250 });
              setQuickSavedMsg('+250ml water logged');
              setTimeout(() => setQuickSavedMsg(''), 1800);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#5EEAD4] font-semibold border border-[#6EE7B7]/28 transition tabular-nums cursor-pointer"
          >
            +250ml Water ({todayLog.waterIntakeMl || 0}ml)
          </button>

          <button
            type="button"
            onClick={async () => {
              await saveTodayLog({ workoutCompleted: !todayLog.workoutCompleted });
              setQuickSavedMsg(
                !todayLog.workoutCompleted ? 'Workout marked complete' : 'Workout status updated'
              );
              setTimeout(() => setQuickSavedMsg(''), 1800);
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold border transition cursor-pointer ${
              todayLog.workoutCompleted
                ? 'bg-[#15803D] text-white border-[#4ADE80]/40 shadow-[0_2px_8px_rgba(2,18,12,0.28)]'
                : 'bg-[#083324]/60 text-[#E8F5EE] border-[#6EE7B7]/28 hover:bg-[#0C4430]/75'
            }`}
          >
            {todayLog.workoutCompleted ? 'Workout Completed Today' : 'Mark Workout Done'}
          </button>

          {quickSavedMsg && <span className="text-[#34D399] font-semibold">{quickSavedMsg}</span>}
        </div>
      </div>

      {/* Weekly Summary Band with Editorial Still-Life Photography */}
      <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 space-y-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-xl text-white">
              Weekly Progress <span className="text-gradient-mint">Summary</span>
            </h3>
            <span className="stat-value text-xs sm:text-sm font-extrabold text-[#BEF264]">
              Adherence {Math.round((completedWorkouts / (profile?.workoutDaysPerWeek || 4)) * 100)}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18 border border-[#6EE7B7]/20 rounded-xl bg-[#083022]/52 backdrop-blur-sm">
            <div className="p-4 space-y-0.5">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Workouts</span>
              <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#34D399]">
                {completedWorkouts}
                <span className="text-xs text-[#C7E8D5] font-normal">
                  {' '}
                  / {profile?.workoutDaysPerWeek || 4}
                </span>
              </span>
            </div>
            <div className="p-4 space-y-0.5">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Avg. Protein</span>
              <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#A7F3D0]">
                {avgProtein}g
              </span>
            </div>
            <div className="p-4 space-y-0.5">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Avg. Spending</span>
              <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#BEF264]">
                {currency}{avgSpending}
              </span>
            </div>
            <div className="p-4 space-y-0.5">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Weight Delta</span>
              <span className="stat-value text-3xl sm:text-4xl font-extrabold text-[#67E8F9]">
                {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
              </span>
            </div>
          </div>

          <p className="text-xs text-[#C7E8D5] leading-relaxed">
            <strong className="text-[#A7F3D0]">Observation:</strong> Daily weight naturally shifts by 1–2 kg with hydration and sodium. Multi-week consistency against your{' '}
            <span className="font-semibold text-white">{currency}{profile?.calculatedMetrics?.targetDailyBudget || 150}/day</span> plan drives measurable change.
          </p>
        </div>

        <div className="lg:col-span-4 min-h-[200px] bg-[#083022]/50 border-t lg:border-t-0 lg:border-l border-[#6EE7B7]/20">
          <img
            src={ASSETS.fitBody3D}
            alt="Hydration and whole food preparation"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Smart Adjustments */}
      {smartAdjustments.length > 0 && (
        <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#6EE7B7]/18 bg-[#083022]/55 flex items-center gap-2 font-display text-xs font-bold text-white">
            <Zap className="w-4 h-4 text-[#34D399]" />
            <span>Smart Recommendations <span className="text-[#A7F3D0] font-semibold">Based on Your Logged Habits</span></span>
          </div>

          <div className="divide-y divide-[#6EE7B7]/16">
            {smartAdjustments.map((adj) => {
              const isApplied = appliedAdjustments.includes(adj.id);
              return (
                <div
                  key={adj.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <h4 className="font-display font-semibold text-white text-sm">{adj.title}</h4>
                    <p className="text-[#C7E8D5]">{adj.message}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApplyAdjustment(adj)}
                    disabled={isApplied}
                    className={`self-start sm:self-auto px-4 py-2 font-semibold rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer ${
                      isApplied
                        ? 'bg-[#083022]/65 text-[#34D399] cursor-default border border-[#6EE7B7]/28'
                        : 'bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)]'
                    }`}
                  >
                    {isApplied ? 'Applied' : adj.actionText}
                  </button>
                </div>
              );
            })}
          </div>

          {adjustmentFeedback && (
            <div className="px-5 py-3 bg-[#083022]/65 border-t border-[#6EE7B7]/20 text-xs text-[#E8F5EE] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#34D399]" />
              <span>{adjustmentFeedback}</span>
            </div>
          )}
        </div>
      )}

      {/* Interactive Bar Chart Canvas */}
      <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-6 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-[#6EE7B7]/18 overflow-x-auto">
          {[
            { id: 'weight', label: 'Weight Trend', icon: TrendingDown },
            { id: 'calories', label: 'Calories', icon: Flame },
            { id: 'protein', label: 'Protein Intake', icon: Dumbbell },
            { id: 'spending', label: 'Food Spending', icon: Wallet },
            { id: 'water', label: 'Hydration', icon: Droplets },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeChart === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveChart(tab.id as any)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-display text-xs font-semibold transition shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_8px_rgba(2,18,12,0.28)]'
                    : 'text-[#C7E8D5] hover:text-white hover:bg-[#083022]/55'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          <div className="h-56 flex items-end gap-2 sm:gap-4 pt-4 border-b border-[#6EE7B7]/22 pb-2">
            {visibleLogs.map((log) => {
              let value = 0;
              let maxValue = 100;
              let displaySuffix = '';

              if (activeChart === 'weight') {
                value = log.weightKg || 65;
                maxValue = 100;
                displaySuffix = ' kg';
              } else if (activeChart === 'calories') {
                value = log.caloriesConsumed || 0;
                maxValue = 3000;
                displaySuffix = ' kcal';
              } else if (activeChart === 'protein') {
                value = log.proteinConsumed || 0;
                maxValue = 120;
                displaySuffix = 'g';
              } else if (activeChart === 'spending') {
                value = log.foodSpent || 0;
                maxValue = (profile?.budgetAmount || 150) * 1.5;
                displaySuffix = currency;
              } else if (activeChart === 'water') {
                value = log.waterIntakeMl || 0;
                maxValue = 3500;
                displaySuffix = ' ml';
              }

              const heightPercent = Math.min(100, Math.max(15, (value / maxValue) * 100));

              return (
                <div
                  key={log.date}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition text-[11px] font-bold bg-[#0D4A35] text-white border border-[#4ADE80]/40 px-2 py-0.5 rounded pointer-events-none mb-1 stat-value shadow-sm">
                    {value}
                    {displaySuffix}
                  </div>

                  <div
                    className="w-full max-w-[40px] bg-[#34D399] group-hover:bg-[#6EE7B7] rounded-t-md transition-all duration-300 shadow-[0_2px_10px_rgba(52,211,153,0.22)]"
                    style={{ height: `${heightPercent}%` }}
                  />

                  <span className="text-[11px] font-medium text-[#C7E8D5] mt-1">
                    {new Date(`${log.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' })}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-[#C7E8D5]">
            <span>Trend timeline ({visibleLogs.length} days)</span>
            <span className="stat-value font-bold text-[#A7F3D0]">
              {activeChart === 'weight' && `Current: ${weightEnd} kg`}
              {activeChart === 'calories' && `Avg: ${avgCalories} kcal/day`}
              {activeChart === 'protein' && `Avg: ${avgProtein} g/day`}
              {activeChart === 'spending' && `Avg: ${currency}${avgSpending}/day`}
              {activeChart === 'water' && `Target: 2.5 L/day`}
            </span>
          </div>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="px-5 py-4 bg-[#083022]/52 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/22 text-xs text-[#C7E8D5] flex items-start gap-3">
        <Shield className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white font-semibold">Privacy &amp; Data Transparency:</strong> FitBudget
          tracks only the weight, meal, workout, hydration, and spending records you log to render
          personal progress charts and budget guidance.
        </p>
      </div>
    </div>
  );
};
