import { EXERCISE_MOTIONS_PART_1 } from './exerciseMotionsPart1';
import { EXERCISE_MOTIONS_PART_2 } from './exerciseMotionsPart2';
import type { BodyPose, ExerciseMotionSpec, ExercisePropType } from './motionTypes';

export type { BodyPose, ExerciseMotionSpec, ExercisePropType };

export const EXERCISE_MOTIONS: Record<string, ExerciseMotionSpec> = {
  ...EXERCISE_MOTIONS_PART_1,
  ...EXERCISE_MOTIONS_PART_2,
};
