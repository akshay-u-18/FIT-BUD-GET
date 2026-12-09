export type ExerciseCategory =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'legs'
  | 'core'
  | 'full_body'
  | 'stretching_mobility'
  | 'warmup_cooldown'
  | 'cardio';

export type EquipmentType = 'bodyweight' | 'dumbbells' | 'bands' | 'barbell' | 'gym';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type HighlightMuscleKey =
  | 'chest'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'deltoids_front'
  | 'deltoids_side'
  | 'deltoids_rear'
  | 'lats'
  | 'traps'
  | 'abs'
  | 'obliques'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves';

export interface ExperienceGuidance {
  sets: number;
  reps: string;
  restSeconds: number;
  tip: string;
}

export interface DetailedExercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscleGroup: string;
  difficulty: DifficultyLevel;
  isBeginnerFriendly: boolean;
  animationKey: string;
  targetMuscle: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: EquipmentType;
  equipmentDetails: string;
  beginnerAlternative: {
    name: string;
    description: string;
  };
  startingPosition: string;
  stepByStepInstructions: string[];
  experienceGuidance: {
    beginner: ExperienceGuidance;
    intermediate: ExperienceGuidance;
    advanced: ExperienceGuidance;
  };
  commonMistakes: string[];
  safetyGuidance: string;
  breathingPattern: string;
  highlightMuscles: {
    primary: HighlightMuscleKey[];
    secondary: HighlightMuscleKey[];
  };
}
