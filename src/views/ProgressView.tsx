import React, { useState } from 'react';
import {
  LineChart,
  TrendingDown,
  TrendingUp,
  Award,
  Calendar,
  Wallet,
  Dumbbell,
  Droplets,
  Flame,
  CheckCircle2,
  Sparkles,
  Zap,
  Shield,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectSmartAdjustments } from '../utils/smartAdjustments';
import { analyzeBudget, applyCheaperAlternative } from '../utils/budgetOptimizer';
import { ASSETS } from '../assets/images';

export const ProgressView: React.FC = () => {
  const { user, todayLog, saveTodayLog, setIsCheckInModalOpen, updatePlan, updateProfile, updateNotificationSettings, currency } = useApp();

  const logs = user?.logs || [];
  const profile = user?.profile;
  const plan = user?.plan;

  const [quickWeight, setQuickWeight] = useState<string>(String(todayLog.weightKg || profile?.weightKg || 65));
  const [quickSavedMsg, setQuickSavedMsg] = useState<string>('');

  React.useEffect(() => {
    setQuickWeight(String(todayLog.weightKg || profile?.weightKg || 65));
  }, [todayLog.weightKg, profile?.weightKg]);

  const [timeRange, setTimeRange] = useState<'7' | '30'>('7');
  const [activeChart, setActiveChart] = useState<'weight' | 'calories' | 'protein' | 'spending' | 'water'>('weight');

  const daysCount = parseInt(timeRange, 10);
  const visibleLogs = logs.slice(-daysCount);

  const totalLoggedDays = visibleLogs.length || 1;
  const completedWorkouts = visibleLogs.filter((l) => l.workoutCompleted).length;
  const avgCalories = Math.round(visibleLogs.reduce((acc, l) => acc + (l.caloriesConsumed || 0), 0) / totalLoggedDays);
  const avgProtein = Number(
    (visibleLogs.reduce((acc, l) => acc + (l.proteinConsumed || 0), 0) / totalLoggedDays).toFixed(1)
  );
  const avgSpending = Math.round(visibleLogs.reduce((acc, l) => acc + (l.foodSpent || 0), 0) / totalLoggedDays);

  const weightStart = visibleLogs[0]?.weightKg || profile?.weightKg || 65;
  const weightEnd = visibleLogs[visibleLogs.length - 1]?.weightKg || profile?.weightKg || 65;
  const weightDelta = Number((weightEnd - weightStart).toFixed(1));

  const [appliedAdjustments, setAppliedAdjustments] = useState<string[]>([]);
  const [adjustmentFeedback, setAdjustmentFeedback] = useState<string>('');

  const smartAdjustments = user && profile && plan ? detectSmartAdjustments(logs, profile, plan) : [];

  const handleApplyAdjustment = async (adj: any) => {
    if (!profile || !plan) return;
    if (adj.type === 'breakfast_time') {
      const updatedMeals = plan.meals.map((m) => (m.id === 'm1' ? { ...m, time: '10:00' } : m));
      const updatedRoutine = plan.dailyRoutine.map((r) => (r.id === 'r-bfast' ? { ...r, time: '10:00' } : r));
      await updatePlan({ meals: updatedMeals, dailyRoutine: updatedRoutine });
      setAdjustmentFeedback('First meal shifted to 10:00 AM in your Diet and Routine.');
    } else if (adj.type === 'workout_time') {
      const newPreferred = adj.proposedChanges.newValue;
      await updateProfile({ ...profile, preferredWorkoutTime: newPreferred });
      setAdjustmentFeedback(`Preferred workout schedule updated to ${String(newPreferred).toUpperCase()}.`);
    } else if (adj.type === 'budget_reduction') {
      const dailyBudget = profile.calculatedMetrics?.targetDailyBudget || profile.budgetAmount || 150;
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
    <div className="space-y-6 pb-12 animate-fade-in text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2 font-manrope">
            <span>Progress & Adherence Analytics</span>
            <span className="text-xs font-bold px-2.5 py-0.5 bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 rounded-lg font-mono tabular-nums">
              {logs.length} Days Logged
            </span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-light">
            Tracking trends for weight, protein intake, workout consistency, and budget discipline.
          </p>
        </div>

        {/* Range Selector */}
        <div className="flex items-center gap-1 bg-[#0a1511] p-1 rounded-2xl border border-white/10">
          <button
            onClick={() => setTimeRange('7')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition font-manrope ${
              timeRange === '7' ? 'bg-[#a4ff78] text-[#07100d] shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => setTimeRange('30')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition font-manrope ${
              timeRange === '30' ? 'bg-[#a4ff78] text-[#07100d] shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Last 30 Days
          </button>
        </div>
      </div>

      {/* Connected Profile Targets & Quick Progress Updater */}
      <div className="bg-[#0a1511]/90 rounded-3xl p-5 border border-[#a4ff78]/25 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-[#a4ff78] uppercase tracking-wider font-mono block">
              Profile Targets ({profile?.goal?.replace('_', ' ') || 'Fitness'})
            </span>
            <p className="text-xs text-zinc-300 mt-0.5 tabular-nums">
              Target: <strong className="text-white">{profile?.calculatedMetrics?.targetCalories || 2000} kcal</strong> ·{' '}
              <strong className="text-[#a4ff78]">{profile?.calculatedMetrics?.targetProteinGrams || 90}g protein</strong> ·{' '}
              <strong className="text-amber-300">{currency}{profile?.calculatedMetrics?.targetDailyBudget || profile?.budgetAmount || 150}/day</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCheckInModalOpen(true)}
            className="self-start md:self-auto px-4 py-2 rounded-xl bg-[#a4ff78] hover:bg-[#8def5c] text-[#07100d] text-xs font-black transition active:scale-95"
          >
            Log Full Daily Check-In
          </button>
        </div>

        {/* Inline Quick Log Controls */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-zinc-400 font-semibold">Today&apos;s Weight (kg):</span>
            <input
              type="number"
              step="0.1"
              min="25"
              max="250"
              value={quickWeight}
              onChange={(e) => setQuickWeight(e.target.value)}
              className="w-20 px-2.5 py-1.5 bg-black/60 border border-white/15 rounded-xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78] tabular-nums"
            />
            <button
              type="button"
              onClick={async () => {
                const w = Number(quickWeight);
                if (!w || w < 25 || w > 250) return;
                await saveTodayLog({ weightKg: w });
                setQuickSavedMsg('Weight updated!');
                setTimeout(() => setQuickSavedMsg(''), 1800);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold border border-white/10 transition"
            >
              Update
            </button>
          </div>

          <button
            type="button"
            onClick={async () => {
              await saveTodayLog({ waterIntakeMl: (todayLog.waterIntakeMl || 0) + 250 });
              setQuickSavedMsg('+250ml water logged!');
              setTimeout(() => setQuickSavedMsg(''), 1800);
            }}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-[#c5ffd8] font-bold border border-white/10 transition tabular-nums"
          >
            +250ml Water ({todayLog.waterIntakeMl || 0}ml)
          </button>

          <button
            type="button"
            onClick={async () => {
              await saveTodayLog({ workoutCompleted: !todayLog.workoutCompleted });
              setQuickSavedMsg(!todayLog.workoutCompleted ? 'Workout marked complete!' : 'Workout status updated');
              setTimeout(() => setQuickSavedMsg(''), 1800);
            }}
            className={`px-3 py-1.5 rounded-xl font-bold border transition ${
              todayLog.workoutCompleted
                ? 'bg-[#a4ff78]/20 text-[#a4ff78] border-[#a4ff78]/40'
                : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10'
            }`}
          >
            {todayLog.workoutCompleted ? '✓ Workout Completed Today' : 'Mark Workout Done'}
          </button>

          {quickSavedMsg && <span className="text-[#a4ff78] font-bold">{quickSavedMsg}</span>}
        </div>
      </div>

      {/* Weekly Report Card with 3D Fit Body Showcase */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-zinc-900/90 via-[#0a1511] to-[#07100d] text-white p-6 sm:p-8 shadow-2xl border border-white/10 space-y-4">
        <div className="absolute right-0 top-0 bottom-0 w-full md:w-1/3 opacity-15 md:opacity-30 pointer-events-none overflow-hidden">
          <img
            src={ASSETS.fitBody3D}
            alt="Fit Body Art"
            className="w-full h-full object-cover object-center filter saturate-150"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07100d] via-[#07100d]/80 to-transparent" />
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#a4ff78]" />
            <h3 className="font-extrabold text-base tracking-tight text-white font-manrope">Your Weekly Progress Report</h3>
          </div>
          <span className="text-[11px] font-bold text-[#a4ff78] bg-[#a4ff78]/15 border border-[#a4ff78]/30 px-2.5 py-1 rounded-full font-mono tabular-nums">
            Adherence: {Math.round((completedWorkouts / (profile?.workoutDaysPerWeek || 4)) * 100)}%
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10">
            <span className="text-[10px] text-zinc-500 block font-mono">Workouts Finished</span>
            <span className="text-2xl font-black text-[#a4ff78] font-manrope tabular-nums">
              {completedWorkouts} <span className="text-xs text-zinc-500 font-normal">/ {profile?.workoutDaysPerWeek || 4}</span>
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10">
            <span className="text-[10px] text-zinc-500 block font-mono">Avg. Protein Intake</span>
            <span className="text-2xl font-black text-white font-manrope tabular-nums">
              {avgProtein}g <span className="text-xs text-zinc-500 font-normal">/ day</span>
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10">
            <span className="text-[10px] text-zinc-500 block font-mono">Avg. Food Spending</span>
            <span className="text-2xl font-black text-white font-manrope tabular-nums">
              {currency}{avgSpending} <span className="text-xs text-zinc-500 font-normal">/ day</span>
            </span>
          </div>

          <div className="p-3.5 bg-black/50 rounded-2xl border border-white/10">
            <span className="text-[10px] text-zinc-500 block font-mono">Weight Change</span>
            <div className="flex items-center justify-center gap-1 font-manrope tabular-nums">
              <span className="text-2xl font-black text-white">
                {weightDelta > 0 ? `+${weightDelta}` : weightDelta}
              </span>
              <span className="text-xs text-zinc-500 font-normal">kg</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-zinc-300 leading-relaxed bg-black/50 p-3.5 rounded-2xl border border-white/10 font-light">
          <strong>Observation:</strong> You&apos;ve maintained steady protein and stayed close to your daily food budget ({currency}{profile?.calculatedMetrics?.targetDailyBudget || 150}). Remember that daily weight fluctuates by 1–2 kg due to water retention and sodium. Consistency over weeks is what creates lasting progress.
        </p>
      </div>

      {/* Smart Adjustments Section */}
      {smartAdjustments.length > 0 && (
        <div className="bg-[#0a1511]/90 rounded-3xl p-6 border border-[#a4ff78]/25 space-y-4">
          <div className="flex items-center gap-2 text-[#a4ff78] font-extrabold text-sm font-manrope">
            <Zap className="w-4 h-4 text-[#a4ff78]" />
            <span>Smart Recommendations Based on Your Logged Habits</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {smartAdjustments.map((adj) => {
              const isApplied = appliedAdjustments.includes(adj.id);
              return (
                <div
                  key={adj.id}
                  className="p-4 bg-black/50 rounded-2xl border border-white/10 shadow-md flex flex-col justify-between space-y-3 text-xs"
                >
                  <div>
                    <h4 className="font-bold text-white text-sm font-manrope">{adj.title}</h4>
                    <p className="text-xs text-zinc-300 mt-1">{adj.message}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-[11px] text-emerald-400 font-medium">Always asks before changing</span>
                    <button
                      onClick={() => handleApplyAdjustment(adj)}
                      disabled={isApplied}
                      className={`px-3.5 py-1.5 font-extrabold rounded-xl transition active:scale-95 shadow-md ${
                        isApplied
                          ? 'bg-emerald-500/20 text-[#c5ffd8] border border-emerald-500/40 cursor-default shadow-none'
                          : 'bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] shadow-[#a4ff78]/20'
                      }`}
                    >
                      {isApplied ? 'Applied ✓' : adj.actionText}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {adjustmentFeedback && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-[#c5ffd8] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#a4ff78]" />
              <span>{adjustmentFeedback}</span>
            </div>
          )}
        </div>
      )}

      {/* Charts Area */}
      <div className="bg-[#0a1511]/90 rounded-3xl p-6 sm:p-8 border border-white/10 shadow-md space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 overflow-x-auto gap-2">
          <div className="flex items-center gap-2">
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
                  onClick={() => setActiveChart(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
                    isActive
                      ? 'bg-[#a4ff78] text-[#07100d] shadow-md shadow-[#a4ff78]/20'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="h-56 flex items-end gap-2 sm:gap-4 pt-4 border-b border-white/10 pb-2">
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
                <div key={log.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                  <div className="opacity-0 group-hover:opacity-100 transition text-[10px] font-bold bg-[#a4ff78] text-[#07100d] px-2 py-0.5 rounded shadow pointer-events-none mb-1 tabular-nums">
                    {value}{displaySuffix}
                  </div>

                  <div
                    className="w-full max-w-[42px] bg-gradient-to-t from-emerald-500 to-[#a4ff78] rounded-t-xl transition-all duration-300 group-hover:brightness-110 shadow-sm shadow-[#a4ff78]/20"
                    style={{ height: `${heightPercent}%` }}
                  />

                  <span className="text-[10px] font-semibold text-zinc-400 mt-1">
                    {new Date(`${log.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' })}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Trend timeline ({visibleLogs.length} days)</span>
            <span className="font-bold text-white tabular-nums">
              {activeChart === 'weight' && `Current: ${weightEnd} kg`}
              {activeChart === 'calories' && `Avg: ${avgCalories} kcal/day`}
              {activeChart === 'protein' && `Avg: ${avgProtein} g/day`}
              {activeChart === 'spending' && `Avg: ${currency}${avgSpending}/day`}
              {activeChart === 'water' && `Target: 2.5 L/day`}
            </span>
          </div>
        </div>
      </div>

      {/* Privacy Policy Box */}
      <div className="p-5 bg-[#0a1511]/90 rounded-3xl border border-white/10 text-xs text-zinc-400 space-y-2">
        <div className="flex items-center gap-2 font-bold text-white">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span>FitBudget Privacy & User Tracking Transparency</span>
        </div>
        <p className="leading-relaxed">
          FitBudget tracks only the data you choose to log (weight, completed meals, workouts, water, and food expenses) solely to render your personal progress charts and budget optimization suggestions. Your data is stored securely in your private account and is never sold or shared with third-party advertisers.
        </p>
      </div>
    </div>
  );
};
