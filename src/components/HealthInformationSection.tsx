import React, { useState, useEffect } from 'react';
import {
  HeartPulse,
  AlertTriangle,
  ShieldCheck,
  Check,
  Trash2,
  Edit2,
  CheckCircle2,
  Info,
  ChevronDown,
  ChevronUp,
  Lock,
  Sparkles,
  AlertCircle,
  Stethoscope,
} from 'lucide-react';
import { HealthInfo, UserProfile } from '../../server/db';
import { useApp } from '../context/AppContext';

export interface MedicalConditionItem {
  id: string;
  label: string;
  description?: string;
}

export const MEDICAL_CONDITIONS_LIST: MedicalConditionItem[] = [
  { id: 'diabetes_blood_sugar', label: 'Diabetes / blood sugar condition', description: 'Emphasizes low-GI complex carbs, fiber & zero added sugar' },
  { id: 'high_blood_pressure', label: 'High blood pressure', description: 'Low-sodium naturally seasoned whole foods' },
  { id: 'high_cholesterol', label: 'High cholesterol', description: 'Heart-healthy unsaturated fats & high soluble fiber' },
  { id: 'thyroid', label: 'Thyroid condition', description: 'Balanced energy & micronutrient support' },
  { id: 'kidney', label: 'Kidney-related condition', description: 'Moderates protein to safe ~0.8–1.0 g/kg to protect kidneys' },
  { id: 'liver', label: 'Liver-related condition', description: 'Easily digestible wholesome ingredients' },
  { id: 'heart', label: 'Heart-related condition', description: 'Cardioprotective nutrition & fiber' },
  { id: 'cancer', label: 'Cancer or cancer treatment', description: 'Nutrient density for cellular recovery' },
  { id: 'digestive', label: 'Digestive conditions', description: 'Probiotic curd, yellow moong dal & gentle foods' },
  { id: 'other', label: 'Other medical conditions' },
  { id: 'none', label: 'No known medical conditions', description: 'Standard fitness and athletic nutrition' },
];

export interface FoodRestrictionItem {
  id: string;
  label: string;
}

export const FOOD_RESTRICTIONS_LIST: FoodRestrictionItem[] = [
  { id: 'avoid_added_sugar', label: 'Avoid added sugar' },
  { id: 'avoid_specific_foods', label: 'Avoid specific foods' },
  { id: 'low_salt', label: 'Low-salt diet' },
  { id: 'doctor_prescribed', label: 'Doctor-prescribed dietary restrictions' },
  { id: 'food_allergies', label: 'Food allergies' },
  { id: 'food_intolerances', label: 'Food intolerances' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'non_vegetarian', label: 'Non-vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'other_restrictions', label: 'Other dietary restrictions' },
];

interface HealthInformationSectionProps {
  isDemo?: boolean;
}

export const HealthInformationSection: React.FC<HealthInformationSectionProps> = ({ isDemo = false }) => {
  const { user, updateProfile, regenerateDietOnly, todayLog } = useApp();
  const profile = user?.profile;
  const health = profile?.healthInfo;

  // Determine if user has any saved conditions/restrictions
  const hasSavedData = Boolean(
    health &&
      ((health.medicalConditions && health.medicalConditions.length > 0) ||
        (health.foodRestrictions && health.foodRestrictions.length > 0) ||
        Boolean(health.foodsToAvoid?.trim()) ||
        Boolean(health.doctorInstructions?.trim()) ||
        Boolean(health.personallyAvoidedFoods?.trim()) ||
        Boolean(health.allergyDetails?.trim()) ||
        Boolean(health.doctorRestrictionsDetails?.trim()))
  );

  // If user already has saved data, show view mode by default with "Edit Health Details" button;
  // If no saved data yet, display the interactive form directly so the user can immediately use it!
  const [isEditing, setIsEditing] = useState(!hasSavedData);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form states
  const [selectedConditions, setSelectedConditions] = useState<string[]>(
    health?.medicalConditions || []
  );
  const [otherCondition, setOtherCondition] = useState<string>(
    health?.otherMedicalCondition || ''
  );

  const [selectedRestrictions, setSelectedRestrictions] = useState<string[]>(
    health?.foodRestrictions || []
  );
  const [otherRestriction, setOtherRestriction] = useState<string>(
    health?.otherFoodRestrictions || ''
  );

  const [foodsToAvoid, setFoodsToAvoid] = useState<string>(
    health?.foodsToAvoid || health?.personallyAvoidedFoods || ''
  );
  const [doctorInstructions, setDoctorInstructions] = useState<string>(
    health?.doctorInstructions || health?.doctorRestrictionsDetails || ''
  );
  const [additionalHealthInfo, setAdditionalHealthInfo] = useState<string>(
    health?.additionalHealthInfo || ''
  );

  // Sync internal form state when profile updates
  useEffect(() => {
    if (health) {
      setSelectedConditions(health.medicalConditions || []);
      setOtherCondition(health.otherMedicalCondition || '');
      setSelectedRestrictions(health.foodRestrictions || []);
      setOtherRestriction(health.otherFoodRestrictions || '');
      setFoodsToAvoid(health.foodsToAvoid || health.personallyAvoidedFoods || '');
      setDoctorInstructions(health.doctorInstructions || health.doctorRestrictionsDetails || '');
      setAdditionalHealthInfo(health.additionalHealthInfo || '');
    } else {
      setSelectedConditions([]);
      setOtherCondition('');
      setSelectedRestrictions([]);
      setOtherRestriction('');
      setFoodsToAvoid('');
      setDoctorInstructions('');
      setAdditionalHealthInfo('');
      setIsEditing(true);
    }
  }, [health]);

  // Handle Medical Conditions toggle
  const handleToggleCondition = (id: string) => {
    if (id === 'none') {
      setSelectedConditions(['none']);
      return;
    }
    setSelectedConditions((prev) => {
      const withoutNone = prev.filter((c) => c !== 'none');
      if (withoutNone.includes(id)) {
        return withoutNone.filter((c) => c !== id);
      } else {
        return [...withoutNone, id];
      }
    });
  };

  // Handle Food Restrictions toggle
  const handleToggleRestriction = (id: string) => {
    setSelectedRestrictions((prev) => {
      // If toggling dietary preferences (veg / non_veg / vegan), make them mutually exclusive
      if (id === 'vegetarian' || id === 'non_vegetarian' || id === 'vegan') {
        const withoutDiet = prev.filter(
          (r) => r !== 'vegetarian' && r !== 'non_vegetarian' && r !== 'vegan'
        );
        if (prev.includes(id)) {
          return withoutDiet;
        } else {
          return [...withoutDiet, id];
        }
      }

      if (prev.includes(id)) {
        return prev.filter((r) => r !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // Save changes handler
  const handleSaveChanges = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile) return;
    setIsSaving(true);

    try {
      // Build normalized HealthInfo object
      const updatedHealth: HealthInfo = {
        medicalConditions: selectedConditions,
        otherMedicalCondition: selectedConditions.includes('other') ? otherCondition.trim() : undefined,
        foodRestrictions: selectedRestrictions,
        otherFoodRestrictions: selectedRestrictions.includes('other_restrictions') ? otherRestriction.trim() : undefined,
        foodsToAvoid: foodsToAvoid.trim() || undefined,
        doctorInstructions: doctorInstructions.trim() || undefined,
        // Backward-compatible fields
        personallyAvoidedFoods: foodsToAvoid.trim() || undefined,
        doctorRestrictionsDetails: doctorInstructions.trim() || undefined,
        hasDoctorAdvisedRestrictions: Boolean(
          selectedRestrictions.includes('doctor_prescribed') || doctorInstructions.trim()
        ),
        hasFoodAllergies: Boolean(
          selectedRestrictions.includes('food_allergies') || selectedRestrictions.includes('food_intolerances')
        ),
        allergyDetails: foodsToAvoid.trim() || undefined,
        isFollowingPrescribedDiet: Boolean(
          selectedRestrictions.includes('doctor_prescribed') || doctorInstructions.trim()
        ),
        prescribedDietDetails: doctorInstructions.trim() || undefined,
        additionalHealthInfo: additionalHealthInfo.trim() || undefined,
        consentGiven: true,
        updatedAt: new Date().toISOString(),
      };

      // If user toggled a diet preference inside restrictions, sync profile.foodPreference
      let newPreference = profile.foodPreference;
      if (selectedRestrictions.includes('vegan')) newPreference = 'vegan';
      else if (selectedRestrictions.includes('vegetarian')) newPreference = 'vegetarian';
      else if (selectedRestrictions.includes('non_vegetarian')) newPreference = 'non_vegetarian';

      const updatedProfile: UserProfile = {
        ...profile,
        foodPreference: newPreference,
        healthInfo: updatedHealth,
      };

      await updateProfile(updatedProfile);

      // Immediately regenerate the Diet Plan using the updated health info & restrictions
      await regenerateDietOnly(
        todayLog.workoutStatus || 'workout_day',
        todayLog.workoutType,
        todayLog.workoutDuration
      );

      setErrorMsg('');
      setSuccessMsg('Health and dietary restrictions saved! Your Diet Planner has been updated.');
      setIsEditing(false);
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      console.error('Failed to save health information:', err);
      setErrorMsg('Could not save health details right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Clear / Delete health info handler
  const handleConfirmClearHealthDetails = async () => {
    if (!profile) return;
    setIsSaving(true);
    setErrorMsg('');
    try {
      const updatedProfile: UserProfile = {
        ...profile,
        healthInfo: undefined,
      };
      await updateProfile(updatedProfile);
      await regenerateDietOnly(
        todayLog.workoutStatus || 'workout_day',
        todayLog.workoutType,
        todayLog.workoutDuration
      );

      setSelectedConditions([]);
      setOtherCondition('');
      setSelectedRestrictions([]);
      setOtherRestriction('');
      setFoodsToAvoid('');
      setDoctorInstructions('');
      setAdditionalHealthInfo('');
      setIsConfirmingClear(false);
      setIsEditing(true);
      setSuccessMsg('Health information cleared. Regular personalized diet restored.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Failed to clear health info:', err);
      setErrorMsg('Could not clear health details right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-[#0a1511]/90 rounded-3xl p-6 border border-white/10 shadow-xl space-y-6 text-white font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 flex items-center justify-center shrink-0">
            <HeartPulse className="w-6 h-6 text-[#a4ff78]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-extrabold text-white text-lg font-manrope">
                Health Information & Dietary Restrictions
              </h3>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 font-bold uppercase tracking-wider font-mono">
                Active Form
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Input medical conditions, allergies, and doctor instructions to calibrate meals safely.
            </p>
          </div>
        </div>

        {/* Action Toggle Button */}
        <div className="flex items-center gap-2">
          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-[#a4ff78] hover:bg-[#69e681] text-black font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 font-manrope"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Health Details</span>
            </button>
          ) : hasSavedData ? (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs rounded-xl border border-white/10 transition font-manrope"
            >
              View Saved Details
            </button>
          ) : null}

          {hasSavedData && (
            !isConfirmingClear ? (
              <button
                type="button"
                onClick={() => setIsConfirmingClear(true)}
                disabled={isSaving}
                className="px-3 py-2 bg-red-950/40 hover:bg-red-900/60 text-red-300 font-bold text-xs rounded-xl border border-red-800/40 transition flex items-center gap-1 font-manrope"
                title="Delete all health details"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-red-950/60 border border-red-700/50 rounded-xl px-2.5 py-1.5">
                <span className="text-[11px] font-bold text-red-200">Clear health info?</span>
                <button
                  type="button"
                  onClick={handleConfirmClearHealthDetails}
                  disabled={isSaving}
                  className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] rounded-lg transition"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(false)}
                  disabled={isSaving}
                  className="px-2 py-1 bg-white/10 hover:bg-white/15 text-zinc-200 font-bold text-[11px] rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Success / Error Notification Banners */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-500/15 border border-[#a4ff78]/40 rounded-2xl flex items-center gap-2.5 text-xs text-[#a4ff78] font-bold animate-fade-in font-manrope">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 bg-red-950/50 border border-red-500/40 rounded-2xl flex items-center gap-2.5 text-xs text-red-300 font-bold animate-fade-in font-manrope">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* VIEW MODE: High-visibility Summary of Saved Safeguards */}
      {!isEditing && hasSavedData && (
        <div className="space-y-4">
          <div className="p-4 bg-black/60 rounded-2xl border border-[#a4ff78]/25 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#a4ff78] uppercase tracking-wider font-manrope flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Currently Active Safeguards in Diet Planner</span>
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">
                Updated {health?.updatedAt ? new Date(health.updatedAt).toLocaleDateString() : 'Today'}
              </span>
            </div>

            {/* Medical Conditions Badges */}
            <div>
              <span className="text-[11px] font-semibold text-zinc-400 block mb-1.5 font-manrope">
                Diagnosed Medical Conditions:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedConditions.length > 0 ? (
                  selectedConditions.map((condId) => {
                    const item = MEDICAL_CONDITIONS_LIST.find((c) => c.id === condId);
                    const label = item ? item.label : condId;
                    return (
                      <span
                        key={condId}
                        className="px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold font-manrope"
                      >
                        ✓ {label}
                        {condId === 'other' && otherCondition && `: ${otherCondition}`}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs text-zinc-500 italic">None selected</span>
                )}
              </div>
            </div>

            {/* Food Restrictions Badges */}
            <div>
              <span className="text-[11px] font-semibold text-zinc-400 block mb-1.5 font-manrope">
                Food Restrictions & Dietary Preferences:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedRestrictions.length > 0 ? (
                  selectedRestrictions.map((restId) => {
                    const item = FOOD_RESTRICTIONS_LIST.find((r) => r.id === restId);
                    const label = item ? item.label : restId;
                    return (
                      <span
                        key={restId}
                        className="px-3 py-1 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/30 text-xs font-bold font-manrope"
                      >
                        🛡️ {label}
                        {restId === 'other_restrictions' && otherRestriction && `: ${otherRestriction}`}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs text-zinc-500 italic">None selected</span>
                )}
              </div>
            </div>

            {/* Excluded Foods Details */}
            {foodsToAvoid && (
              <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs space-y-1">
                <strong className="text-red-300 font-manrope flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  <span>Foods Strictly Excluded:</span>
                </strong>
                <p className="text-zinc-200">{foodsToAvoid}</p>
              </div>
            )}

            {/* Doctor's Instructions */}
            {doctorInstructions && (
              <div className="p-3 bg-amber-950/20 border border-amber-500/30 rounded-xl text-xs space-y-1">
                <strong className="text-amber-300 font-manrope flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-amber-400" />
                  <span>Doctor&apos;s Dietary Instructions:</span>
                </strong>
                <p className="text-zinc-200">{doctorInstructions}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODE: Functional Form with Checkboxes, Text Fields, and Save Changes Button */}
      {isEditing && (
        <form onSubmit={handleSaveChanges} className="space-y-6">
          {/* 1. MEDICAL CONDITIONS SECTION */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-extrabold text-white font-manrope flex items-center gap-2">
                  <span>1. Diagnosed Medical Conditions</span>
                  <span className="text-[10px] font-normal text-zinc-400 font-mono">(Select all that apply)</span>
                </label>
                <p className="text-xs text-zinc-400">
                  Select any diagnosed conditions so your diet plan can apply appropriate medical safety boundaries.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {MEDICAL_CONDITIONS_LIST.map((cond) => {
                const isChecked = selectedConditions.includes(cond.id);
                return (
                  <label
                    key={cond.id}
                    onClick={() => handleToggleCondition(cond.id)}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition select-none ${
                      isChecked
                        ? 'bg-[#a4ff78]/15 border-[#a4ff78] text-white shadow-sm shadow-emerald-950'
                        : 'bg-black/60 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}} // Handled by container onClick
                      className="mt-0.5 w-4 h-4 rounded border-zinc-700 text-[#a4ff78] focus:ring-[#a4ff78] focus:ring-offset-black bg-zinc-950 cursor-pointer shrink-0"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold block text-white font-manrope">
                        {cond.label}
                      </span>
                      {cond.description && (
                        <span className="text-[10px] text-zinc-400 block leading-tight font-light">
                          {cond.description}
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {/* If "Other" selected, show details text field */}
            {selectedConditions.includes('other') && (
              <div className="p-3.5 bg-black/80 rounded-2xl border border-zinc-800 space-y-1.5 animate-fade-in">
                <label className="block text-xs font-semibold text-zinc-300 font-manrope">
                  Please specify other medical condition(s):
                </label>
                <input
                  type="text"
                  value={otherCondition}
                  onChange={(e) => setOtherCondition(e.target.value)}
                  placeholder="e.g. Celiac disease, gout, acid reflux, anemia..."
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#a4ff78] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 2. FOOD RESTRICTIONS SECTION */}
          <div className="space-y-3 pt-2 border-t border-white/5">
            <div>
              <label className="text-sm font-extrabold text-white font-manrope flex items-center gap-2">
                <span>2. Food Restrictions & Dietary Patterns</span>
                <span className="text-[10px] font-normal text-zinc-400 font-mono">(Select all that apply)</span>
              </label>
              <p className="text-xs text-zinc-400">
                Specify your dietary rules. Health restrictions always take precedence over budget and goals.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {FOOD_RESTRICTIONS_LIST.map((rest) => {
                const isChecked = selectedRestrictions.includes(rest.id);
                return (
                  <label
                    key={rest.id}
                    onClick={() => handleToggleRestriction(rest.id)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition select-none ${
                      isChecked
                        ? 'bg-blue-500/15 border-blue-400 text-white shadow-sm shadow-blue-950'
                        : 'bg-black/60 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}} // Handled by container onClick
                      className="w-4 h-4 rounded border-zinc-700 text-blue-500 focus:ring-blue-400 focus:ring-offset-black bg-zinc-950 cursor-pointer shrink-0"
                    />
                    <span className="text-xs font-bold text-white font-manrope">
                      {rest.label}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* If "Other dietary restrictions" selected */}
            {selectedRestrictions.includes('other_restrictions') && (
              <div className="p-3.5 bg-black/80 rounded-2xl border border-zinc-800 space-y-1.5 animate-fade-in">
                <label className="block text-xs font-semibold text-zinc-300 font-manrope">
                  Please describe other dietary restrictions:
                </label>
                <input
                  type="text"
                  value={otherRestriction}
                  onChange={(e) => setOtherRestriction(e.target.value)}
                  placeholder="e.g. Jain food (no onion/garlic), halal, kosher, low histamine..."
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#a4ff78] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 3. DEDICATED TEXT FIELDS (Requirement 1 & 2) */}
          <div className="space-y-4 pt-2 border-t border-white/5">
            {/* Field A: Foods I must avoid */}
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-white font-manrope flex items-center justify-between">
                <span>Foods I must avoid</span>
                <span className="text-[10px] text-red-400 font-mono">Strict Exclusion Engine</span>
              </label>
              <textarea
                rows={2}
                value={foodsToAvoid}
                onChange={(e) => setFoodsToAvoid(e.target.value)}
                placeholder="Enter specific foods separated by commas (e.g. Peanuts, shellfish, mushrooms, pork, dairy milk, wheat, artificial sweeteners)..."
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-2xl text-xs text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#a4ff78] focus:outline-none"
              />
              <p className="text-[11px] text-zinc-400">
                Any foods containing or matching these items will be strictly removed from meal recommendations, even if they are high-protein or inexpensive.
              </p>
            </div>

            {/* Field B: Dietary instructions given by my doctor */}
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-white font-manrope flex items-center justify-between">
                <span>Dietary instructions given by my doctor</span>
                <span className="text-[10px] text-amber-400 font-mono">Clinical Instructions</span>
              </label>
              <textarea
                rows={2}
                value={doctorInstructions}
                onChange={(e) => setDoctorInstructions(e.target.value)}
                placeholder="Enter clinical dietary advice (e.g. Maintain low salt under 1500mg, low potassium, no grapefruits, avoid high-oxalate foods, limit saturated fats)..."
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-2xl text-xs text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#a4ff78] focus:outline-none"
              />
              <p className="text-[11px] text-zinc-400">
                Doctor-prescribed dietary restrictions take highest priority over fitness goals and food budget.
              </p>
            </div>

            {/* Field C: Optional Additional Health Notes */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-300 font-manrope">
                Additional health information <span className="text-[10px] text-zinc-500">(Optional)</span>
              </label>
              <input
                type="text"
                value={additionalHealthInfo}
                onChange={(e) => setAdditionalHealthInfo(e.target.value)}
                placeholder="Any other details to consider for meal planning..."
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#a4ff78] focus:outline-none"
              />
              <p className="text-[10px] text-zinc-500">
                Notice: All health inputs are optional. Please do not enter unnecessary sensitive personal information.
              </p>
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-white/10">
            <span className="text-[11px] text-zinc-400 font-mono">
              Changes immediately recalibrate your Diet Planner
            </span>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              {hasSavedData && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="w-1/2 sm:w-auto px-4 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs rounded-xl border border-white/10 transition font-manrope"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#a4ff78] hover:bg-[#69e681] text-black font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 font-manrope active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-black" />
                <span>{isSaving ? 'Saving & Recalibrating...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Small Privacy & Medical Advisory Notice (Requirement 5 & 6) */}
      <div className="p-3.5 bg-black/60 rounded-2xl border border-white/5 flex items-start gap-2.5 text-xs text-zinc-400">
        <ShieldCheck className="w-4 h-4 text-[#a4ff78] shrink-0 mt-0.5" />
        <div className="leading-relaxed text-[11px]">
          <strong className="text-zinc-300">Privacy & Medical Advisory: </strong>
          Health information is collected solely to personalize your diet suggestions. FitBudget is a fitness and nutrition planner, not a medical treatment system. It does not diagnose, treat, or cure medical conditions. For serious conditions (cancer, kidney disease, diabetes, or cardiovascular disorders), always follow your physician or registered dietitian&apos;s direct therapeutic guidance.
        </div>
      </div>
    </div>
  );
};
