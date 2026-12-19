import React, { useState } from 'react';
import { X, Wallet, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserProfile } from '../../server/db';

export const EditBudgetModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { user, updateProfile, regenerateAllPlans, currency } = useApp();

  const currentFrequency = user?.profile?.budgetFrequency || 'daily';
  const currentAmount = user?.profile?.budgetAmount || 150;

  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>(currentFrequency);
  const [amount, setAmount] = useState<number>(currentAmount);
  const [isUpdating, setIsUpdating] = useState(false);

  React.useEffect(() => {
    if (isOpen && user?.profile) {
      setFrequency(user.profile.budgetFrequency || 'daily');
      setAmount(user.profile.budgetAmount || 150);
    }
  }, [isOpen, user?.profile]);

  if (!isOpen) return null;

  let dailyEquivalent = amount;
  let weeklyEquivalent = amount * 7;
  let monthlyEquivalent = amount * 30;

  if (frequency === 'weekly') {
    dailyEquivalent = Math.round(amount / 7);
    weeklyEquivalent = amount;
    monthlyEquivalent = Math.round((amount / 7) * 30);
  } else if (frequency === 'monthly') {
    dailyEquivalent = Math.round(amount / 30);
    weeklyEquivalent = Math.round((amount / 30) * 7);
    monthlyEquivalent = amount;
  }

  const handleSaveBudget = async () => {
    if (!user?.profile) return;
    setIsUpdating(true);
    try {
      const updatedProfile: UserProfile = {
        ...user.profile,
        budgetFrequency: frequency,
        budgetAmount: amount,
        calculatedMetrics: {
          ...user.profile.calculatedMetrics!,
          targetDailyBudget: dailyEquivalent,
        },
      };

      if (user.plan?.isCustomized) {
        await updateProfile(updatedProfile);
      } else {
        await regenerateAllPlans(updatedProfile);
      }
      onClose();
    } catch (e) {
      console.error('Failed to update budget:', e);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in text-[#E8F5EE]">
      <div className="relative w-full max-w-md bg-[#052218]/86 backdrop-blur-xl rounded-2xl shadow-[0_24px_56px_rgba(2,14,10,0.52)] border border-[#6EE7B7]/25 p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#6EE7B7]/18">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#083022]/75 text-[#34D399] border border-[#6EE7B7]/25 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white">
                Update <span className="text-[#A7F3D0]">Food Budget</span>
              </h3>
              <p className="text-xs text-[#C7E8D5]">Set your custom food spending ceiling</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close budget modal"
            className="p-1.5 text-[#C7E8D5] hover:text-white rounded-lg hover:bg-[#083324]/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Frequency Tabs */}
        <div>
          <label className="block text-xs font-semibold text-[#F2FBF6] mb-2">Budget Timeframe</label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#041D15]/60 rounded-lg border border-[#6EE7B7]/20">
            {(['daily', 'weekly', 'monthly'] as const).map((freq) => (
              <button
                type="button"
                key={freq}
                onClick={() => setFrequency(freq)}
                className={`py-1.5 text-xs font-semibold rounded-md capitalize transition whitespace-nowrap ${
                  frequency === freq
                    ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_10px_rgba(2,18,12,0.3)]'
                    : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
                }`}
              >
                {freq}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Presets for Daily */}
        {frequency === 'daily' && (
          <div>
            <span className="text-xs text-[#A7D7BE] font-medium block mb-1.5">Quick Daily Benchmarks</span>
            <div className="grid grid-cols-4 gap-2">
              {[100, 150, 200, 300].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setAmount(preset)}
                  className={`py-2 rounded-lg text-xs font-semibold border transition tabular-nums whitespace-nowrap ${
                    amount === preset
                      ? 'bg-[#15803D] text-white border-[#4ADE80]/60 shadow-[0_4px_12px_rgba(2,18,12,0.3)]'
                      : 'border-[#6EE7B7]/20 bg-[#041D15]/48 text-[#DCF2E7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                  }`}
                >
                  {currency}{preset}/d
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Custom Input */}
        <div>
          <label className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
            Your {frequency} Food Budget Amount
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-[#6EE7B7] font-semibold text-base">
              {currency}
            </span>
            <input
              type="number"
              min="20"
              max="50000"
              value={amount}
              onChange={(e) => setAmount(parseInt(e.target.value, 10) || 0)}
              className="w-full pl-8 pr-4 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold text-[#F2FBF6] text-lg tabular-nums focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
            />
          </div>
        </div>

        {/* Calculated Breakdown Display */}
        <div className="p-4 bg-[#083022]/52 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/20 space-y-2.5">
          <span className="font-display text-[11px] font-semibold text-[#5EEAD4] block">
            Equivalent Breakdown
          </span>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Daily</span>
              <span className="stat-value font-extrabold text-sm text-[#34D399]">{currency}{dailyEquivalent}</span>
            </div>
            <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Weekly</span>
              <span className="stat-value font-extrabold text-sm text-white">{currency}{weeklyEquivalent}</span>
            </div>
            <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Monthly</span>
              <span className="stat-value font-extrabold text-sm text-[#A7F3D0]">{currency}{monthlyEquivalent}</span>
            </div>
          </div>
          <p className="text-[11px] text-[#C7E8D5] leading-relaxed pt-1">
            FitBudget will re-optimize your 5-meal plan to fit within <strong className="font-display text-white tabular-nums">{currency}{dailyEquivalent}/day</strong> using budget superfood staples.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#A7D7BE] hover:text-[#F2FBF6] transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveBudget}
            disabled={isUpdating}
            className="px-5 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg transition flex items-center gap-1.5 shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isUpdating ? 'Re-optimizing Diet...' : 'Save & Update Plan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
