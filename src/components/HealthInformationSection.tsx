import React, { useState, useEffect } from 'react';
import {
  HeartPulse,
  AlertTriangle,
  ShieldCheck,
  Trash2,
  Edit2,
  CheckCircle2,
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

export const HealthInformationSection: React.FC<HealthInformationSectionProps> = () => {
  const { user, updateProfile, regenerateDietOnly, todayLog } = useApp();
  const profile = user?.profile;
  const health = profile?.healthInfo;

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

  const [isEditing, setIsEditing] = useState(!hasSavedData);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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

  const handleToggleRestriction = (id: string) => {
    setSelectedRestrictions((prev) => {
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

  const handleSaveChanges = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile) return;
    setIsSaving(true);

    try {
      const updatedHealth: HealthInfo = {
        medicalConditions: selectedConditions,
        otherMedicalCondition: selectedConditions.includes('other') ? otherCondition.trim() : undefined,
        foodRestrictions: selectedRestrictions,
        otherFoodRestrictions: selectedRestrictions.includes('other_restrictions') ? otherRestriction.trim() : undefined,
        foodsToAvoid: foodsToAvoid.trim() || undefined,
        doctorInstructions: doctorInstructions.trim() || undefined,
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
    <section className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-6 sm:p-7 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-6 text-[#E8F5EE]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#6EE7B7]/18">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#083022]/75 text-[#34D399] border border-[#6EE7B7]/25 flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display font-bold text-white text-base">
                Health Information <span className="text-[#A7F3D0]">&amp; Dietary Restrictions</span>
              </h3>
              <span className="font-display text-xs font-semibold text-[#5EEAD4]">
                · Optional Dietary Calibrator
              </span>
            </div>
            <p className="text-xs text-[#C7E8D5] mt-0.5">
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
              className="px-3.5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg transition inline-flex items-center gap-1.5 whitespace-nowrap shadow-[0_4px_12px_rgba(2,18,12,0.3)]"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Health Details</span>
            </button>
          ) : hasSavedData ? (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3.5 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#F2FBF6] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition whitespace-nowrap"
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
                className="px-3 py-2 bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 font-semibold text-xs rounded-lg border border-rose-400/35 transition inline-flex items-center gap-1 whitespace-nowrap"
                title="Delete all health details"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-rose-950/65 border border-rose-400/35 rounded-lg px-2.5 py-1.5">
                <span className="text-xs font-semibold text-rose-200">Clear health info?</span>
                <button
                  type="button"
                  onClick={handleConfirmClearHealthDetails}
                  disabled={isSaving}
                  className="px-2.5 py-1 bg-rose-700 hover:bg-rose-600 text-white font-semibold text-xs rounded-md transition"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(false)}
                  disabled={isSaving}
                  className="px-2 py-1 bg-[#041D15]/70 hover:bg-[#083324]/80 text-[#A7D7BE] font-semibold text-xs rounded-md border border-[#6EE7B7]/25 transition"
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
        <div className="p-3.5 bg-[#0D4A35]/65 border border-[#4ADE80]/35 rounded-lg flex items-center gap-2.5 text-xs text-[#6EE7B7] font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 bg-rose-950/60 border border-rose-400/35 rounded-lg flex items-center gap-2.5 text-xs text-rose-200 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* VIEW MODE */}
      {!isEditing && hasSavedData && (
        <div className="p-4 sm:p-5 bg-[#083022]/48 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/20 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6EE7B7] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Active Safeguards in Diet Planner</span>
            </span>
            <span className="text-xs text-[#A7D7BE] tabular-nums">
              Updated {health?.updatedAt ? new Date(health.updatedAt).toLocaleDateString() : 'Today'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-xs font-semibold text-[#A7D7BE] block mb-1">
                Diagnosed Medical Conditions
              </span>
              {selectedConditions.length > 0 ? (
                <p className="text-sm font-medium text-[#F2FBF6]">
                  {selectedConditions
                    .map((condId) => {
                      const item = MEDICAL_CONDITIONS_LIST.find((c) => c.id === condId);
                      const label = item ? item.label : condId;
                      return condId === 'other' && otherCondition ? `${label}: ${otherCondition}` : label;
                    })
                    .join(' · ')}
                </p>
              ) : (
                <span className="text-xs text-[#A7D7BE]">None selected</span>
              )}
            </div>

            <div>
              <span className="text-xs font-semibold text-[#A7D7BE] block mb-1">
                Food Restrictions &amp; Dietary Preferences
              </span>
              {selectedRestrictions.length > 0 ? (
                <p className="text-sm font-medium text-[#F2FBF6]">
                  {selectedRestrictions
                    .map((restId) => {
                      const item = FOOD_RESTRICTIONS_LIST.find((r) => r.id === restId);
                      const label = item ? item.label : restId;
                      return restId === 'other_restrictions' && otherRestriction
                        ? `${label}: ${otherRestriction}`
                        : label;
                    })
                    .join(' · ')}
                </p>
              ) : (
                <span className="text-xs text-[#A7D7BE]">None selected</span>
              )}
            </div>
          </div>

          {foodsToAvoid && (
            <div className="p-3 bg-rose-950/60 border border-rose-400/35 rounded-lg text-xs space-y-1">
              <strong className="text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
                <span>Foods Strictly Excluded:</span>
              </strong>
              <p className="text-rose-100">{foodsToAvoid}</p>
            </div>
          )}

          {doctorInstructions && (
            <div className="p-3 bg-amber-950/60 border border-amber-400/35 rounded-lg text-xs space-y-1">
              <strong className="text-amber-200 flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-amber-300" />
                <span>Doctor&apos;s Dietary Instructions:</span>
              </strong>
              <p className="text-amber-100">{doctorInstructions}</p>
            </div>
          )}
        </div>
      )}

      {/* EDIT MODE */}
      {isEditing && (
        <form onSubmit={handleSaveChanges} className="space-y-6">
          {/* 1. MEDICAL CONDITIONS SECTION */}
          <div className="space-y-3">
            <div>
              <label className="font-display text-sm font-bold text-white block">
                <span className="text-[#34D399]">1.</span> Diagnosed Medical Conditions{' '}
                <span className="font-sans text-xs font-normal text-[#C7E8D5]">(Select all that apply)</span>
              </label>
              <p className="text-xs text-[#C7E8D5] mt-0.5">
                Select any diagnosed conditions so your diet plan can apply appropriate medical safety boundaries.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {MEDICAL_CONDITIONS_LIST.map((cond) => {
                const isChecked = selectedConditions.includes(cond.id);
                return (
                  <label
                    key={cond.id}
                    onClick={() => handleToggleCondition(cond.id)}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition select-none ${
                      isChecked
                        ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                        : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="mt-0.5 w-4 h-4 accent-[#34D399] cursor-pointer shrink-0"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold block text-[#F2FBF6]">
                        {cond.label}
                      </span>
                      {cond.description && (
                        <span className="text-[11px] text-[#A7D7BE] block leading-snug">
                          {cond.description}
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {selectedConditions.includes('other') && (
              <div className="p-3.5 bg-[#083022]/48 rounded-xl border border-[#6EE7B7]/20 space-y-1.5">
                <label className="block text-xs font-semibold text-[#F2FBF6]">
                  Please specify other medical condition(s):
                </label>
                <input
                  type="text"
                  value={otherCondition}
                  onChange={(e) => setOtherCondition(e.target.value)}
                  placeholder="e.g. Celiac disease, gout, acid reflux, anemia..."
                  className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 2. FOOD RESTRICTIONS SECTION */}
          <div className="space-y-3 pt-4 border-t border-[#6EE7B7]/18">
            <div>
              <label className="font-display text-sm font-bold text-white block">
                <span className="text-[#5EEAD4]">2.</span> Food Restrictions &amp; Dietary Patterns{' '}
                <span className="font-sans text-xs font-normal text-[#C7E8D5]">(Select all that apply)</span>
              </label>
              <p className="text-xs text-[#C7E8D5] mt-0.5">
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
                    className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition select-none ${
                      isChecked
                        ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                        : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="w-4 h-4 accent-[#34D399] cursor-pointer shrink-0"
                    />
                    <span className="text-xs font-semibold text-[#F2FBF6]">
                      {rest.label}
                    </span>
                  </label>
                );
              })}
            </div>

            {selectedRestrictions.includes('other_restrictions') && (
              <div className="p-3.5 bg-[#083022]/48 rounded-xl border border-[#6EE7B7]/20 space-y-1.5">
                <label className="block text-xs font-semibold text-[#F2FBF6]">
                  Please describe other dietary restrictions:
                </label>
                <input
                  type="text"
                  value={otherRestriction}
                  onChange={(e) => setOtherRestriction(e.target.value)}
                  placeholder="e.g. Jain food (no onion/garlic), halal, kosher, low histamine..."
                  className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 3. DEDICATED TEXT FIELDS */}
          <div className="space-y-4 pt-4 border-t border-[#6EE7B7]/18">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#F2FBF6]">
                  Foods I must avoid
                </label>
                <span className="text-[11px] font-medium text-rose-300">Strict Exclusion Engine</span>
              </div>
              <textarea
                rows={2}
                value={foodsToAvoid}
                onChange={(e) => setFoodsToAvoid(e.target.value)}
                placeholder="Enter specific foods separated by commas (e.g. Peanuts, shellfish, mushrooms, pork, dairy milk, wheat, artificial sweeteners)..."
                className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
              />
              <p className="text-[11px] text-[#A7D7BE]">
                Any foods containing or matching these items will be strictly removed from meal recommendations, even if they are high-protein or inexpensive.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#F2FBF6]">
                  Dietary instructions given by my doctor
                </label>
                <span className="text-[11px] font-medium text-amber-300">Clinical Instructions</span>
              </div>
              <textarea
                rows={2}
                value={doctorInstructions}
                onChange={(e) => setDoctorInstructions(e.target.value)}
                placeholder="Enter clinical dietary advice (e.g. Maintain low salt under 1500mg, low potassium, no grapefruits, avoid high-oxalate foods, limit saturated fats)..."
                className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
              />
              <p className="text-[11px] text-[#A7D7BE]">
                Doctor-prescribed dietary restrictions take highest priority over fitness goals and food budget.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#F2FBF6]">
                Additional health information <span className="text-xs font-normal text-[#A7D7BE]">(Optional)</span>
              </label>
              <input
                type="text"
                value={additionalHealthInfo}
                onChange={(e) => setAdditionalHealthInfo(e.target.value)}
                placeholder="Any other details to consider for meal planning..."
                className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
              />
              <p className="text-[11px] text-[#A7D7BE]">
                Notice: All health inputs are optional. Please do not enter unnecessary sensitive personal information.
              </p>
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#6EE7B7]/18">
            <span className="text-xs text-[#A7D7BE]">
              Changes immediately recalibrate your Diet Planner
            </span>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              {hasSavedData && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="w-1/2 sm:w-auto px-4 py-2.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#F2FBF6] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-60 shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
              >
                <span>{isSaving ? 'Saving & Recalibrating...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Privacy & Medical Advisory Notice */}
      <div className="p-3.5 bg-[#083022]/52 backdrop-blur-sm rounded-lg border border-[#6EE7B7]/20 flex items-start gap-2.5 text-xs text-[#A7D7BE]">
        <ShieldCheck className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-[#F2FBF6]">Privacy &amp; Medical Advisory: </strong>
          Health information is collected solely to personalize your diet suggestions. FitBudget is a fitness and nutrition planner, not a medical treatment system. It does not diagnose, treat, or cure medical conditions. For serious conditions (cancer, kidney disease, diabetes, or cardiovascular disorders), always follow your physician or registered dietitian&apos;s direct therapeutic guidance.
        </div>
      </div>
    </section>
  );
};
