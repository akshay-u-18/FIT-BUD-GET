import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Scale, Zap, Dumbbell, Droplets, Moon, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DailyCheckInModal: React.FC = () => {
  const { isCheckInModalOpen, setIsCheckInModalOpen, todayLog, saveTodayLog, user } = useApp();

  const [weight, setWeight] = useState<number>(todayLog.weightKg || user?.profile?.weightKg || 65);
  const [energy, setEnergy] = useState<number>(todayLog.energyLevel || 4);
  const [workoutCompleted, setWorkoutCompleted] = useState<boolean>(todayLog.workoutCompleted || false);
  const [waterMl, setWaterMl] = useState<number>(todayLog.waterIntakeMl || 2000);
  const [sleepHours, setSleepHours] = useState<number>(todayLog.sleepHours || 7.5);
  const [notes, setNotes] = useState<string>(todayLog.notes || '');
  const [mealsCompleted, setMealsCompleted] = useState<string[]>(todayLog.mealsCompleted || ['m1', 'm2', 'm3']);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (isCheckInModalOpen) {
      setWeight(todayLog.weightKg || user?.profile?.weightKg || 65);
      setEnergy(todayLog.energyLevel || 4);
      setWorkoutCompleted(todayLog.workoutCompleted || false);
      setWaterMl(todayLog.waterIntakeMl || 2000);
      setSleepHours(todayLog.sleepHours || 7.5);
      setNotes(todayLog.notes || '');
      setMealsCompleted(todayLog.mealsCompleted || ['m1', 'm2', 'm3']);
      setSaveError(null);
    }
  }, [isCheckInModalOpen, todayLog, user?.profile?.weightKg]);

  if (!isCheckInModalOpen) return null;

  const mealOptions = [
    { id: 'm1', label: 'Breakfast' },
    { id: 'm2', label: 'Mid-Morning Snack' },
    { id: 'm3', label: 'Lunch' },
    { id: 'm4', label: 'Evening Snack' },
    { id: 'm5', label: 'Dinner' },
  ];

  const toggleMeal = (id: string) => {
    setMealsCompleted((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const plannedMeals = user?.plan?.meals || [];
      let totalCal = 0;
      let totalProt = 0;
      let totalCost = 0;

      plannedMeals.forEach((m) => {
        if (mealsCompleted.includes(m.id)) {
          totalCal += m.totalCalories;
          totalProt += m.totalProtein;
          totalCost += m.totalCost;
        }
      });

      await saveTodayLog({
        weightKg: Number(weight),
        energyLevel: energy,
        workoutCompleted,
        waterIntakeMl: waterMl,
        sleepHours: Number(sleepHours),
        mealsCompleted,
        caloriesConsumed: totalCal,
        proteinConsumed: Number(totalProt.toFixed(1)),
        foodSpent: totalCost,
        notes,
      });

      setIsCheckInModalOpen(false);
    } catch (e) {
      console.error('Failed to save log:', e);
      setSaveError('Could not save your daily check-in right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in text-[#E8F5EE]">
      <div className="relative w-full max-w-lg bg-[#052218]/86 backdrop-blur-xl rounded-2xl shadow-[0_24px_56px_rgba(2,14,10,0.52)] border border-[#6EE7B7]/25 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#083022]/60 border-b border-[#6EE7B7]/18">
          <div>
            <h3 className="font-display font-bold text-base leading-tight text-white">
              Daily <span className="text-[#A7F3D0]">Check-In</span>
            </h3>
            <p className="text-xs text-[#C7E8D5] mt-0.5">
              How was your day? Quick 30-second wellness log.
            </p>
          </div>
          <button
            onClick={() => setIsCheckInModalOpen(false)}
            aria-label="Close Daily Check-In modal"
            className="p-1.5 text-[#C7E8D5] hover:text-white rounded-lg hover:bg-[#083324]/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-sm text-[#E8F5EE]">
          {/* Weight */}
          <div>
            <label className="flex items-center gap-2 font-semibold text-[#F2FBF6] mb-1.5 text-xs">
              <Scale className="w-4 h-4 text-[#6EE7B7]" />
              <span>Morning Weight (kg)</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                step="0.1"
                min="30"
                max="250"
                value={weight}
                onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                className="w-32 px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg focus:border-[#52E09C] focus:bg-[#041D15]/88 font-semibold tabular-nums text-[#F2FBF6] focus:outline-none"
              />
              <span className="text-xs text-[#A7D7BE]">kg (Recorded for weight trend)</span>
            </div>
          </div>

          {/* Energy Level */}
          <div>
            <label className="flex items-center gap-2 font-semibold text-[#F2FBF6] mb-1.5 text-xs">
              <Zap className="w-4 h-4 text-[#6EE7B7]" />
              <span>Energy &amp; Motivation Level</span>
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { val: 1, label: 'Exhausted' },
                { val: 2, label: 'Low' },
                { val: 3, label: 'Normal' },
                { val: 4, label: 'Great' },
                { val: 5, label: 'Peak' },
              ].map((item) => (
                <button
                  type="button"
                  key={item.val}
                  onClick={() => setEnergy(item.val)}
                  className={`py-2.5 px-2 rounded-lg border text-center transition flex flex-col items-center gap-0.5 ${
                    energy === item.val
                      ? 'bg-[#15803D] text-white border-[#4ADE80]/60 font-bold shadow-[0_4px_14px_rgba(2,18,12,0.3)]'
                      : 'border-[#6EE7B7]/20 bg-[#041D15]/48 hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40 text-[#C8E8D7]'
                  }`}
                >
                  <span className="stat-value text-sm font-bold">{item.val}/5</span>
                  <span className="text-[11px] leading-tight font-medium">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Workout Completed? */}
          <div>
            <label className="flex items-center gap-2 font-semibold text-[#F2FBF6] mb-1.5 text-xs">
              <Dumbbell className="w-4 h-4 text-[#6EE7B7]" />
              <span>Did you finish today&apos;s workout?</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWorkoutCompleted(true)}
                className={`py-2.5 px-4 rounded-lg border font-semibold flex items-center justify-center gap-2 transition text-xs ${
                  workoutCompleted
                    ? 'bg-[#15803D] text-white border-[#4ADE80]/60 shadow-[0_4px_14px_rgba(2,18,12,0.3)]'
                    : 'border-[#6EE7B7]/20 bg-[#041D15]/48 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>Yes, Completed</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkoutCompleted(false)}
                className={`py-2.5 px-4 rounded-lg border font-semibold flex items-center justify-center gap-2 transition text-xs ${
                  !workoutCompleted
                    ? 'bg-[#0D4A35]/65 text-[#F2FBF6] border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25'
                    : 'border-[#6EE7B7]/20 bg-[#041D15]/48 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                }`}
              >
                <span>Rest Day / Skipped</span>
              </button>
            </div>
          </div>

          {/* Meals Completed */}
          <div>
            <label className="flex items-center justify-between font-semibold text-[#F2FBF6] mb-1.5 text-xs">
              <span>Meals Adhered to Today:</span>
              <span className="text-xs font-normal text-[#A7D7BE] tabular-nums">
                {mealsCompleted.length} of 5 completed
              </span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {mealOptions.map((m) => {
                const checked = mealsCompleted.includes(m.id);
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => toggleMeal(m.id)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 transition text-left ${
                      checked
                        ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                        : 'border-[#6EE7B7]/20 bg-[#041D15]/48 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        checked ? 'bg-[#15803D] border-[#4ADE80]/60 text-white' : 'border-[#6EE7B7]/40 bg-[#041D15]/60'
                      }`}
                    >
                      {checked && <CheckCircle className="w-3 h-3" />}
                    </div>
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Water & Sleep Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 font-semibold text-[#F2FBF6] text-xs mb-1">
                <Droplets className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>Water (ml)</span>
              </label>
              <input
                type="number"
                step="250"
                min="0"
                max="8000"
                value={waterMl}
                onChange={(e) => setWaterMl(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-[#F2FBF6] text-sm focus:border-[#52E09C] focus:bg-[#041D15]/88 focus:outline-none"
              />
              <p className="text-[11px] text-[#A7D7BE] mt-1 tabular-nums">
                ~{Math.round(waterMl / 250)} standard glasses
              </p>
            </div>

            <div>
              <label className="flex items-center gap-1.5 font-semibold text-[#F2FBF6] text-xs mb-1">
                <Moon className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>Sleep (hours)</span>
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="16"
                value={sleepHours}
                onChange={(e) => setSleepHours(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-[#F2FBF6] text-sm focus:border-[#52E09C] focus:bg-[#041D15]/88 focus:outline-none"
              />
              <p className="text-[11px] text-[#A7D7BE] mt-1">Target: 7–8 hrs</p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="flex items-center gap-1.5 font-semibold text-[#F2FBF6] text-xs mb-1">
              <FileText className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span>Notes / Reflections (optional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Felt great energy during push-ups, stayed strictly within daily budget!"
              className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:border-[#52E09C] focus:bg-[#041D15]/88 focus:outline-none"
            />
          </div>

          {saveError && (
            <div className="p-3 bg-rose-950/60 border border-rose-400/35 rounded-lg text-xs text-rose-200 font-semibold">
              {saveError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#083022]/60 border-t border-[#6EE7B7]/18 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIsCheckInModalOpen(false)}
            className="px-4 py-2 text-[#A7D7BE] hover:text-[#F2FBF6] text-xs font-semibold rounded-lg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition flex items-center gap-2 shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Check-In'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
