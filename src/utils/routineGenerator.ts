import { DailyRoutineEvent, MealPlan, WorkoutDayPlan } from '../../server/db';

export interface RoutineGeneratorInput {
  wakeTime: string; // '07:00'
  sleepTime: string; // '22:30'
  workStartTime: string; // '09:00'
  workEndTime: string; // '17:00'
  preferredWorkoutTime: 'morning' | 'afternoon' | 'evening' | 'night';
  workoutDurationMinutes: number; // 45
  goal?: 'maintain_weight' | 'lose_weight' | 'gain_weight' | 'improve_general_fitness';
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  meals?: MealPlan[];
  workoutSplit?: WorkoutDayPlan[];
}

function timeToMinutes(t: string): number {
  const [h, m] = (t || '07:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(mins: number): string {
  let m = mins % (24 * 60);
  if (m < 0) m += 24 * 60;
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
}

function summarizeMeal(meal?: MealPlan, fallbackText?: string): string {
  if (!meal || !meal.items || meal.items.length === 0) {
    return fallbackText || 'Balanced nutrition aligned with your daily calorie and budget goals.';
  }
  const names = meal.items.map((i) => i.name).slice(0, 3).join(' + ');
  return `${names} (${meal.totalCalories} kcal · ${meal.totalProtein}g protein · ₹${meal.totalCost})`;
}

export function generateDailyRoutine(input: RoutineGeneratorInput): DailyRoutineEvent[] {
  const wakeMins = timeToMinutes(input.wakeTime);
  const sleepMins = timeToMinutes(input.sleepTime);
  const workStartMins = timeToMinutes(input.workStartTime);
  const workEndMins = timeToMinutes(input.workEndTime);

  const bfastMeal = input.meals?.find((m) => m.name === 'Breakfast');
  const snack1Meal = input.meals?.find((m) => m.name === 'Mid-Morning Snack');
  const lunchMeal = input.meals?.find((m) => m.name === 'Lunch');
  const snack2Meal = input.meals?.find((m) => m.name === 'Evening Snack');
  const dinnerMeal = input.meals?.find((m) => m.name === 'Dinner');

  const todayIdx = (new Date().getDay() + 6) % 7;
  const todayWorkout = input.workoutSplit?.[todayIdx] || input.workoutSplit?.find((d) => !d.isRestDay);

  const goalLabel =
    input.goal === 'lose_weight'
      ? 'Fat Loss Focus'
      : input.goal === 'gain_weight'
      ? 'Muscle & Weight Gain Focus'
      : input.goal === 'maintain_weight'
      ? 'Weight Maintenance Focus'
      : 'General Fitness Focus';

  const events: DailyRoutineEvent[] = [];

  // 1. Wake up
  events.push({
    id: 'r-wake',
    time: input.wakeTime,
    title: 'Wake Up & Morning Hydration',
    type: 'wake',
    description: `Drink 500ml water + 5 mins mobility warm-up (${goalLabel}).`,
  });

  // Determine workout time
  let workoutMins = workEndMins + 45; // default evening
  if (input.preferredWorkoutTime === 'morning') {
    workoutMins = wakeMins + 40;
  } else if (input.preferredWorkoutTime === 'afternoon') {
    workoutMins = workStartMins + 240; // midday break
  } else if (input.preferredWorkoutTime === 'night') {
    workoutMins = sleepMins - 150;
  } else {
    workoutMins = Math.max(workEndMins + 30, wakeMins + 600);
  }

  // 2. Breakfast
  const breakfastMins =
    input.preferredWorkoutTime === 'morning'
      ? workoutMins + input.workoutDurationMinutes + 20
      : wakeMins + 35;
  events.push({
    id: 'r-bfast',
    time: minutesToTime(breakfastMins),
    title: 'Personalised Breakfast',
    type: 'meal',
    description: summarizeMeal(bfastMeal, 'Protein & complex carbs to fuel morning energy.'),
  });

  // 3. Work/College Block
  if (workStartMins > breakfastMins) {
    events.push({
      id: 'r-work1',
      time: input.workStartTime,
      title: 'Work / Study Productivity Block',
      type: 'work',
      description:
        input.activityLevel === 'sedentary'
          ? 'Desk focus block — stand, stretch, and take a 2-min walk every 45 mins.'
          : 'High priority focus block. Keep water bottle nearby and maintain posture.',
    });
  }

  // 4. Mid-morning snack
  events.push({
    id: 'r-snack1',
    time: minutesToTime(breakfastMins + 180),
    title: 'Mid-Morning Snack & Hydration',
    type: 'snack',
    description: summarizeMeal(snack1Meal, 'Budget high-protein snack + 300ml water.'),
  });

  // 5. Lunch
  const lunchMins = Math.min(workEndMins - 120, Math.max(breakfastMins + 300, 780));
  events.push({
    id: 'r-lunch',
    time: minutesToTime(lunchMins),
    title: 'Balanced Lunch',
    type: 'meal',
    description: summarizeMeal(lunchMeal, 'Wholesome lunch with lentils, grains, greens and protein.'),
  });

  // 6. Pre-workout / Evening snack
  if (input.preferredWorkoutTime !== 'morning') {
    const preWorkoutMins = workoutMins - 35;
    events.push({
      id: 'r-snack2',
      time: minutesToTime(preWorkoutMins),
      title: 'Evening / Pre-Workout Snack',
      type: 'snack',
      description: summarizeMeal(snack2Meal, 'Light energizer snack for sustained workout stamina.'),
    });
  }

  // 7. Workout
  const workoutTitle = todayWorkout && !todayWorkout.isRestDay
    ? `Workout: ${todayWorkout.focus}`
    : 'Scheduled Workout / Active Recovery';
  const workoutExercisePreview = todayWorkout?.exercises?.length
    ? `${todayWorkout.exercises.slice(0, 3).map((e) => e.name).join(', ')}${todayWorkout.exercises.length > 3 ? ` +${todayWorkout.exercises.length - 3} more` : ''}`
    : 'Active conditioning, mobility, and progressive sets';

  events.push({
    id: 'r-workout',
    time: minutesToTime(workoutMins),
    title: workoutTitle,
    type: 'workout',
    description: `${input.workoutDurationMinutes} mins session · ${workoutExercisePreview}.`,
  });

  // 8. Dinner
  const dinnerMins = Math.min(sleepMins - 120, workoutMins + input.workoutDurationMinutes + 75);
  events.push({
    id: 'r-dinner',
    time: minutesToTime(dinnerMins),
    title: 'Nutritious Dinner',
    type: 'meal',
    description: summarizeMeal(dinnerMeal, 'Clean protein, carbs and vegetables at least 2 hours before sleep.'),
  });

  // 9. Wind-down
  const windDownMins = sleepMins - 45;
  events.push({
    id: 'r-winddown',
    time: minutesToTime(windDownMins),
    title: 'Evening Wind-Down & Daily Check-In',
    type: 'winddown',
    description: 'Log today’s meals, water, and workout on FitBudget and prepare for tomorrow.',
  });

  // 10. Sleep
  events.push({
    id: 'r-sleep',
    time: input.sleepTime,
    title: 'Restful Sleep Target',
    type: 'sleep',
    description: '7.5 – 8 hours of restorative sleep for muscle recovery and metabolic balance.',
  });

  // Sort chronologically from wake
  events.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  return events;
}
