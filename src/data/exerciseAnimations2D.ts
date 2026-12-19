import { ExerciseAnimation2DSpec } from './characterRig2D';
import { EXERCISE_ANIMATIONS_UPPER_2D } from './exerciseAnimationsUpper2D';
import { EXERCISE_ANIMATIONS_LOWER_2D } from './exerciseAnimationsLower2D';

export const EXERCISE_ANIMATIONS_2D: Record<string, ExerciseAnimation2DSpec> = {
  ...EXERCISE_ANIMATIONS_UPPER_2D,
  ...EXERCISE_ANIMATIONS_LOWER_2D,
};

export function getExerciseAnimation2D(idOrKey?: string): ExerciseAnimation2DSpec {
  if (idOrKey) {
    const clean = idOrKey.trim().toLowerCase();
    if (EXERCISE_ANIMATIONS_2D[clean]) {
      return EXERCISE_ANIMATIONS_2D[clean];
    }
  }
  return EXERCISE_ANIMATIONS_2D['bw-squat'];
}
