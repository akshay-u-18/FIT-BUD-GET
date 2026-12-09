import { EXERCISE_CATALOG_PART_1 } from './exerciseCatalogPart1';
import { EXERCISE_CATALOG_PART_2 } from './exerciseCatalogPart2';
import type {
  DetailedExercise,
  DifficultyLevel,
  EquipmentType,
  ExerciseCategory,
  ExperienceGuidance,
  HighlightMuscleKey,
} from './exerciseTypes';

export type {
  DetailedExercise,
  DifficultyLevel,
  EquipmentType,
  ExerciseCategory,
  ExperienceGuidance,
  HighlightMuscleKey,
};

export const DETAILED_EXERCISE_LIBRARY: DetailedExercise[] = [
  ...EXERCISE_CATALOG_PART_1,
  ...EXERCISE_CATALOG_PART_2,
];

export const EXERCISE_CATEGORY_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Categories' },
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'biceps', label: 'Biceps' },
  { id: 'triceps', label: 'Triceps' },
  { id: 'forearms', label: 'Forearms' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Core & Abs' },
  { id: 'full_body', label: 'Full-Body' },
  { id: 'bodyweight_only', label: 'Bodyweight' },
  { id: 'dumbbells_only', label: 'Dumbbell' },
  { id: 'bands_only', label: 'Resistance Band' },
  { id: 'stretching_mobility', label: 'Stretching & Mobility' },
  { id: 'warmup_cooldown', label: 'Warm-up & Cool-down' },
  { id: 'beginner_friendly', label: 'Beginner-Friendly' },
  { id: 'cardio', label: 'Cardio' },
];

export const MUSCLE_GROUP_OPTIONS: string[] = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Legs',
  'Core',
  'Full Body',
  'Mobility',
  'Warm-up & Cool-down',
  'Cardio',
];

export const EQUIPMENT_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Equipment' },
  { id: 'bodyweight', label: 'Bodyweight (No Equipment)' },
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'bands', label: 'Resistance Bands' },
  { id: 'barbell', label: 'Barbell' },
  { id: 'gym', label: 'Gym Machine / Station' },
];

export const DIFFICULTY_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];
