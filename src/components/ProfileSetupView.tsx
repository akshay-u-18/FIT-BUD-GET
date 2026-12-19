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
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 text-[#E8F5EE]">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        {/* Welcome Banner & Progress Tracker */}
        <div className="rounded-xl p-6 sm:p-8 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="kicker-label text-[#67E8F9]">
              Profile Setup · 3 Steps
            </span>
            <span className="stat-value text-xs font-bold text-[#A7F3D0]">
              {completedStepsCount} of 3 sections complete ({setupPercent}%)
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.1] text-balance">
              <span className="font-normal text-[#C7E8D5]">Welcome to </span>
              <span className="font-bold text-gradient-mint">FitBudget! </span>
              <span className="font-bold text-white">Let&apos;s build your </span>
              <span className="font-bold text-gradient-aqua">personalised fitness plan.</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#E8F5EE] leading-relaxed max-w-2xl">
              Complete your body metrics, goal, activity level, food preference, and daily budget below. FitBudget will immediately build your tailored dashboard, diet plan, workout split, daily routine, and food recommendations.
            </p>
          </div>

          {/* Step Completion Bar */}
          <div className="space-y-2.5 pt-1">
            <div className="w-full h-1.5 rounded-full bg-[#031912]/70 overflow-hidden">
              <div
                className="h-full bg-[#34D399] rounded-full transition-all duration-300"
                style={{ width: `${Math.max(8, setupPercent)}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-medium">
              <div className={`flex items-center gap-1.5 ${name.trim() && age && heightCm && weightKg ? 'text-[#34D399] font-semibold' : 'text-[#C7E8D5]'}`}>
                <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[11px] stat-value font-bold leading-none">1</span>
                <span className="font-display truncate">Body Metrics</span>
              </div>
              <div className={`flex items-center gap-1.5 ${goal && activityLevel ? 'text-[#34D399] font-semibold' : 'text-[#C7E8D5]'}`}>
                <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[11px] stat-value font-bold leading-none">2</span>
                <span className="font-display truncate">Goal &amp; Activity</span>
              </div>
              <div className={`flex items-center gap-1.5 ${foodPreference && dailyBudget ? 'text-[#34D399] font-semibold' : 'text-[#C7E8D5]'}`}>
                <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[11px] stat-value font-bold leading-none">3</span>
                <span className="font-display truncate">Diet &amp; Budget</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Setup Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Section 1: Basic Body & Identity Info */}
          <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-6 sm:p-7 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#6EE7B7]/18">
              <div className="w-9 h-9 rounded-lg bg-[#083022]/60 border border-[#6EE7B7]/22 text-[#34D399] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  <span className="stat-value text-[#34D399]">01.</span> Personal &amp; <span className="text-[#A7F3D0]">Body Metrics</span>
                </h2>
                <p className="text-xs text-[#C7E8D5]">Used to calculate your BMI, resting metabolism (BMR), and daily calorie needs.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="setup-name" className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Name <span className="text-[#6EE7B7]">*</span>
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
                  className={`w-full px-3.5 py-2.5 bg-[#041D15]/68 border rounded-lg text-sm font-medium text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C] ${
                    errors.name ? 'border-rose-400' : 'border-[#6EE7B7]/28'
                  }`}
                />
                {errors.name && <p className="text-[11px] text-rose-300 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="setup-gender" className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Gender <span className="text-[#A7D7BE] font-normal">(optional)</span>
                </label>
                <select
                  id="setup-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-sm font-medium text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                >
                  <option value="prefer_not_to_say">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="setup-age" className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Age (years) <span className="text-[#6EE7B7]">*</span>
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
                  className={`w-full px-3.5 py-2.5 bg-[#041D15]/68 border rounded-lg text-sm font-semibold tabular-nums text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C] ${
                    errors.age ? 'border-rose-400' : 'border-[#6EE7B7]/28'
                  }`}
                />
                {errors.age && <p className="text-[11px] text-rose-300 mt-1">{errors.age}</p>}
              </div>

              <div>
                <label htmlFor="setup-height" className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Height (cm) <span className="text-[#6EE7B7]">*</span>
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
                    className={`w-full px-3.5 py-2.5 pr-10 bg-[#041D15]/68 border rounded-lg text-sm font-semibold tabular-nums text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C] ${
                      errors.heightCm ? 'border-rose-400' : 'border-[#6EE7B7]/28'
                    }`}
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-[#A7D7BE]">cm</span>
                </div>
                {errors.heightCm && <p className="text-[11px] text-rose-300 mt-1">{errors.heightCm}</p>}
              </div>

              <div>
                <label htmlFor="setup-weight" className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                  Weight (kg) <span className="text-[#6EE7B7]">*</span>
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
                    className={`w-full px-3.5 py-2.5 pr-10 bg-[#041D15]/68 border rounded-lg text-sm font-semibold tabular-nums text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C] ${
                      errors.weightKg ? 'border-rose-400' : 'border-[#6EE7B7]/28'
                    }`}
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-[#A7D7BE]">kg</span>
                </div>
                {errors.weightKg && <p className="text-[11px] text-rose-300 mt-1">{errors.weightKg}</p>}
              </div>
            </div>
          </div>

          {/* Section 2: Fitness Goal & Activity Level */}
          <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-6 sm:p-7 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#6EE7B7]/18">
              <div className="w-9 h-9 rounded-lg bg-[#083022]/60 border border-[#6EE7B7]/22 text-[#5EEAD4] flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  <span className="stat-value text-[#5EEAD4]">02.</span> Fitness Goal &amp; <span className="text-[#67E8F9]">Activity Level</span>
                </h2>
                <p className="text-xs text-[#C7E8D5]">Calibrates calorie surplus/deficit, protein ratio, workout split, and daily routine intensity.</p>
              </div>
            </div>

            {/* Fitness Goal Selection Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#A7F3D0]">
                Fitness Goal <span className="text-[#34D399]">*</span>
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
                      className={`p-4 rounded-xl border text-left transition ${
                        selected
                          ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-white'
                          : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#E8F5EE] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-base font-bold text-white">{opt.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#34D399]" />}
                      </div>
                      <span className="stat-value text-xs font-semibold text-[#5EEAD4] block mt-0.5">{opt.sub}</span>
                      <p className="text-xs text-[#C7E8D5] mt-1.5 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
              {errors.goal && <p className="text-[11px] text-rose-300">{errors.goal}</p>}
            </div>

            {/* Activity Level Selection Cards */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-semibold text-[#F2FBF6] flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>
                  Activity Level <span className="text-[#6EE7B7]">*</span>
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
                      className={`p-4 rounded-xl border text-left transition ${
                        selected
                          ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                          : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#F2FBF6]">{act.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#6EE7B7]" />}
                      </div>
                      <span className="text-xs font-semibold text-[#5EEAD4] block mt-0.5">{act.sub}</span>
                      <p className="text-xs text-[#A7D7BE] mt-1.5 leading-snug">{act.desc}</p>
                    </button>
                  );
                })}
              </div>
              {errors.activityLevel && <p className="text-[11px] text-rose-300">{errors.activityLevel}</p>}
            </div>
          </div>

          {/* Section 3: Diet Preference, Daily Budget & Restrictions */}
          <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-6 sm:p-7 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#6EE7B7]/18">
              <div className="w-9 h-9 rounded-lg bg-[#083022]/60 border border-[#6EE7B7]/22 text-[#A7F3D0] flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  <span className="stat-value text-[#BEF264]">03.</span> Food Preference, <span className="text-[#A7F3D0]">Daily Budget</span> &amp; Restrictions
                </h2>
                <p className="text-xs text-[#C7E8D5]">
                  Your meal plan and food recommendations strictly stay within your food rules and daily budget.
                </p>
              </div>
            </div>

            {/* Food Preference Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#A7F3D0]">
                Food Preference <span className="text-[#34D399]">*</span>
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
                      className={`p-4 rounded-xl border text-left transition ${
                        selected
                          ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-white'
                          : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#E8F5EE] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-base font-bold text-white">{fp.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#34D399]" />}
                      </div>
                      <p className="text-xs text-[#C7E8D5] mt-1 leading-snug">{fp.desc}</p>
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
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition ${
                    foodPreference === 'vegan'
                      ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 text-[#6EE7B7]'
                      : 'bg-[#041D15]/48 border-[#6EE7B7]/22 text-[#A7D7BE] hover:text-[#F2FBF6] hover:bg-[#083324]/65'
                  }`}
                >
                  {foodPreference === 'vegan'
                    ? '✓ Strict Vegan Selected (Plant-Only, No Dairy/Eggs/Meat)'
                    : 'Prefer 100% Vegan (Plant-Only)? Click here'}
                </button>
              </div>
              {errors.foodPreference && <p className="text-[11px] text-rose-300">{errors.foodPreference}</p>}
            </div>

            {/* Daily Food Budget */}
            <div className="space-y-2.5 pt-2">
              <label htmlFor="setup-budget" className="block text-xs font-semibold text-[#F2FBF6] flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>
                  Daily Food Budget ({currency}/day) <span className="text-[#6EE7B7]">*</span>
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
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition tabular-nums ${
                      Number(dailyBudget) === preset
                        ? 'bg-[#15803D] text-white border-[#4ADE80]/40 shadow-[0_4px_14px_rgba(2,18,12,0.3)]'
                        : 'bg-[#041D15]/48 border-[#6EE7B7]/22 text-[#ECFAF2] hover:bg-[#083324]/65'
                    }`}
                  >
                    {currency}{preset}/day
                  </button>
                ))}
              </div>

              <div className="relative max-w-xs">
                <span className="absolute left-3.5 top-2.5 text-[#6EE7B7] font-semibold">{currency}</span>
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
                  className={`w-full pl-8 pr-16 py-2.5 bg-[#041D15]/68 border rounded-lg text-sm font-semibold tabular-nums text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C] ${
                    errors.dailyBudget ? 'border-rose-400' : 'border-[#6EE7B7]/28'
                  }`}
                />
                <span className="absolute right-3 top-2.5 text-xs text-[#A7D7BE]">/ day</span>
              </div>
              {errors.dailyBudget && <p className="text-[11px] text-rose-300">{errors.dailyBudget}</p>}
            </div>

            {/* Food Allergies & Dietary Restrictions (Optional) */}
            <div className="space-y-3 pt-4 border-t border-[#6EE7B7]/18">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#F2FBF6] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#6EE7B7]" />
                  <span>Food Allergies &amp; Dietary Restrictions</span>
                  <span className="text-[#A7D7BE] font-normal">(optional)</span>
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
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                        selected
                          ? 'bg-rose-950/60 border-rose-400/35 text-rose-200'
                          : 'bg-[#041D15]/48 border-[#6EE7B7]/22 text-[#A7D7BE] hover:text-[#F2FBF6] hover:bg-[#083324]/65'
                      }`}
                    >
                      {selected ? `✕ Avoid ${chip}` : `+ ${chip}`}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setAvoidAddedSugar((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    avoidAddedSugar
                      ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 text-[#6EE7B7]'
                      : 'bg-[#041D15]/48 border-[#6EE7B7]/22 text-[#A7D7BE] hover:text-[#F2FBF6] hover:bg-[#083324]/65'
                  }`}
                >
                  {avoidAddedSugar ? '✓ Avoid Added Sugar' : '+ Avoid Added Sugar'}
                </button>
                <button
                  type="button"
                  onClick={() => setLowSaltDiet((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    lowSaltDiet
                      ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 text-[#6EE7B7]'
                      : 'bg-[#041D15]/48 border-[#6EE7B7]/22 text-[#A7D7BE] hover:text-[#F2FBF6] hover:bg-[#083324]/65'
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
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                />
              </div>
            </div>

            {/* Subsection: Health Conditions & Special Dietary Needs */}
            <div className="space-y-4 pt-4 border-t border-[#6EE7B7]/18">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#083022]/60 border border-[#6EE7B7]/22 text-[#6EE7B7] flex items-center justify-center shrink-0 mt-0.5">
                    <HeartPulse className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#F2FBF6]">
                      Health Conditions &amp; Special Dietary Needs{' '}
                      <span className="text-[#A7D7BE] font-normal text-xs">(optional)</span>
                    </h3>
                    <p className="text-xs text-[#A7D7BE] mt-0.5">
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
                      className="text-xs font-semibold text-[#A7D7BE] hover:text-rose-300 transition shrink-0"
                    >
                      Clear selections
                    </button>
                  )}
              </div>

              {/* Health Condition Screening Question */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#F2FBF6]">
                  Do you have any existing health conditions that affect your food or diet?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setHasHealthConditions('no');
                      clearHealthDetails();
                    }}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      hasHealthConditions === 'no'
                        ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                        : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F2FBF6]">
                        No, I don&apos;t have any known health conditions.
                      </span>
                      {hasHealthConditions === 'no' && <Check className="w-4 h-4 text-[#6EE7B7] shrink-0" />}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHasHealthConditions('yes')}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      hasHealthConditions === 'yes'
                        ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                        : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:border-[#6EE7B7]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F2FBF6]">
                        Yes, I have a health condition.
                      </span>
                      {hasHealthConditions === 'yes' && <Check className="w-4 h-4 text-[#6EE7B7] shrink-0" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* Conditional Details when "Yes" is selected */}
              {hasHealthConditions === 'yes' && (
                <div className="space-y-4 p-4 sm:p-5 rounded-xl bg-[#083022]/52 backdrop-blur-sm border border-[#6EE7B7]/22">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#F2FBF6]">
                      Select any health conditions that apply <span className="text-[#A7D7BE] font-normal">(select all that apply)</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {healthConditionOptions.map((cond) => {
                        const selected = selectedHealthConditions.includes(cond.id);
                        return (
                          <button
                            type="button"
                            key={cond.id}
                            onClick={() => toggleHealthCondition(cond.id)}
                            className={`px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition flex items-center justify-between gap-2 ${
                              selected
                                ? 'bg-[#0D4A35]/70 border-[#4ADE80]/75 text-[#F2FBF6] ring-1 ring-[#4ADE80]/20'
                                : 'bg-[#041D15]/50 border-[#6EE7B7]/22 text-[#C8E8D7] hover:text-[#F2FBF6] hover:bg-[#083324]/65'
                            }`}
                          >
                            <span className="leading-snug">{cond.label}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Other Health Conditions Optional Input */}
                  <div>
                    <label htmlFor="setup-other-health" className="block text-xs font-semibold text-[#F2FBF6] mb-1.5">
                      Other health conditions (optional)
                    </label>
                    <input
                      id="setup-other-health"
                      type="text"
                      placeholder="Specify any other condition or context (optional)"
                      value={otherHealthCondition}
                      onChange={(e) => setOtherHealthCondition(e.target.value)}
                      className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                    />
                  </div>

                  {/* Additional Optional Dietary Questions */}
                  <div className="space-y-3 pt-2 border-t border-[#6EE7B7]/18">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F2FBF6]">
                      <Stethoscope className="w-3.5 h-3.5 text-[#6EE7B7]" />
                      <span>Doctor &amp; Special Dietary Guidance (Optional)</span>
                    </div>

                    <div>
                      <label htmlFor="setup-doctor-diet" className="block text-xs font-medium text-[#A7D7BE] mb-1">
                        Are you following any doctor-recommended diet?
                      </label>
                      <input
                        id="setup-doctor-diet"
                        type="text"
                        placeholder="e.g. Low-sodium diet, DASH diet, diabetic-friendly meal spacing, or leave blank"
                        value={doctorRecommendedDiet}
                        onChange={(e) => setDoctorRecommendedDiet(e.target.value)}
                        className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                      />
                    </div>

                    <div>
                      <label htmlFor="setup-doctor-avoid" className="block text-xs font-medium text-[#A7D7BE] mb-1">
                        Has your doctor advised you to avoid any specific foods?
                      </label>
                      <input
                        id="setup-doctor-avoid"
                        type="text"
                        placeholder="e.g. Refined sugar, fried foods, high-potassium foods, excess salt (optional)"
                        value={doctorAvoidFoods}
                        onChange={(e) => setDoctorAvoidFoods(e.target.value)}
                        className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                      />
                    </div>

                    <div>
                      <label htmlFor="setup-special-diet-notes" className="block text-xs font-medium text-[#A7D7BE] mb-1">
                        Are there any special dietary instructions you want FitBudget to consider?
                      </label>
                      <input
                        id="setup-special-diet-notes"
                        type="text"
                        placeholder="e.g. Small frequent meals, soft/light foods, no spicy food (optional)"
                        value={specialDietaryInstructions}
                        onChange={(e) => setSpecialDietaryInstructions(e.target.value)}
                        className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                      />
                    </div>
                  </div>

                  {/* Privacy & Explicit Consent Checkbox */}
                  <div className="p-3.5 rounded-lg bg-[#041D15]/55 border border-[#6EE7B7]/22 space-y-2">
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={healthConsent}
                        onChange={(e) => setHealthConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#34D399]"
                      />
                      <span className="text-xs text-[#A7D7BE] leading-relaxed">
                        <strong className="text-[#F2FBF6]">Consent to save health details:</strong> I consent to FitBudget privately saving the health conditions and dietary guidance I entered above with my profile so my food preferences and safety notices stay up to date. You can edit or remove these anytime in Profile Settings.
                      </span>
                    </label>
                    <p className="text-[11px] text-[#A7D7BE] flex items-center gap-1.5 pl-6">
                      <Lock className="w-3 h-3 text-[#6EE7B7] shrink-0" />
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
              <div className="p-4 rounded-xl bg-amber-950/60 border border-amber-400/35 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs text-amber-100 leading-relaxed">
                  <p className="font-semibold text-amber-200">
                    FitBudget provides general wellness and nutrition information. If you have a medical condition or are undergoing treatment, consult your doctor or registered dietitian before following a diet plan.
                  </p>
                  <p className="text-amber-100/90">
                    Nutritional needs differ from person to person even with the same health condition. Please follow your doctor&apos;s or registered dietitian&apos;s advice alongside FitBudget.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Training & Schedule Accordion */}
          <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalSchedule((prev) => !prev)}
              className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#083022]/55 transition"
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-[#6EE7B7]" />
                <div>
                  <span className="text-xs font-bold text-[#F2FBF6] block">
                    Workout Equipment, Schedule &amp; Email (Optional)
                  </span>
                  <span className="text-xs text-[#A7D7BE]">
                    Defaults: Home bodyweight · Beginner · 4 days/week · Evening workout (editable anytime)
                  </span>
                </div>
              </div>
              {showOptionalSchedule ? (
                <ChevronUp className="w-4 h-4 text-[#A7D7BE]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#A7D7BE]" />
              )}
            </button>

            {showOptionalSchedule && (
              <div className="p-6 pt-4 border-t border-[#6EE7B7]/18 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#F2FBF6] mb-1">Email (optional, to save &amp; reload later)</label>
                  <input
                    type="email"
                    placeholder="e.g. you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#F2FBF6] mb-1">Available Equipment</label>
                  <select
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                  >
                    <option value="home_no_equipment">Home / No Equipment (Bodyweight)</option>
                    <option value="dumbbells">Dumbbells at Home</option>
                    <option value="resistance_bands">Resistance Bands</option>
                    <option value="full_gym">Full Commercial Gym</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#F2FBF6] mb-1">Training Experience</label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                  >
                    <option value="beginner">Beginner (0–6 months)</option>
                    <option value="intermediate">Intermediate (6–24 months)</option>
                    <option value="advanced">Advanced (2+ years)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#F2FBF6] mb-1">Workout Days / Week ({workoutDaysPerWeek})</label>
                  <select
                    value={workoutDaysPerWeek}
                    onChange={(e) => setWorkoutDaysPerWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                  >
                    {[2, 3, 4, 5, 6].map((d) => (
                      <option key={d} value={d}>{d} Days / Week</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#F2FBF6] mb-1">Preferred Workout Time</label>
                  <select
                    value={preferredWorkoutTime}
                    onChange={(e) => setPreferredWorkoutTime(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                    <option value="night">Night</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-[#F2FBF6] mb-1">Wake Time</label>
                    <input
                      type="time"
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                      className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#F2FBF6] mb-1">Sleep Time</label>
                    <input
                      type="time"
                      value={sleepTime}
                      onChange={(e) => setSleepTime(e.target.value)}
                      className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Calculated Preview */}
          {livePreview && (
            <div className="bg-[#083022]/55 backdrop-blur-md rounded-xl p-5 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-3">
              <span className="kicker-label text-[#5EEAD4] block">
                Live Personalised Plan Preview
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-lg bg-[#041D15]/55 border border-[#6EE7B7]/18">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">BMI</span>
                  <strong className="stat-value text-2xl font-extrabold text-white">{livePreview.bmi}</strong>
                  <span className="text-[11px] text-[#A7F3D0] font-semibold block">{livePreview.bmiCategory}</span>
                </div>
                <div className="p-3 rounded-lg bg-[#041D15]/55 border border-[#6EE7B7]/18">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">Target Calories</span>
                  <strong className="stat-value text-2xl font-extrabold text-[#BEF264]">{livePreview.targetCalories}</strong>
                  <span className="text-[11px] text-[#C7E8D5] block">kcal / day</span>
                </div>
                <div className="p-3 rounded-lg bg-[#041D15]/55 border border-[#6EE7B7]/18">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">Target Protein</span>
                  <strong className="stat-value text-2xl font-extrabold text-[#34D399]">{livePreview.targetProteinGrams}g</strong>
                  <span className="text-[11px] text-[#C7E8D5] block">/ day</span>
                </div>
                <div className="p-3 rounded-lg bg-[#041D15]/55 border border-[#6EE7B7]/18">
                  <span className="text-[11px] font-medium text-[#C7E8D5] block">Budget Ceiling</span>
                  <strong className="stat-value text-2xl font-extrabold text-[#5EEAD4]">{currency}{livePreview.dailyBudget}</strong>
                  <span className="text-[11px] text-[#C7E8D5] block">/ day max</span>
                </div>
              </div>
            </div>
          )}

          {submitError && (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-400/35 text-rose-200 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => setShowReturningLogin((v) => !v)}
              className="text-xs font-semibold text-[#A7D7BE] hover:text-[#6EE7B7] flex items-center gap-1.5 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Already have a saved FitBudget email? Sign in</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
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
            className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-5 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] space-y-3 max-w-md"
          >
            <h3 className="text-xs font-bold text-[#F2FBF6]">Sign in with your saved email</h3>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="you@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="flex-1 px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
              />
              <button
                type="submit"
                disabled={isLoggingIn}
                className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
              >
                {isLoggingIn ? 'Loading...' : 'Load Profile'}
              </button>
            </div>
            {loginError && <p className="text-[11px] text-rose-300">{loginError}</p>}
          </form>
        )}
      </div>
    </div>
  );
};
