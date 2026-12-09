export interface BodyPose {
  head: [number, number];
  neck: [number, number];
  lShoulder: [number, number];
  rShoulder: [number, number];
  lElbow: [number, number];
  rElbow: [number, number];
  lHand: [number, number];
  rHand: [number, number];
  hipCenter: [number, number];
  lHip: [number, number];
  rHip: [number, number];
  lKnee: [number, number];
  rKnee: [number, number];
  lFoot: [number, number];
  rFoot: [number, number];
}

export type ExercisePropType =
  | 'none'
  | 'dumbbells'
  | 'single_dumbbell'
  | 'barbell'
  | 'band_underfoot'
  | 'band_anchor_front'
  | 'band_anchor_side'
  | 'band_overhead'
  | 'band_behind_back'
  | 'band_ankles'
  | 'bench_flat'
  | 'bench_incline'
  | 'bench_flat_db'
  | 'bench_incline_db'
  | 'bench_flat_bb'
  | 'chair_step'
  | 'pullup_bar'
  | 'parallel_bars'
  | 'leg_press_sled'
  | 'wall'
  | 'jump_rope'
  | 'towel_grip';

export interface ExerciseMotionSpec {
  id: string;
  view: 'front' | 'side' | 'floor_side' | 'bench_side' | 'bar_front';
  prop: ExercisePropType;
  cycleMs: number;
  startPose: BodyPose;
  peakPose: BodyPose;
  midPose?: BodyPose;
  altPeakPose?: BodyPose;
  /** Visual prop anchor or bench geometry overrides */
  anchorPoint?: [number, number];
  benchLine?: [number, number, number, number]; // x1, y1, x2, y2
  motionGuide: {
    pathType: 'arc' | 'linear' | 'circle' | 'pulse';
    from: [number, number];
    to: [number, number];
    ctrl?: [number, number];
  };
  phaseLabels: [string, string];
}
