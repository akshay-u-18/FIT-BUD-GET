import { WorkoutDayPlan, WorkoutExercise } from '../../server/db';
import {
  DETAILED_EXERCISE_LIBRARY,
  DetailedExercise,
  EquipmentType,
  DifficultyLevel,
} from '../data/exerciseLibrary';

export interface WorkoutGeneratorInput {
  goal: 'maintain_weight' | 'lose_weight' | 'gain_weight' | 'improve_general_fitness';
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  experience: 'beginner' | 'intermediate' | 'advanced';
  equipment: 'full_gym' | 'dumbbells' | 'resistance_bands' | 'home_no_equipment';
  workoutDaysPerWeek: number; // 1-7
  availableMinutes: number; // 30, 45, 60
}

interface ExerciseLibraryItem {
  id: string;
  name: string;
  targetMuscle: string;
  equipment: EquipmentType;
  difficulty: DifficultyLevel;
  defaultSets: number;
  defaultReps: string;
  restSeconds: number;
  instructions: string;
}

export const EXERCISE_LIBRARY: ExerciseLibraryItem[] = DETAILED_EXERCISE_LIBRARY.map((item) => ({
  id: item.id,
  name: item.name,
  targetMuscle: item.targetMuscle,
  equipment: item.equipment,
  difficulty: item.difficulty,
  defaultSets: item.experienceGuidance.beginner.sets,
  defaultReps: item.experienceGuidance.beginner.reps,
  restSeconds: item.experienceGuidance.beginner.restSeconds,
  instructions: item.stepByStepInstructions.join(' '),
}));

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function generatePersonalizedWorkout(input: WorkoutGeneratorInput): WorkoutDayPlan[] {
  const daysPerWeek = Math.min(7, Math.max(1, input.workoutDaysPerWeek || 4));
  const activity = input.activityLevel || 'moderately_active';
  const isLowActivity = activity === 'sedentary' || activity === 'lightly_active';
  const isHighActivity = activity === 'very_active';
  const exp = input.experience || 'beginner';

  // Determine active workout day indices across Mon-Sun
  const activeDayIndices: number[] = [];
  if (daysPerWeek === 1) activeDayIndices.push(0);
  else if (daysPerWeek === 2) activeDayIndices.push(0, 3);
  else if (daysPerWeek === 3) activeDayIndices.push(0, 2, 4);
  else if (daysPerWeek === 4) activeDayIndices.push(0, 1, 3, 4);
  else if (daysPerWeek === 5) activeDayIndices.push(0, 1, 2, 3, 4);
  else if (daysPerWeek === 6) activeDayIndices.push(0, 1, 2, 3, 4, 5);
  else activeDayIndices.push(0, 1, 2, 3, 4, 5, 6);

  // Filter exercises strictly matching user's available equipment
  const equipmentFilteredPool = DETAILED_EXERCISE_LIBRARY.filter((ex) => {
    if (input.equipment === 'home_no_equipment') return ex.equipment === 'bodyweight';
    if (input.equipment === 'resistance_bands') return ex.equipment === 'bands' || ex.equipment === 'bodyweight';
    if (input.equipment === 'dumbbells') return ex.equipment === 'dumbbells' || ex.equipment === 'bodyweight';
    // full_gym has access to all modalities
    return true;
  });

  // Apply difficulty / activity-level safety prioritization
  const sortForUser = (list: DetailedExercise[]): DetailedExercise[] => {
    return [...list].sort((a, b) => {
      // Prioritize selected equipment over bodyweight fallback when user owns dumbbells/bands/gym
      const aEquipScore =
        input.equipment === 'dumbbells' && a.equipment === 'dumbbells'
          ? 2
          : input.equipment === 'resistance_bands' && a.equipment === 'bands'
          ? 2
          : input.equipment === 'full_gym' && (a.equipment === 'gym' || a.equipment === 'dumbbells')
          ? 2
          : 1;
      const bEquipScore =
        input.equipment === 'dumbbells' && b.equipment === 'dumbbells'
          ? 2
          : input.equipment === 'resistance_bands' && b.equipment === 'bands'
          ? 2
          : input.equipment === 'full_gym' && (b.equipment === 'gym' || b.equipment === 'dumbbells')
          ? 2
          : 1;
      if (aEquipScore !== bEquipScore) return bEquipScore - aEquipScore;

      // For low activity or beginner, favor beginner-friendly joint-safe movements
      if (exp === 'beginner' || isLowActivity) {
        const aSafe = a.isBeginnerFriendly || a.difficulty === 'beginner' ? 1 : 0;
        const bSafe = b.isBeginnerFriendly || b.difficulty === 'beginner' ? 1 : 0;
        if (aSafe !== bSafe) return bSafe - aSafe;
      }

      // For advanced/high activity, allow intermediate/advanced moves
      if (exp === 'advanced' || isHighActivity) {
        const scoreDiff = (d: string) => (d === 'advanced' ? 3 : d === 'intermediate' ? 2 : 1);
        return scoreDiff(b.difficulty) - scoreDiff(a.difficulty);
      }

      return 0;
    });
  };

  const pickByCategories = (
    categories: DetailedExercise['category'][],
    count: number,
    usedIds: Set<string>
  ): DetailedExercise[] => {
    const candidates = sortForUser(
      equipmentFilteredPool.filter(
        (ex) => categories.includes(ex.category) && !usedIds.has(ex.id)
      )
    );
    const chosen: DetailedExercise[] = [];
    for (const ex of candidates) {
      if (chosen.length >= count) break;
      usedIds.add(ex.id);
      chosen.push(ex);
    }
    return chosen;
  };

  const toWorkoutExercise = (item: DetailedExercise, daySeed: number): WorkoutExercise => {
    const baseGuidance = item.experienceGuidance[exp] || item.experienceGuidance.beginner;

    let sets = baseGuidance.sets;
    let reps = baseGuidance.reps;
    let restSeconds = baseGuidance.restSeconds;

    // Adapt prescription cleanly to Goal & Activity Level
    if (input.goal === 'lose_weight') {
      restSeconds = Math.max(30, Math.round(restSeconds * 0.75));
      if (!reps.includes('sec') && !reps.includes('min') && !reps.includes('15')) {
        reps = exp === 'beginner' ? '12-15 reps' : '15-18 reps';
      }
      if (isHighActivity) sets = Math.min(4, sets + 1);
    } else if (input.goal === 'gain_weight') {
      restSeconds = Math.min(105, Math.max(60, restSeconds + 15));
      if (!reps.includes('sec') && !reps.includes('min') && item.category !== 'core' && item.category !== 'warmup_cooldown') {
        reps = exp === 'beginner' ? '8-12 reps' : '8-10 heavy reps';
      }
      if (isHighActivity || exp !== 'beginner') {
        sets = Math.min(4, sets + 1);
      }
    } else {
      // maintain_weight / improve_general_fitness
      if (isLowActivity && sets > 3) sets = 3;
    }

    const estMinutes = Math.max(4, Math.round((sets * (40 + restSeconds)) / 60) + 1);

    return {
      id: `${item.id}-d${daySeed}`,
      exerciseId: item.id,
      name: item.name,
      targetMuscle: item.targetMuscle,
      sets,
      reps,
      restSeconds,
      estimatedMinutes: estMinutes,
      instructions: item.stepByStepInstructions.join(' '),
      equipmentNeeded: item.equipmentDetails || (item.equipment === 'bodyweight' ? 'None (Bodyweight)' : item.equipment),
      completed: false,
    };
  };

  // Determine target exercises per active session from activity + availableMinutes
  const baseCount =
    (input.availableMinutes || 45) >= 60 ? 6 : (input.availableMinutes || 45) <= 30 ? 4 : 5;
  const targetExCount = isLowActivity ? Math.max(4, baseCount - 1) : isHighActivity ? Math.min(6, baseCount + 1) : baseCount;

  const schedule: WorkoutDayPlan[] = DAYS.map((dayName, idx) => {
    const isActive = activeDayIndices.includes(idx);
    if (!isActive) {
      return {
        dayName,
        focus:
          input.goal === 'lose_weight'
            ? 'Active Recovery, Steps & Mobility'
            : input.goal === 'gain_weight'
            ? 'Muscle Recovery & Tissue Repair'
            : 'Active Rest & Mobility',
        isRestDay: true,
        exercises: [],
        estimatedTotalMinutes: 0,
      };
    }

    const activeOrder = activeDayIndices.indexOf(idx);
    const usedIds = new Set<string>();
    const picked: DetailedExercise[] = [];
    let focus = 'Full Body & Core';

    if (input.goal === 'lose_weight') {
      // Weight loss: blend warm-up + compound resistance + metabolic cardio + core
      const warmup = pickByCategories(['warmup_cooldown'], 1, usedIds);
      picked.push(...warmup);

      if (daysPerWeek >= 4 && activeOrder % 2 === 0) {
        focus = 'Fat Burn Upper Body & Cardio Conditioning';
        picked.push(...pickByCategories(['chest', 'back', 'shoulders'], 2, usedIds));
        picked.push(...pickByCategories(['cardio', 'full_body'], 2, usedIds));
        picked.push(...pickByCategories(['core'], 1, usedIds));
      } else if (daysPerWeek >= 4) {
        focus = 'Lower Body Metabolic Burn & Core';
        picked.push(...pickByCategories(['legs'], 2, usedIds));
        picked.push(...pickByCategories(['cardio', 'full_body'], 2, usedIds));
        picked.push(...pickByCategories(['core'], 1, usedIds));
      } else {
        focus = `Full Body Fat-Loss Circuit (${activeOrder === 0 ? 'A' : activeOrder === 1 ? 'B' : 'C'})`;
        picked.push(...pickByCategories(['legs', 'chest', 'back'], 2, usedIds));
        picked.push(...pickByCategories(['cardio', 'full_body'], 2, usedIds));
        picked.push(...pickByCategories(['core'], 1, usedIds));
      }
    } else if (input.goal === 'gain_weight') {
      // Weight gain: structured hypertrophy splits across major muscle groups
      if (daysPerWeek >= 4) {
        const mod = activeOrder % 3;
        if (mod === 0) {
          focus = 'Push Hypertrophy (Chest, Shoulders & Triceps)';
          picked.push(...pickByCategories(['chest'], 2, usedIds));
          picked.push(...pickByCategories(['shoulders'], 1, usedIds));
          picked.push(...pickByCategories(['triceps'], 2, usedIds));
        } else if (mod === 1) {
          focus = 'Pull Hypertrophy (Back, Biceps & Forearms)';
          picked.push(...pickByCategories(['back'], 2, usedIds));
          picked.push(...pickByCategories(['biceps'], 2, usedIds));
          picked.push(...pickByCategories(['forearms', 'core'], 1, usedIds));
        } else {
          focus = 'Leg Strength & Core Stability';
          picked.push(...pickByCategories(['legs'], 3, usedIds));
          picked.push(...pickByCategories(['core'], 2, usedIds));
        }
      } else {
        focus = `Full Body Muscle Growth (${activeOrder === 0 ? 'A' : activeOrder === 1 ? 'B' : 'C'})`;
        picked.push(...pickByCategories(['chest'], 1, usedIds));
        picked.push(...pickByCategories(['back'], 1, usedIds));
        picked.push(...pickByCategories(['legs'], 1, usedIds));
        picked.push(...pickByCategories(['shoulders', 'biceps', 'triceps'], 2, usedIds));
        picked.push(...pickByCategories(['core'], 1, usedIds));
      }
    } else {
      // Maintain weight / improve general fitness: balanced strength + cardio + mobility
      if (daysPerWeek >= 4 && activeOrder % 2 === 0) {
        focus = 'Upper Body Balance & Mobility';
        picked.push(...pickByCategories(['warmup_cooldown'], 1, usedIds));
        picked.push(...pickByCategories(['chest', 'back', 'shoulders'], 3, usedIds));
        picked.push(...pickByCategories(['core', 'stretching_mobility'], 1, usedIds));
      } else if (daysPerWeek >= 4) {
        focus = 'Lower Body, Core & Stamina';
        picked.push(...pickByCategories(['legs'], 2, usedIds));
        picked.push(...pickByCategories(['cardio', 'core'], 2, usedIds));
        picked.push(...pickByCategories(['stretching_mobility'], 1, usedIds));
      } else {
        focus = `Balanced Total Body & Mobility (${activeOrder === 0 ? 'A' : activeOrder === 1 ? 'B' : 'C'})`;
        picked.push(...pickByCategories(['warmup_cooldown'], 1, usedIds));
        picked.push(...pickByCategories(['legs', 'chest', 'back'], 2, usedIds));
        picked.push(...pickByCategories(['core', 'cardio'], 1, usedIds));
        picked.push(...pickByCategories(['stretching_mobility'], 1, usedIds));
      }
    }

    // Backfill up to targetExCount cleanly if any category lacked matches for current equipment
    if (picked.length < targetExCount) {
      picked.push(
        ...pickByCategories(
          ['full_body', 'core', 'legs', 'chest', 'back', 'stretching_mobility'],
          targetExCount - picked.length,
          usedIds
        )
      );
    }

    const finalExercises = picked
      .slice(0, targetExCount)
      .map((item) => toWorkoutExercise(item, idx));

    const estimatedTotalMinutes = finalExercises.reduce((acc, e) => acc + e.estimatedMinutes, 0);

    return {
      dayName,
      focus,
      isRestDay: false,
      exercises: finalExercises,
      estimatedTotalMinutes: Math.min(input.availableMinutes || 45, Math.max(20, estimatedTotalMinutes)),
    };
  });

  return schedule;
}

