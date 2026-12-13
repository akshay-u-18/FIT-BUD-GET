import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  User,
  Target,
  Activity,
  Utensils,
  Wallet,
  ShieldAlert,
  Check,
  AlertCircle,
  Sliders,
  ChevronDown,
  ChevronUp,
  LogIn,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserProfile } from '../../server/db';
import { calculatePersonalizedPlan } from '../utils/calculations';

type GoalOption = 'gain_weight' | 'lose_weight' | 'maintain_weight';
type ActivityOption = 'lightly_active' | 'moderately_active' | 'very_active';
type FoodPrefOption = 'vegetarian' | 'eggetarian' | 'non_vegetarian' | 'vegan';

export const ProfileSetupView: React.FC = () => {
  const { regenerateAllPlans, loginWithEmail, currency } = useApp();

  // Required Fields (start blank/unselected so new users enter real data)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | 'prefer_not_to_say'>('prefer_not_to_say');
  const [goal, setGoal] = useState<GoalOption | ''>('');
  const [activityLevel, setActivityLevel] = useState<ActivityOption | ''>('');
  const [foodPreference, setFoodPreference] = useState<FoodPrefOption | ''>('');
  const [dailyBudget, setDailyBudget] = useState('');

  // Optional Allergies & Restrictions
  const [allergies, setAllergies] = useState<string[]>([]);
  const [customAvoidText, setCustomAvoidText] = useState('');
  const [avoidAddedSugar, setAvoidAddedSugar] = useState(false);
  const [lowSaltDiet, setLowSaltDiet] = useState(false);

  // Optional Health Conditions & Special Dietary Needs (Section 3 subsection)
  const [hasHealthConditions, setHasHealthConditions] = useState<'no' | 'yes' | ''>('');
  const [selectedHealthConditions, setSelectedHealthConditions] = useState<string[]>([]);
  const [otherHealthCondition, setOtherHealthCondition] = useState('');
  const [doctorRecommendedDiet, setDoctorRecommendedDiet] = useState('');
  const [doctorAvoidFoods, setDoctorAvoidFoods] = useState('');
  const [specialDietaryInstructions, setSpecialDietaryInstructions] = useState('');
  const [healthConsent, setHealthConsent] = useState(false);

  // Optional Training & Schedule Preferences
  const [showOptionalSchedule, setShowOptionalSchedule] = useState(false);
  const [equipment, setEquipment] = useState<'home_no_equipment' | 'dumbbells' | 'resistance_bands' | 'full_gym'>(
    'home_no_equipment'
  );
  const [experience, setExperience] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [workoutDaysPerWeek, setWorkoutDaysPerWeek] = useState<number>(4);
  const [preferredWorkoutTime, setPreferredWorkoutTime] = useState<'morning' | 'afternoon' | 'evening' | 'night'>(
    'evening'
  );
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('22:30');

  // Form Submission & Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Optional Returning User Sign-in
  const [showReturningLogin, setShowReturningLogin] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const allergyChips = ['Milk / Dairy', 'Peanuts', 'Eggs', 'Gluten / Wheat', 'Soy', 'Seafood / Fish', 'Nuts'];

  const healthConditionOptions = [
    { id: 'diabetes_blood_sugar', label: 'Diabetes (Type 1 / Type 2)' },
    { id: 'high_blood_pressure', label: 'High blood pressure' },
    { id: 'heart', label: 'Heart-related conditions' },
    { id: 'kidney', label: 'Kidney-related conditions' },
    { id: 'liver', label: 'Liver-related conditions' },
    { id: 'thyroid', label: 'Thyroid disorders' },
    { id: 'pcos_pcod', label: 'PCOS / PCOD' },
    { id: 'cancer', label: 'Cancer (currently undergoing treatment / recovery)' },
    { id: 'high_cholesterol', label: 'High cholesterol' },
    { id: 'digestive', label: 'Digestive disorders' },
    { id: 'food_intolerance', label: 'Food intolerance' },
    { id: 'other', label: 'Other health conditions' },
  ];

  const toggleAllergy = (chip: string) => {
    setAllergies((prev) => (prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip]));
  };

  const toggleHealthCondition = (id: string) => {
    setSelectedHealthConditions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const clearHealthDetails = () => {
    setSelectedHealthConditions([]);
    setOtherHealthCondition('');
    setDoctorRecommendedDiet('');
    setDoctorAvoidFoods('');
    setSpecialDietaryInstructions('');
    setHealthConsent(false);
  };

  // Live preview once core numeric + card fields are filled
  const livePreview = useMemo(() => {
    const numAge = Number(age);
    const numHeight = Number(heightCm);
    const numWeight = Number(weightKg);
    const numBudget = Number(dailyBudget);
    if (
      !numAge ||
      numAge < 10 ||
      numAge > 100 ||
      !numHeight ||
      numHeight < 100 ||
      numHeight > 240 ||
      !numWeight ||
      numWeight < 25 ||
      numWeight > 250 ||
      !goal ||
      !activityLevel ||
      !numBudget ||
      numBudget < 30
    ) {
      return null;
    }

    const consentedHealthInfo =
      hasHealthConditions === 'yes' && healthConsent
        ? {
            medicalConditions: selectedHealthConditions,
            otherMedicalCondition: otherHealthCondition.trim() || undefined,
            doctorInstructions:
              [doctorAvoidFoods.trim(), doctorRecommendedDiet.trim(), specialDietaryInstructions.trim()]
                .filter(Boolean)
                .join('; ') || undefined,
            consentGiven: true,
          }
        : undefined;

    return calculatePersonalizedPlan({
      age: numAge,
      heightCm: numHeight,
      weightKg: numWeight,
      gender,
      activityLevel,
      goal,
      budgetFrequency: 'daily',
      budgetAmount: numBudget,
      healthInfo: consentedHealthInfo,
    });
  }, [
    age,
    heightCm,
    weightKg,
    gender,
    goal,
    activityLevel,
    dailyBudget,
    hasHealthConditions,
    healthConsent,
    selectedHealthConditions,
    otherHealthCondition,
    doctorAvoidFoods,
    doctorRecommendedDiet,
    specialDietaryInstructions,
  ]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }

    const numAge = Number(age);
    if (!age.trim() || Number.isNaN(numAge) || numAge < 10 || numAge > 100) {
      nextErrors.age = 'Enter a valid age between 10 and 100 years.';
    }

    const numHeight = Number(heightCm);
    if (!heightCm.trim() || Number.isNaN(numHeight) || numHeight < 100 || numHeight > 240) {
      nextErrors.heightCm = 'Enter height in cm between 100 and 240.';
    }

    const numWeight = Number(weightKg);
    if (!weightKg.trim() || Number.isNaN(numWeight) || numWeight < 25 || numWeight > 250) {
      nextErrors.weightKg = 'Enter weight in kg between 25 and 250.';
    }

    if (!goal) {
      nextErrors.goal = 'Please select your primary fitness goal.';
    }

    if (!activityLevel) {
      nextErrors.activityLevel = 'Please select your daily activity level.';
    }

    if (!foodPreference) {
      nextErrors.foodPreference = 'Please choose your food preference.';
    }

    const numBudget = Number(dailyBudget);
    if (!dailyBudget.trim() || Number.isNaN(numBudget) || numBudget < 30 || numBudget > 10000) {
      nextErrors.dailyBudget = 'Enter a daily food budget between ₹30 and ₹10,000.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!validate()) {
      setSubmitError('Please complete all required fields highlighted below to build your personalised plan.');
      return;
    }

    setIsSubmitting(true);
    try {
      const customTokens = customAvoidText
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const combinedAllergies = Array.from(new Set([...allergies, ...customTokens]));

      const foodRestrictions: string[] = [];
      if (avoidAddedSugar) foodRestrictions.push('avoid_added_sugar');
      if (lowSaltDiet) foodRestrictions.push('low_salt');
      if (combinedAllergies.length > 0) foodRestrictions.push('food_allergies');
      if (foodPreference === 'vegan') foodRestrictions.push('vegan');
      if (foodPreference === 'vegetarian') foodRestrictions.push('vegetarian');

      const saveConsentedHealthDetails = hasHealthConditions === 'yes' && healthConsent;
      const consentedConditions = saveConsentedHealthDetails ? selectedHealthConditions : [];
      const consentedOtherCondition = saveConsentedHealthDetails ? otherHealthCondition.trim() : '';
      const consentedDoctorDiet = saveConsentedHealthDetails ? doctorRecommendedDiet.trim() : '';
      const consentedDoctorAvoid = saveConsentedHealthDetails ? doctorAvoidFoods.trim() : '';
      const consentedSpecialNotes = saveConsentedHealthDetails ? specialDietaryInstructions.trim() : '';

      if (saveConsentedHealthDetails) {
        if (consentedConditions.includes('food_intolerance') && !foodRestrictions.includes('food_intolerances')) {
          foodRestrictions.push('food_intolerances');
        }
        if (
          (consentedDoctorDiet || consentedDoctorAvoid) &&
          !foodRestrictions.includes('doctor_prescribed')
        ) {
          foodRestrictions.push('doctor_prescribed');
        }
        if (consentedSpecialNotes && !foodRestrictions.includes('other_restrictions')) {
          foodRestrictions.push('other_restrictions');
        }
      }

      const combinedDoctorInstructions = saveConsentedHealthDetails
        ? [consentedDoctorAvoid, consentedDoctorDiet, consentedSpecialNotes].filter(Boolean).join('; ')
        : '';

      const hasAnyHealthOrRestrictionData =
        combinedAllergies.length > 0 ||
        foodRestrictions.length > 0 ||
        Boolean(customAvoidText.trim()) ||
        (saveConsentedHealthDetails &&
          (consentedConditions.length > 0 ||
            Boolean(consentedOtherCondition) ||
            Boolean(combinedDoctorInstructions)));

      const profile: UserProfile = {
        age: Math.round(Number(age)),
        heightCm: Math.round(Number(heightCm)),
        weightKg: Number(Number(weightKg).toFixed(1)),
        gender,
        activityLevel: activityLevel as ActivityOption,
        goal: goal as GoalOption,
        foodPreference: foodPreference as FoodPrefOption,
        allergies: combinedAllergies,
        healthInfo: hasAnyHealthOrRestrictionData
          ? {
              medicalConditions: consentedConditions,
              otherMedicalCondition: consentedOtherCondition || undefined,
              foodRestrictions,
              foodsToAvoid: customAvoidText.trim() || undefined,
              hasFoodAllergies: combinedAllergies.length > 0,
              allergyDetails: combinedAllergies.join(', ') || undefined,
              isFollowingPrescribedDiet: saveConsentedHealthDetails ? Boolean(consentedDoctorDiet) : undefined,
              prescribedDietDetails: consentedDoctorDiet || undefined,
              hasDoctorAdvisedRestrictions: saveConsentedHealthDetails ? Boolean(consentedDoctorAvoid) : undefined,
              doctorRestrictionsDetails: consentedDoctorAvoid || undefined,
              doctorInstructions: combinedDoctorInstructions || undefined,
              additionalHealthInfo: consentedSpecialNotes || undefined,
              consentGiven: saveConsentedHealthDetails ? true : undefined,
              updatedAt: new Date().toISOString(),
            }
          : undefined,
        budgetFrequency: 'daily',
        budgetAmount: Math.round(Number(dailyBudget)),
        currency: '₹',
        wakeTime,
        sleepTime,
        workStartTime: '09:00',
        workEndTime: '17:00',
        workoutDurationMinutes: 45,
        preferredWorkoutTime,
        equipment,
        experience,
        workoutDaysPerWeek,
      };

      await regenerateAllPlans(profile, name.trim(), email.trim() || undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Profile setup failed:', err);
      setSubmitError(err?.message || 'Unable to save your profile right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturningSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim()) {
      setLoginError('Enter the email address used for your saved profile.');
      return;
    }
    setIsLoggingIn(true);
    try {
      await loginWithEmail(loginEmail.trim());
    } catch (err: any) {
      setLoginError(err?.message || 'No saved account found with that email.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const completedStepsCount = [
    Boolean(name.trim() && age && heightCm && weightKg),
    Boolean(goal && activityLevel),
    Boolean(foodPreference && dailyBudget),
  ].filter(Boolean).length;
  const setupPercent = Math.round((completedStepsCount / 3) * 100);

  return (
    <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 text-white">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        {/* Hero Welcome Banner & Progress Tracker */}
        <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#0e2118] via-[#0a1511] to-[#07100d] border border-[#a4ff78]/25 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#a4ff78]/15 border border-[#a4ff78]/30 text-[#a4ff78] text-[11px] font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Profile Setup · 3 Steps</span>
            </div>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              {completedStepsCount} of 3 sections complete ({setupPercent}%)
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight font-manrope leading-tight">
              Welcome to FitBudget! Let&apos;s create your personalised fitness plan.
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
              Complete your body metrics, goal, activity level, food preference, and daily budget below. FitBudget will immediately build your tailored dashboard, diet plan, workout split, daily routine, and food recommendations.
            </p>
          </div>

          {/* Step Completion Bar */}
          <div className="space-y-2 pt-1">
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#a4ff78] rounded-full transition-all duration-300"
                style={{ width: `${Math.max(8, setupPercent)}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
              <div className={`flex items-center gap-1.5 ${name.trim() && age && heightCm && weightKg ? 'text-[#a4ff78]' : 'text-zinc-400'}`}>
                <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px]">1</span>
                <span className="truncate">Body Metrics</span>
              </div>
              <div className={`flex items-center gap-1.5 ${goal && activityLevel ? 'text-[#a4ff78]' : 'text-zinc-400'}`}>
                <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px]">2</span>
                <span className="truncate">Goal &amp; Activity</span>
              </div>
              <div className={`flex items-center gap-1.5 ${foodPreference && dailyBudget ? 'text-[#a4ff78]' : 'text-zinc-400'}`}>
                <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px]">3</span>
                <span className="truncate">Diet &amp; Budget</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Setup Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Section 1: Basic Body & Identity Info */}
          <div className="bg-[#0a1511]/95 rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
              <div className="w-9 h-9 rounded-xl bg-[#a4ff78]/15 border border-[#a4ff78]/30 text-[#a4ff78] flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white font-manrope">1. Personal &amp; Body Metrics</h2>
                <p className="text-[11px] text-zinc-400">Used to calculate your BMI, resting metabolism (BMR), and daily calorie needs.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="setup-name" className="block text-xs font-bold text-zinc-200 mb-1.5">
                  Name <span className="text-[#a4ff78]">*</span>
                </label>
                <input
                  id="setup-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-black/60 border rounded-xl text-sm font-semibold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78] ${
                    errors.name ? 'border-rose-500' : 'border-white/10'
                  }`}
                />
                {errors.name && <p className="text-[11px] text-rose-400 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="setup-gender" className="block text-xs font-bold text-zinc-200 mb-1.5">
                  Gender <span className="text-zinc-500 font-normal">(optional)</span>
                </label>
                <select
                  id="setup-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  <option value="prefer_not_to_say" className="bg-[#07100d]">Prefer not to say</option>
                  <option value="male" className="bg-[#07100d]">Male</option>
                  <option value="female" className="bg-[#07100d]">Female</option>
                  <option value="other" className="bg-[#07100d]">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="setup-age" className="block text-xs font-bold text-zinc-200 mb-1.5">
                  Age (years) <span className="text-[#a4ff78]">*</span>
                </label>
                <input
                  id="setup-age"
                  type="number"
                  min={10}
                  max={100}
                  placeholder="e.g. 22"
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    if (errors.age) setErrors((p) => ({ ...p, age: '' }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-black/60 border rounded-xl text-sm font-bold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78] ${
                    errors.age ? 'border-rose-500' : 'border-white/10'
                  }`}
                />
                {errors.age && <p className="text-[11px] text-rose-400 mt-1">{errors.age}</p>}
              </div>

              <div>
                <label htmlFor="setup-height" className="block text-xs font-bold text-zinc-200 mb-1.5">
                  Height (cm) <span className="text-[#a4ff78]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="setup-height"
                    type="number"
                    min={100}
                    max={240}
                    placeholder="e.g. 172"
                    value={heightCm}
                    onChange={(e) => {
                      setHeightCm(e.target.value);
                      if (errors.heightCm) setErrors((p) => ({ ...p, heightCm: '' }));
                    }}
                    className={`w-full px-3.5 py-2.5 pr-10 bg-black/60 border rounded-xl text-sm font-bold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78] ${
                      errors.heightCm ? 'border-rose-500' : 'border-white/10'
                    }`}
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-zinc-500">cm</span>
                </div>
                {errors.heightCm && <p className="text-[11px] text-rose-400 mt-1">{errors.heightCm}</p>}
              </div>

              <div>
                <label htmlFor="setup-weight" className="block text-xs font-bold text-zinc-200 mb-1.5">
                  Weight (kg) <span className="text-[#a4ff78]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="setup-weight"
                    type="number"
                    step="0.5"
                    min={25}
                    max={250}
                    placeholder="e.g. 68"
                    value={weightKg}
                    onChange={(e) => {
                      setWeightKg(e.target.value);
                      if (errors.weightKg) setErrors((p) => ({ ...p, weightKg: '' }));
                    }}
                    className={`w-full px-3.5 py-2.5 pr-10 bg-black/60 border rounded-xl text-sm font-bold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78] ${
                      errors.weightKg ? 'border-rose-500' : 'border-white/10'
                    }`}
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-zinc-500">kg</span>
                </div>
                {errors.weightKg && <p className="text-[11px] text-rose-400 mt-1">{errors.weightKg}</p>}
              </div>
            </div>
          </div>

          {/* Section 2: Fitness Goal & Activity Level */}
          <div className="bg-[#0a1511]/95 rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
              <div className="w-9 h-9 rounded-xl bg-[#a4ff78]/15 border border-[#a4ff78]/30 text-[#a4ff78] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white font-manrope">2. Fitness Goal & Activity Level</h2>
                <p className="text-[11px] text-zinc-400">Calibrates calorie surplus/deficit, protein ratio, workout split, and daily routine intensity.</p>
              </div>
            </div>

            {/* Fitness Goal Selection Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-200">
                Fitness Goal <span className="text-[#a4ff78]">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'gain_weight' as GoalOption,
                    title: 'Weight Gain',
                    sub: '+350 kcal clean surplus',
                    desc: 'Build lean muscle and healthy mass with strength focus.',
                  },
                  {
                    id: 'lose_weight' as GoalOption,
                    title: 'Weight Loss',
                    sub: '-350 kcal safe deficit',
                    desc: 'Burn fat sustainably while keeping protein high.',
                  },
                  {
                    id: 'maintain_weight' as GoalOption,
                    title: 'Maintain Weight',
                    sub: 'Balanced TDEE intake',
                    desc: 'Improve stamina, strength, and body composition.',
                  },
                ].map((opt) => {
                  const selected = goal === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => {
                        setGoal(opt.id);
                        if (errors.goal) setErrors((p) => ({ ...p, goal: '' }));
                      }}
                      className={`p-4 rounded-2xl border text-left transition ${
                        selected
                          ? 'bg-[#a4ff78]/15 border-[#a4ff78] ring-1 ring-[#a4ff78]/40 shadow-lg'
                          : 'bg-black/50 border-white/10 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-white font-manrope">{opt.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#a4ff78]" />}
                      </div>
                      <span className="text-[10px] font-mono text-[#a4ff78] block mt-0.5">{opt.sub}</span>
                      <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
              {errors.goal && <p className="text-[11px] text-rose-400">{errors.goal}</p>}
            </div>

            {/* Activity Level Selection Cards */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#a4ff78]" />
                <span>
                  Activity Level <span className="text-[#a4ff78]">*</span>
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'lightly_active' as ActivityOption,
                    title: 'Low',
                    sub: 'Mostly desk work / light walks',
                    desc: '1–2 light sessions/week, gentle movement blocks.',
                  },
                  {
                    id: 'moderately_active' as ActivityOption,
                    title: 'Moderate',
                    sub: 'Active lifestyle / 3–5 workouts',
                    desc: 'Balanced daily movement and steady training.',
                  },
                  {
                    id: 'very_active' as ActivityOption,
                    title: 'High',
                    sub: 'Hard training / physical work',
                    desc: '5–6 intense sessions/week with higher calorie fuel.',
                  },
                ].map((act) => {
                  const selected = activityLevel === act.id;
                  return (
                    <button
                      type="button"
                      key={act.id}
                      onClick={() => {
                        setActivityLevel(act.id);
                        if (errors.activityLevel) setErrors((p) => ({ ...p, activityLevel: '' }));
                      }}
                      className={`p-4 rounded-2xl border text-left transition ${
                        selected
                          ? 'bg-[#a4ff78]/15 border-[#a4ff78] ring-1 ring-[#a4ff78]/40 shadow-lg'
                          : 'bg-black/50 border-white/10 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-white font-manrope">{act.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#a4ff78]" />}
                      </div>
                      <span className="text-[10px] font-mono text-[#a4ff78] block mt-0.5">{act.sub}</span>
                      <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">{act.desc}</p>
                    </button>
                  );
                })}
              </div>
              {errors.activityLevel && <p className="text-[11px] text-rose-400">{errors.activityLevel}</p>}
            </div>
          </div>

          {/* Section 3: Diet Preference, Daily Budget & Restrictions */}
          <div className="bg-[#0a1511]/95 rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
              <div className="w-9 h-9 rounded-xl bg-[#a4ff78]/15 border border-[#a4ff78]/30 text-[#a4ff78] flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white font-manrope">3. Food Preference, Daily Budget & Restrictions</h2>
                <p className="text-[11px] text-zinc-400">Your meal plan and food recommendations strictly stay within your food rules and daily budget.</p>
              </div>
            </div>

            {/* Food Preference Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-200">
                Food Preference <span className="text-[#a4ff78]">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'vegetarian' as FoodPrefOption,
                    title: 'Vegetarian',
                    desc: 'Dal, soya, paneer, curd, milk, grains, fruits & vegetables.',
                  },
                  {
                    id: 'eggetarian' as FoodPrefOption,
                    title: 'Eggetarian',
                    desc: 'Vegetarian foods + high-protein whole eggs & egg whites.',
                  },
                  {
                    id: 'non_vegetarian' as FoodPrefOption,
                    title: 'Non-Vegetarian',
                    desc: 'Chicken, fish, eggs, dairy, pulses, grains & vegetables.',
                  },
                ].map((fp) => {
                  const selected = foodPreference === fp.id;
                  return (
                    <button
                      type="button"
                      key={fp.id}
                      onClick={() => {
                        setFoodPreference(fp.id);
                        if (errors.foodPreference) setErrors((p) => ({ ...p, foodPreference: '' }));
                      }}
                      className={`p-4 rounded-2xl border text-left transition ${
                        selected
                          ? 'bg-[#a4ff78]/15 border-[#a4ff78] ring-1 ring-[#a4ff78]/40 shadow-lg'
                          : 'bg-black/50 border-white/10 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-white font-manrope">{fp.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#a4ff78]" />}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{fp.desc}</p>
                    </button>
                  );
                })}
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setFoodPreference('vegan');
                    if (errors.foodPreference) setErrors((p) => ({ ...p, foodPreference: '' }));
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                    foodPreference === 'vegan'
                      ? 'bg-[#a4ff78]/15 border-[#a4ff78] text-[#a4ff78]'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {foodPreference === 'vegan' ? '✓ Strict Vegan Selected (Plant-Only, No Dairy/Eggs/Meat)' : 'Prefer 100% Vegan (Plant-Only)? Click here'}
                </button>
              </div>
              {errors.foodPreference && <p className="text-[11px] text-rose-400">{errors.foodPreference}</p>}
            </div>

            {/* Daily Food Budget */}
            <div className="space-y-2.5 pt-2">
              <label htmlFor="setup-budget" className="block text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#a4ff78]" />
                <span>
                  Daily Food Budget ({currency}/day) <span className="text-[#a4ff78]">*</span>
                </span>
              </label>

              <div className="flex flex-wrap gap-2">
                {[80, 100, 150, 200, 250].map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => {
                      setDailyBudget(String(preset));
                      if (errors.dailyBudget) setErrors((p) => ({ ...p, dailyBudget: '' }));
                    }}
                    className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold transition font-mono ${
                      Number(dailyBudget) === preset
                        ? 'bg-[#a4ff78] text-[#07100d] border-[#a4ff78] font-black'
                        : 'bg-black/50 border-white/10 text-zinc-300 hover:bg-white/5'
                    }`}
                  >
                    {currency}{preset}/day
                  </button>
                ))}
              </div>

              <div className="relative max-w-xs">
                <span className="absolute left-3.5 top-2.5 text-[#a4ff78] font-extrabold">{currency}</span>
                <input
                  id="setup-budget"
                  type="number"
                  min={30}
                  max={10000}
                  placeholder="Enter daily budget e.g. 120"
                  value={dailyBudget}
                  onChange={(e) => {
                    setDailyBudget(e.target.value);
                    if (errors.dailyBudget) setErrors((p) => ({ ...p, dailyBudget: '' }));
                  }}
                  className={`w-full pl-8 pr-16 py-2.5 bg-black/60 border rounded-xl text-sm font-bold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78] ${
                    errors.dailyBudget ? 'border-rose-500' : 'border-white/10'
                  }`}
                />
                <span className="absolute right-3 top-2.5 text-xs text-zinc-500">/ day</span>
              </div>
              {errors.dailyBudget && <p className="text-[11px] text-rose-400">{errors.dailyBudget}</p>}
            </div>

            {/* Food Allergies & Dietary Restrictions (Optional) */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#a4ff78]" />
                  <span>Food Allergies &amp; Dietary Restrictions</span>
                  <span className="text-zinc-500 font-normal">(optional)</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {allergyChips.map((chip) => {
                  const selected = allergies.includes(chip);
                  return (
                    <button
                      type="button"
                      key={chip}
                      onClick={() => toggleAllergy(chip)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                        selected
                          ? 'bg-rose-500/20 border-rose-500/50 text-rose-200 font-bold'
                          : 'bg-black/50 border-white/10 text-zinc-300 hover:bg-white/5'
                      }`}
                    >
                      {selected ? `✕ Avoid ${chip}` : `+ ${chip}`}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setAvoidAddedSugar((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                    avoidAddedSugar
                      ? 'bg-[#a4ff78]/20 border-[#a4ff78] text-[#a4ff78] font-bold'
                      : 'bg-black/50 border-white/10 text-zinc-300 hover:bg-white/5'
                  }`}
                >
                  {avoidAddedSugar ? '✓ Avoid Added Sugar' : '+ Avoid Added Sugar'}
                </button>
                <button
                  type="button"
                  onClick={() => setLowSaltDiet((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                    lowSaltDiet
                      ? 'bg-[#a4ff78]/20 border-[#a4ff78] text-[#a4ff78] font-bold'
                      : 'bg-black/50 border-white/10 text-zinc-300 hover:bg-white/5'
                  }`}
                >
                  {lowSaltDiet ? '✓ Low-Salt Diet' : '+ Low-Salt Diet'}
                </button>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Other foods to avoid or restrictions (comma-separated, e.g. Mushroom, Mustard, Lactose)"
                  value={customAvoidText}
                  onChange={(e) => setCustomAvoidText(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>
            </div>

            {/* Subsection: Health Conditions & Special Dietary Needs */}
            <div className="space-y-4 pt-4 border-t border-white/10">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#a4ff78]/10 border border-[#a4ff78]/25 text-[#a4ff78] flex items-center justify-center shrink-0 mt-0.5">
                    <HeartPulse className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-white font-manrope">
                      Health Conditions &amp; Special Dietary Needs{' '}
                      <span className="text-zinc-500 font-normal text-[11px]">(optional)</span>
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Optional health context helps display relevant food &amp; wellness notes. Never mandatory.
                    </p>
                  </div>
                </div>
                {hasHealthConditions === 'yes' &&
                  (selectedHealthConditions.length > 0 ||
                    otherHealthCondition.trim() ||
                    doctorRecommendedDiet.trim() ||
                    doctorAvoidFoods.trim() ||
                    specialDietaryInstructions.trim()) && (
                    <button
                      type="button"
                      onClick={clearHealthDetails}
                      className="text-[11px] font-semibold text-zinc-400 hover:text-rose-300 transition shrink-0"
                    >
                      Clear selections
                    </button>
                  )}
              </div>

              {/* Health Condition Screening Question */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-zinc-200">
                  Do you have any existing health conditions that affect your food or diet?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setHasHealthConditions('no');
                      clearHealthDetails();
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      hasHealthConditions === 'no'
                        ? 'bg-[#a4ff78]/15 border-[#a4ff78] ring-1 ring-[#a4ff78]/40'
                        : 'bg-black/50 border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        No, I don&apos;t have any known health conditions.
                      </span>
                      {hasHealthConditions === 'no' && <Check className="w-4 h-4 text-[#a4ff78] shrink-0" />}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHasHealthConditions('yes')}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      hasHealthConditions === 'yes'
                        ? 'bg-[#a4ff78]/15 border-[#a4ff78] ring-1 ring-[#a4ff78]/40'
                        : 'bg-black/50 border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        Yes, I have a health condition.
                      </span>
                      {hasHealthConditions === 'yes' && <Check className="w-4 h-4 text-[#a4ff78] shrink-0" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* Conditional Details when "Yes" is selected */}
              {hasHealthConditions === 'yes' && (
                <div className="space-y-4 p-4 sm:p-5 rounded-2xl bg-black/40 border border-white/10">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-zinc-200">
                      Select any health conditions that apply <span className="text-zinc-500 font-normal">(select all that apply)</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {healthConditionOptions.map((cond) => {
                        const selected = selectedHealthConditions.includes(cond.id);
                        return (
                          <button
                            type="button"
                            key={cond.id}
                            onClick={() => toggleHealthCondition(cond.id)}
                            className={`px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition flex items-center justify-between gap-2 ${
                              selected
                                ? 'bg-[#a4ff78]/15 border-[#a4ff78] text-[#a4ff78] font-bold'
                                : 'bg-black/50 border-white/10 text-zinc-300 hover:bg-white/5'
                            }`}
                          >
                            <span className="leading-snug">{cond.label}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#a4ff78] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Other Health Conditions Optional Input */}
                  <div>
                    <label htmlFor="setup-other-health" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Other health conditions (optional)
                    </label>
                    <input
                      id="setup-other-health"
                      type="text"
                      placeholder="Specify any other condition or context (optional)"
                      value={otherHealthCondition}
                      onChange={(e) => setOtherHealthCondition(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                    />
                  </div>

                  {/* Additional Optional Dietary Questions */}
                  <div className="space-y-3 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                      <Stethoscope className="w-3.5 h-3.5 text-[#a4ff78]" />
                      <span>Doctor &amp; Special Dietary Guidance (Optional)</span>
                    </div>

                    <div>
                      <label htmlFor="setup-doctor-diet" className="block text-xs font-semibold text-zinc-300 mb-1">
                        Are you following any doctor-recommended diet?
                      </label>
                      <input
                        id="setup-doctor-diet"
                        type="text"
                        placeholder="e.g. Low-sodium diet, DASH diet, diabetic-friendly meal spacing, or leave blank"
                        value={doctorRecommendedDiet}
                        onChange={(e) => setDoctorRecommendedDiet(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                      />
                    </div>

                    <div>
                      <label htmlFor="setup-doctor-avoid" className="block text-xs font-semibold text-zinc-300 mb-1">
                        Has your doctor advised you to avoid any specific foods?
                      </label>
                      <input
                        id="setup-doctor-avoid"
                        type="text"
                        placeholder="e.g. Refined sugar, fried foods, high-potassium foods, excess salt (optional)"
                        value={doctorAvoidFoods}
                        onChange={(e) => setDoctorAvoidFoods(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                      />
                    </div>

                    <div>
                      <label htmlFor="setup-special-diet-notes" className="block text-xs font-semibold text-zinc-300 mb-1">
                        Are there any special dietary instructions you want FitBudget to consider?
                      </label>
                      <input
                        id="setup-special-diet-notes"
                        type="text"
                        placeholder="e.g. Small frequent meals, soft/light foods, no spicy food (optional)"
                        value={specialDietaryInstructions}
                        onChange={(e) => setSpecialDietaryInstructions(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                      />
                    </div>
                  </div>

                  {/* Privacy & Explicit Consent Checkbox */}
                  <div className="p-3.5 rounded-xl bg-[#07100d] border border-white/10 space-y-2">
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={healthConsent}
                        onChange={(e) => setHealthConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-white/20 bg-black/60 text-[#a4ff78] focus:ring-[#a4ff78]"
                      />
                      <span className="text-xs text-zinc-200 leading-relaxed">
                        <strong className="text-white">Consent to save health details:</strong> I consent to FitBudget privately saving the health conditions and dietary guidance I entered above with my profile so my food preferences and safety notices stay up to date. You can edit or remove these anytime in Profile Settings.
                      </span>
                    </label>
                    <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 pl-6">
                      <Lock className="w-3 h-3 text-[#a4ff78] shrink-0" />
                      <span>
                        Stored privately with your profile only if consent is checked. Not shared with external AI services without consent.
                      </span>
                    </p>
                    {!healthConsent &&
                      (selectedHealthConditions.length > 0 ||
                        otherHealthCondition.trim() ||
                        doctorRecommendedDiet.trim() ||
                        doctorAvoidFoods.trim() ||
                        specialDietaryInstructions.trim()) && (
                        <p className="text-[11px] text-amber-300 pl-6">
                          Consent is currently unchecked — your selected health conditions will not be saved unless you check the consent box above.
                        </p>
                      )}
                  </div>
                </div>
              )}

              {/* Prominent Medical Disclaimer & Wellness Notice */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1 text-[11px] text-amber-100/90 leading-relaxed">
                  <p className="font-semibold text-amber-200">
                    FitBudget provides general wellness and nutrition information. If you have a medical condition or are undergoing treatment, consult your doctor or registered dietitian before following a diet plan.
                  </p>
                  <p className="text-amber-100/75">
                    Nutritional needs differ from person to person even with the same health condition. Please follow your doctor&apos;s or registered dietitian&apos;s advice alongside FitBudget.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Training & Schedule Accordion */}
          <div className="bg-[#0a1511]/80 rounded-3xl border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalSchedule((prev) => !prev)}
              className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-white/5 transition"
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-[#a4ff78]" />
                <div>
                  <span className="text-xs font-extrabold text-white block">
                    Workout Equipment, Schedule &amp; Email (Optional)
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Defaults: Home bodyweight · Beginner · 4 days/week · Evening workout (editable anytime)
                  </span>
                </div>
              </div>
              {showOptionalSchedule ? (
                <ChevronUp className="w-4 h-4 text-zinc-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              )}
            </button>

            {showOptionalSchedule && (
              <div className="p-6 pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Email (optional, to save &amp; reload later)</label>
                  <input
                    type="email"
                    placeholder="e.g. you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Available Equipment</label>
                  <select
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value as any)}
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value="home_no_equipment" className="bg-[#07100d]">Home / No Equipment (Bodyweight)</option>
                    <option value="dumbbells" className="bg-[#07100d]">Dumbbells at Home</option>
                    <option value="resistance_bands" className="bg-[#07100d]">Resistance Bands</option>
                    <option value="full_gym" className="bg-[#07100d]">Full Commercial Gym</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Training Experience</label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value as any)}
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value="beginner" className="bg-[#07100d]">Beginner (0–6 months)</option>
                    <option value="intermediate" className="bg-[#07100d]">Intermediate (6–24 months)</option>
                    <option value="advanced" className="bg-[#07100d]">Advanced (2+ years)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Workout Days / Week ({workoutDaysPerWeek})</label>
                  <select
                    value={workoutDaysPerWeek}
                    onChange={(e) => setWorkoutDaysPerWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    {[2, 3, 4, 5, 6].map((d) => (
                      <option key={d} value={d} className="bg-[#07100d]">{d} Days / Week</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Preferred Workout Time</label>
                  <select
                    value={preferredWorkoutTime}
                    onChange={(e) => setPreferredWorkoutTime(e.target.value as any)}
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                  >
                    <option value="morning" className="bg-[#07100d]">Morning</option>
                    <option value="afternoon" className="bg-[#07100d]">Afternoon</option>
                    <option value="evening" className="bg-[#07100d]">Evening</option>
                    <option value="night" className="bg-[#07100d]">Night</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-zinc-300 mb-1">Wake Time</label>
                    <input
                      type="time"
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-300 mb-1">Sleep Time</label>
                    <input
                      type="time"
                      value={sleepTime}
                      onChange={(e) => setSleepTime(e.target.value)}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Calculated Preview */}
          {livePreview && (
            <div className="bg-[#0a1511] rounded-3xl p-5 border border-[#a4ff78]/30 space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#a4ff78] font-mono block">
                Live Personalised Plan Preview
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">BMI</span>
                  <strong className="text-lg font-black text-white">{livePreview.bmi}</strong>
                  <span className="text-[10px] text-[#a4ff78] block">{livePreview.bmiCategory}</span>
                </div>
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">Target Calories</span>
                  <strong className="text-lg font-black text-white">{livePreview.targetCalories}</strong>
                  <span className="text-[10px] text-zinc-400 block">kcal / day</span>
                </div>
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">Target Protein</span>
                  <strong className="text-lg font-black text-[#a4ff78]">{livePreview.targetProteinGrams}g</strong>
                  <span className="text-[10px] text-zinc-400 block">/ day</span>
                </div>
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">Budget Ceiling</span>
                  <strong className="text-lg font-black text-amber-300">{currency}{livePreview.dailyBudget}</strong>
                  <span className="text-[10px] text-zinc-400 block">/ day max</span>
                </div>
              </div>
            </div>
          )}

          {submitError && (
            <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => setShowReturningLogin((v) => !v)}
              className="text-xs font-semibold text-zinc-400 hover:text-[#a4ff78] flex items-center gap-1.5 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Already have a saved FitBudget email? Sign in</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#a4ff78] hover:bg-[#8def5c] disabled:opacity-60 text-[#07100d] font-black text-sm shadow-xl shadow-[#a4ff78]/30 transition active:scale-95 flex items-center justify-center gap-2 font-manrope"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating Your Personalised Plan...' : 'Create My Personalised Plan & Open Dashboard'}</span>
            </button>
          </div>
        </form>

        {/* Optional Returning User Login Drawer */}
        {showReturningLogin && (
          <form
            onSubmit={handleReturningSignIn}
            className="bg-[#0a1511] rounded-2xl p-5 border border-white/10 space-y-3 max-w-md"
          >
            <h3 className="text-xs font-extrabold text-white">Sign in with your saved email</h3>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="you@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="flex-1 px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
              />
              <button
                type="submit"
                disabled={isLoggingIn}
                className="px-4 py-2 bg-[#a4ff78] text-[#07100d] font-extrabold text-xs rounded-xl"
              >
                {isLoggingIn ? 'Loading...' : 'Load Profile'}
              </button>
            </div>
            {loginError && <p className="text-[11px] text-rose-400">{loginError}</p>}
          </form>
        )}
      </div>
    </div>
  );
};
