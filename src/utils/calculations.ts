/**
 * FitBudget Pure Calculation Engine
 * Separated from UI for unit testability, accuracy, and clear estimation disclaimers.
 * Note: These are scientific estimates based on standard clinical formulas (Mifflin-St Jeor),
 * not medical prescriptions.
 */

import { HealthInfo } from '../../server/db';

export interface CalculationInput {
  age: number;
  heightCm: number;
  weightKg: number;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goal: 'maintain_weight' | 'lose_weight' | 'gain_weight' | 'improve_general_fitness';
  budgetFrequency: 'daily' | 'weekly' | 'monthly';
  budgetAmount: number;
  workoutStatus?: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout';
  isWorkoutDay?: boolean;
  workoutDurationMinutes?: number;
  workoutType?: string;
  weeklyWorkoutDays?: number;
  healthInfo?: HealthInfo;
}

export interface CalculationResult {
  bmi: number;
  bmiCategory: string;
  bmiHealthTip: string;
  bmr: number;
  tdee: number;
  targetCalories: number;
  targetProteinGrams: number;
  targetCarbsGrams: number;
  targetFatGrams: number;
  targetFiberGrams: number;
  dailyBudget: number;
  weeklyBudget: number;
  monthlyBudget: number;
  calorieAdjustmentNote: string;
  proteinRatioNote: string;
  workoutStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout';
  isWorkoutDay: boolean;
  isAdolescent: boolean;
  adolescentAdvisory?: string;
  medicalSafetyNotice?: string;
  isEstimated: boolean;
  explanation: {
    bmrFormula: string;
    activityMultiplier: number;
    activityDescription: string;
    goalStrategy: string;
    macroDistribution: string;
  };
}

/**
 * Calculates BMI (Body Mass Index)
 */
export function calculateBMI(weightKg: number, heightCm: number): { bmi: number; category: string; tip: string } {
  if (heightCm <= 0 || weightKg <= 0) return { bmi: 0, category: 'Invalid input', tip: '' };
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  let category = 'Normal weight';
  let tip = 'Your BMI is in a healthy range. Focus on nutrient balance and strength.';

  if (bmi < 18.5) {
    category = 'Underweight (< 18.5)';
    tip = 'Consider a gentle caloric surplus with nutrient-dense, protein-rich foods to build healthy muscle.';
  } else if (bmi <= 24.9) {
    category = 'Normal weight (18.5 – 24.9)';
    tip = 'Healthy baseline. Focus on regular exercise, wholesome food, and progressive fitness.';
  } else if (bmi <= 29.9) {
    category = 'Overweight (25.0 – 29.9)';
    tip = 'A gradual, sustainable caloric deficit paired with daily movement will improve wellness.';
  } else {
    category = 'Obesity range (≥ 30.0)';
    tip = 'Prioritize gradual lifestyle improvements and consult a qualified physician or dietitian.';
  }

  return { bmi, category, tip };
}

/**
 * Calculates BMR using the Mifflin-St Jeor formula
 */
export function calculateBMR(weightKg: number, heightCm: number, age: number, gender?: string): number {
  // Mifflin-St Jeor equation
  let base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (gender === 'male') {
    base += 5;
  } else if (gender === 'female') {
    base -= 161;
  } else {
    // Average of male (+5) and female (-161) is -78
    base -= 78;
  }
  return Math.round(Math.max(800, base));
}

/**
 * Activity multipliers
 */
export const ACTIVITY_MULTIPLIERS = {
  sedentary: { multiplier: 1.2, name: 'Sedentary (desk job, little to no exercise)' },
  lightly_active: { multiplier: 1.375, name: 'Lightly Active (light exercise 1–3 days/week)' },
  moderately_active: { multiplier: 1.55, name: 'Moderately Active (moderate exercise 3–5 days/week)' },
  very_active: { multiplier: 1.725, name: 'Very Active (hard exercise 6–7 days/week)' },
};

/**
 * Full fitness & nutrition calculator with safe boundaries
 */
export function calculatePersonalizedPlan(input: CalculationInput): CalculationResult {
  const { bmi, category: bmiCategory, tip: bmiHealthTip } = calculateBMI(input.weightKg, input.heightCm);
  const bmr = calculateBMR(input.weightKg, input.heightCm, input.age, input.gender);

  // Normalize workout status: 4 requested states
  let workoutStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' = 'workout_day';
  if (input.workoutStatus) {
    workoutStatus = input.workoutStatus;
  } else if (input.isWorkoutDay === false) {
    workoutStatus = 'rest_day';
  } else {
    workoutStatus = 'workout_day';
  }

  const isWorkoutDay = workoutStatus === 'workout_day';
  const workoutDuration = input.workoutDurationMinutes || 45;
  const isAdolescent = input.age > 0 && input.age < 18;

  // Baseline lifestyle multiplier without workout session
  const act = ACTIVITY_MULTIPLIERS[input.activityLevel] || ACTIVITY_MULTIPLIERS.moderately_active;
  let tdee = Math.round(bmr * act.multiplier);

  let calorieAdjustmentNote = 'Maintenance calories: estimated energy in matches energy out.';
  let goalStrategy = 'Sustaining body weight while refining body composition.';

  if (workoutStatus === 'workout_day') {
    // 1. Full planned workout day: fuels workout session expenditure & glycogen replenishment
    const workoutKcal = Math.round(Math.min(300, Math.max(120, workoutDuration * 4.0)));
    tdee = Math.round(tdee + workoutKcal * 0.4);
    calorieAdjustmentNote = 'Full workout day: Training expenditure & post-exercise glycogen replenishment fully accounted for.';
  } else if (workoutStatus === 'rest_day') {
    // 2. Rest day: adjusts to restful baseline activity & muscle tissue remodeling
    tdee = Math.max(Math.round(bmr * 1.25), Math.round(tdee - 180));
    calorieAdjustmentNote = 'Rest day recovery calories: Calibrated for metabolic repair and lean mass retention without excess surplus.';
  } else if (workoutStatus === 'light_activity') {
    // 3. Light activity only: gentle walk, mobility, or casual movement (~60-90 kcal)
    tdee = Math.max(Math.round(bmr * 1.30), Math.round(tdee - 90));
    calorieAdjustmentNote = 'Light activity day: Sustains low-intensity movement (walks, stretching, mobility) with steady stamina.';
  } else if (workoutStatus === 'unsure') {
    // 4. Unsure: balanced moderate baseline that accommodates either outcome without over/under-fueling
    tdee = Math.max(Math.round(bmr * 1.30), Math.round(tdee - 50));
    calorieAdjustmentNote = 'Flexible day (unsure): Balanced nutrition baseline that adapts whether you choose light movement or take extra rest.';
  } else {
    // Missed workout fallback
    tdee = Math.max(Math.round(bmr * 1.28), Math.round(tdee - 130));
    calorieAdjustmentNote = 'Missed workout adjustment: Session exercise calories gently removed, but recovery nutrition and protein are preserved.';
  }

  // Target calories with safety guardrails (never extreme deficit/surplus)
  let targetCalories = tdee;

  if (isAdolescent) {
    // Adolescent safety: NEVER apply adult crash deficits or restrictive targets
    targetCalories = Math.max(1650, tdee);
    calorieAdjustmentNote = 'Adolescent growth & vitality focus: Energy intake set to fully support natural physical growth, micronutrient density, and active daily performance.';
    goalStrategy = 'Healthy growth, metabolic energy, and balanced adolescent development.';
  } else if (input.goal === 'lose_weight') {
    // Safe moderate deficit: ~15-20% deficit, max 450 kcal (never extreme crash restriction)
    const deficit = Math.min(450, Math.max(250, Math.round(tdee * 0.16)));
    targetCalories = Math.max(1300, tdee - deficit);
    calorieAdjustmentNote = workoutStatus === 'workout_day'
      ? `Moderate safe deficit (-${deficit} kcal/day) fueling workout exertion while supporting sustainable fat loss.`
      : workoutStatus === 'light_activity'
      ? `Light activity deficit (-${deficit - 30} kcal/day) supporting active mobility.`
      : workoutStatus === 'unsure'
      ? `Flexible deficit (-${deficit - 20} kcal/day) keeping energy steady.`
      : `Rest-day deficit (-${deficit - 50} kcal/day) maintaining metabolic rate and recovery without extreme restriction.`;
    goalStrategy = 'Gentle deficit prioritizing satiety, energy, and muscle retention.';
  } else if (input.goal === 'gain_weight') {
    // Safe moderate surplus: ~200-350 kcal
    const surplus = workoutStatus === 'workout_day' ? 350 : workoutStatus === 'light_activity' ? 260 : 200;
    targetCalories = tdee + surplus;
    calorieAdjustmentNote = workoutStatus === 'workout_day'
      ? `Workout surplus (+${surplus} kcal/day) to fuel progressive training and muscle protein synthesis.`
      : `Recovery surplus (+${surplus} kcal/day) to sustain tissue rebuilding.`;
    goalStrategy = 'Caloric surplus with protein emphasis to fuel recovery.';
  } else if (input.goal === 'improve_general_fitness') {
    targetCalories = workoutStatus === 'workout_day' ? tdee : workoutStatus === 'light_activity' ? Math.round(tdee * 0.98) : Math.round(tdee * 0.96);
    calorieAdjustmentNote = workoutStatus === 'workout_day'
      ? 'Balanced energy intake supporting active workout stamina and cardiovascular health.'
      : 'Calibrated for systemic recovery and metabolic wellness.';
    goalStrategy = 'Balanced energy balance supporting steady physical progression.';
  }

  // Medical conditions check & safety adjustments
  const conditions = input.healthInfo?.medicalConditions || [];
  const restrictions = input.healthInfo?.foodRestrictions || [];
  const hasKidneyCondition = conditions.some((c) => c.toLowerCase().includes('kidney'));
  const hasDiabetes = conditions.some((c) => c.toLowerCase().includes('diabetes') || c.toLowerCase().includes('prediabetes') || c.toLowerCase().includes('blood sugar')) || restrictions.includes('avoid_added_sugar');
  const hasHeartOrCholesterol = conditions.some((c) => c.toLowerCase().includes('heart') || c.toLowerCase().includes('cholesterol'));
  const hasHighBP = conditions.some((c) => c.toLowerCase().includes('blood pressure') || c.toLowerCase().includes('pressure')) || restrictions.includes('low_salt');
  const hasCancer = conditions.some((c) => c.toLowerCase().includes('cancer'));
  const hasDoctorPrescribed = Boolean(input.healthInfo?.doctorInstructions?.trim() || restrictions.includes('doctor_prescribed'));

  let medicalSafetyNotice: string | undefined;
  if (hasKidneyCondition) {
    medicalSafetyNotice = 'Kidney Health Notice: High protein loads can strain compromised kidneys. Protein intake is safely capped at moderate baseline levels (~0.8–1.0 g/kg, maximum 75g). Please follow your nephrologist or renal dietitian’s specific guidelines.';
  } else if (hasDoctorPrescribed) {
    medicalSafetyNotice = `Clinical Prescription Notice: Your doctor-prescribed dietary instructions take top priority over standard fitness targets: "${input.healthInfo?.doctorInstructions || 'Adhering to medical directions'}".`;
  } else if (hasDiabetes) {
    medicalSafetyNotice = 'Blood Sugar Management Notice: Focuses on complex carbohydrates, unrefined whole grains, and dietary fiber rather than extreme carb elimination. Avoids added sugars and distributes steady fuel across meals.';
  } else if (hasHeartOrCholesterol) {
    medicalSafetyNotice = 'Cardioprotective Nutrition Notice: Emphasizes heart-healthy soluble fiber (oats, legumes), lean plant proteins, and heart-friendly unsaturated fats while limiting heavy saturated fats.';
  } else if (hasHighBP) {
    medicalSafetyNotice = 'Low-Sodium Dietary Notice: Prepared with wholesome natural foods, fresh produce, and herbs to support healthy blood pressure without excess sodium.';
  } else if (hasCancer) {
    medicalSafetyNotice = 'Oncology Nutrition Notice: Nutritional needs during or following cancer treatment vary widely. FitBudget provides general energy planning only; always consult your oncology care team or clinical dietitian.';
  } else if (conditions.length > 0 && !conditions.includes('none') && !conditions.includes('None')) {
    medicalSafetyNotice = 'General Health Notice: FitBudget is a fitness and nutrition planner, not a medical treatment system. Please consult your physician before making major dietary adjustments.';
  }

  // Target Protein (grams per kg of bodyweight)
  let proteinPerKg = 1.4;
  if (hasKidneyCondition) {
    // Kidney safety: Moderate safe protein between 0.8 and 1.0 g/kg, avoiding high-protein strain
    proteinPerKg = 0.9;
  } else if (isAdolescent) {
    proteinPerKg = 1.3;
  } else if (input.goal === 'lose_weight') {
    proteinPerKg = workoutStatus === 'workout_day' ? 1.8 : 1.6;
  } else if (input.goal === 'gain_weight') {
    proteinPerKg = workoutStatus === 'workout_day' ? 1.7 : 1.5;
  } else {
    proteinPerKg = workoutStatus === 'workout_day' ? 1.5 : 1.4;
  }

  // Cap protein safely: if kidney condition, hard max 75g; otherwise between 55g and 180g
  const maxProteinCap = hasKidneyCondition ? 75 : 180;
  const minProteinCap = hasKidneyCondition ? 45 : 55;
  const targetProteinGrams = Math.round(Math.min(maxProteinCap, Math.max(minProteinCap, input.weightKg * proteinPerKg)));

  const proteinRatioNote = workoutStatus === 'workout_day'
    ? `Workout Day: ${proteinPerKg}g per kg (${targetProteinGrams}g total) for training performance and recovery.`
    : workoutStatus === 'light_activity'
    ? `Light Activity: ${proteinPerKg}g per kg (${targetProteinGrams}g total) sustaining active tissue turnover.`
    : workoutStatus === 'unsure'
    ? `Flexible Day: ${proteinPerKg}g per kg (${targetProteinGrams}g total) maintaining stable nitrogen balance.`
    : `Rest Day: ${proteinPerKg}g per kg (${targetProteinGrams}g total) for muscle repair and maintenance.`;

  // Fat target: ~25% of total calories (9 kcal/g)
  const targetFatCalories = targetCalories * 0.25;
  const targetFatGrams = Math.round(targetFatCalories / 9);

  // Carbs target: Remaining calories (4 kcal/g)
  const remainingCaloriesForCarbs = Math.max(0, targetCalories - (targetProteinGrams * 4 + targetFatGrams * 9));
  const targetCarbsGrams = Math.round(remainingCaloriesForCarbs / 4);

  // Fiber target: 28-32g daily
  const targetFiberGrams = 28;

  // Budget conversions
  let dailyBudget = input.budgetAmount;
  let weeklyBudget = input.budgetAmount * 7;
  let monthlyBudget = input.budgetAmount * 30;

  if (input.budgetFrequency === 'weekly') {
    dailyBudget = Math.round(input.budgetAmount / 7);
    weeklyBudget = input.budgetAmount;
    monthlyBudget = Math.round((input.budgetAmount / 7) * 30);
  } else if (input.budgetFrequency === 'monthly') {
    dailyBudget = Math.round(input.budgetAmount / 30);
    weeklyBudget = Math.round((input.budgetAmount / 30) * 7);
    monthlyBudget = input.budgetAmount;
  }

  const adolescentAdvisory = isAdolescent
    ? 'Adolescent Nutrition Guidance: For individuals under 18, nutrition targets prioritize healthy growth, bone density, micronutrient sufficiency, and safe energy balance rather than adult weight-loss restrictions. For personalized clinical advice, consult a qualified healthcare provider.'
    : undefined;

  return {
    bmi,
    bmiCategory,
    bmiHealthTip,
    bmr,
    tdee,
    targetCalories,
    targetProteinGrams,
    targetCarbsGrams,
    targetFatGrams,
    targetFiberGrams,
    dailyBudget,
    weeklyBudget,
    monthlyBudget,
    calorieAdjustmentNote,
    proteinRatioNote,
    workoutStatus,
    isWorkoutDay,
    isAdolescent,
    adolescentAdvisory,
    medicalSafetyNotice,
    isEstimated: true,
    explanation: {
      bmrFormula: 'Mifflin-St Jeor formula (10 × wt + 6.25 × ht - 5 × age + gender offset)',
      activityMultiplier: act.multiplier,
      activityDescription: workoutStatus === 'workout_day'
        ? `${act.name} + ${workoutDuration}m workout session`
        : workoutStatus === 'light_activity'
        ? `${act.name} (Light Activity Day: walks, stretching, casual movement)`
        : workoutStatus === 'unsure'
        ? `${act.name} (Flexible Activity Day)`
        : workoutStatus === 'missed_workout'
        ? `${act.name} (Planned Workout Missed — Recovery Maintained)`
        : `${act.name} (Rest & Recovery Day)`,
      goalStrategy,
      macroDistribution: `Protein: ~${Math.round((targetProteinGrams * 400) / targetCalories)}%, Fats: ~25%, Carbs: ~${Math.round((targetCarbsGrams * 400) / targetCalories)}%`,
    },
  };
}
