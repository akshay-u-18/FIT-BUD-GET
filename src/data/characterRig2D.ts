export type Point2D = [number, number];

export type RigViewMode = 'side' | 'front';

export type RigAnchorMode =
  | 'feet'
  | 'jump'
  | 'floor_mat'
  | 'floor_plank_ik'
  | 'bench_supine'
  | 'bench_incline'
  | 'bench_sit'
  | 'bench_dip'
  | 'parallel_bars'
  | 'pullup_bar'
  | 'pullup_bar_side'
  | 'side_plank_ik'
  | 'wall_sit';

export type RigPropKind =
  | 'none'
  | 'mat'
  | 'dumbbells'
  | 'single_dumbbell'
  | 'barbell'
  | 'band_underfoot'
  | 'band_anchor_front'
  | 'band_anchor_high'
  | 'band_behind_back'
  | 'band_ankles'
  | 'bench_flat'
  | 'bench_incline'
  | 'box_step'
  | 'pullup_bar'
  | 'parallel_bars'
  | 'leg_press_machine'
  | 'wall'
  | 'jump_rope'
  | 'towel';

export interface RigKeyframe2D {
  /** Spine angle from hipCenter to shoulderCenter (deg: -90 = up, 0 = right, 180 = left) */
  torsoDeg: number;
  /** Head tilt relative to torso (deg) */
  headTiltDeg?: number;
  /** Front-view torso lean (-left/+right deg) & twist (-1..1) */
  torsoLeanDeg?: number;
  torsoTwist?: number;

  /** Upper arm angles from shoulder (deg: 90 = down, 0 = right/forward, -90 = up, 180 = left/back) */
  lArmDeg: number;
  rArmDeg: number;
  /** Anatomical elbow flexion (deg >= 0) */
  lElbowDeg: number;
  rElbowDeg: number;

  /** Thigh angles from hip (deg: 90 = down, 0 = forward/right, 180 = back/left) */
  lThighDeg: number;
  rThighDeg: number;
  /** Anatomical knee flexion (deg >= 0) */
  lKneeDeg: number;
  rKneeDeg: number;

  /** Optional horizontal hip shift from CENTER_X */
  hipX?: number;
  /** Optional vertical lift of the planted support foot (e.g. stepping onto a box) */
  supportLiftY?: number;
  /** Optional jump height above ground (px >= 0, used when anchor === 'jump') */
  jumpY?: number;
  /** Optional heel raise (px >= 0) */
  heelLift?: number;
  /** Optional lock feet horizontally around CENTER_X (or continuous blend 0..1) */
  lockFeetX?: boolean;
  lockFeetFactor?: number;
  /** Seated on mat in front view: shins foreshorten steeply toward camera so hips sit on mat */
  seatedMat?: boolean;

  /** Special plank/pushup IK fields (used when anchor === 'floor_plank_ik') */
  plankShoulderH?: number;
  plankHandX?: number;
  plankForearmDown?: boolean;
  plankKneesDown?: boolean;
  plankRearBoxFeet?: boolean;
  plankRightKneeDrive?: number; // 0..1
  plankLeftKneeDrive?: number; // 0..1
  plankPike?: boolean;

  /** Special pull-up / dip IK fields (used when anchor === 'pullup_bar' or 'parallel_bars' / 'bench_dip') */
  pullUpFraction?: number; // 0 = start/hang/top, 1 = peak pull or bottom dip
}

export interface ExerciseAnimation2DSpec {
  id: string;
  view: RigViewMode;
  facing?: 1 | -1; // 1 = right, -1 = left (side view)
  anchor: RigAnchorMode;
  prop: RigPropKind;
  cycleMs: number;
  keyframes: RigKeyframe2D[]; // 2+ keyframes forming a smooth loop or ping-pong
  loopStyle: 'pingpong' | 'cycle';
  /** When true, interpolate smoothly across segments without stopping velocity at every intermediate keyframe */
  continuousCycle?: boolean;
  phaseLabels: [string, string];
  guidePath: {
    type: 'arc' | 'linear' | 'circle';
    from: Point2D;
    to: Point2D;
    ctrl?: Point2D;
  };
  propAnchor?: Point2D;
}

export interface SolvedSkeleton2D {
  view: RigViewMode;
  facing: 1 | -1;
  head: Point2D;
  neckBase: Point2D;
  shMid: Point2D;
  lShoulder: Point2D;
  rShoulder: Point2D;
  lElbow: Point2D;
  rElbow: Point2D;
  lHand: Point2D;
  rHand: Point2D;
  hipCenter: Point2D;
  lHip: Point2D;
  rHip: Point2D;
  lKnee: Point2D;
  rKnee: Point2D;
  lFoot: Point2D;
  rFoot: Point2D;
  torsoDeg: number;
  headDeg: number;
  heelLift: number;
}

// Fixed anatomical proportions — invariant across every exercise & frame
export const RIG = {
  VIEW_W: 340,
  VIEW_H: 220,
  GROUND_Y: 188,
  CENTER_X: 170,
  TORSO: 46,
  NECK: 7.5,
  HEAD_DIST: 16.5,
  UPPER_ARM: 24,
  FOREARM: 22,
  THIGH: 29,
  SHIN: 27,
  FOOT_SOLE: 4,
  SH_HALF_W: 13.5,
  HIP_HALF_W: 8.5,
  BENCH_Y: 148,
  BAR_Y: 28,
} as const;

const DEG_TO_RAD = Math.PI / 180;

function polar(origin: Point2D, len: number, angleDeg: number): Point2D {
  const rad = angleDeg * DEG_TO_RAD;
  return [origin[0] + Math.cos(rad) * len, origin[1] + Math.sin(rad) * len];
}

export function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpAngleDeg(a: number, b: number, t: number): number {
  let diff = ((b - a + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return a + diff * t;
}

export function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function solveTwoBoneIK2D(
  root: Point2D,
  target: Point2D,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): [Point2D, Point2D] {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const rawD = Math.hypot(dx, dy);

  if (rawD < 0.5) {
    return [polar(root, len1, 90), target];
  }

  const maxReach = len1 + len2 - 0.1;
  let actualEnd = target;
  if (rawD > maxReach) {
    const ux = dx / rawD;
    const uy = dy / rawD;
    actualEnd = [root[0] + ux * maxReach, root[1] + uy * maxReach];
  }

  const edx = actualEnd[0] - root[0];
  const edy = actualEnd[1] - root[1];
  const d = Math.max(Math.abs(len1 - len2) + 0.2, Math.hypot(edx, edy));
  const ux = edx / d;
  const uy = edy / d;

  const cosAlpha = Math.max(-1, Math.min(1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d)));
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));
  const px = -uy * bendSign;
  const py = ux * bendSign;

  const mid: Point2D = [
    root[0] + (ux * cosAlpha + px * sinAlpha) * len1,
    root[1] + (uy * cosAlpha + py * sinAlpha) * len1,
  ];
  return [mid, actualEnd];
}

export function interpolateKeyframe2D(a: RigKeyframe2D, b: RigKeyframe2D, t: number): RigKeyframe2D {
  const aLock = a.lockFeetFactor ?? (a.lockFeetX ? 1 : 0);
  const bLock = b.lockFeetFactor ?? (b.lockFeetX ? 1 : 0);
  return {
    torsoDeg: lerpAngleDeg(a.torsoDeg, b.torsoDeg, t),
    headTiltDeg: lerpNum(a.headTiltDeg ?? 0, b.headTiltDeg ?? 0, t),
    torsoLeanDeg: lerpNum(a.torsoLeanDeg ?? 0, b.torsoLeanDeg ?? 0, t),
    torsoTwist: lerpNum(a.torsoTwist ?? 0, b.torsoTwist ?? 0, t),
    lArmDeg: lerpAngleDeg(a.lArmDeg, b.lArmDeg, t),
    rArmDeg: lerpAngleDeg(a.rArmDeg, b.rArmDeg, t),
    lElbowDeg: lerpNum(a.lElbowDeg, b.lElbowDeg, t),
    rElbowDeg: lerpNum(a.rElbowDeg, b.rElbowDeg, t),
    lThighDeg: lerpAngleDeg(a.lThighDeg, b.lThighDeg, t),
    rThighDeg: lerpAngleDeg(a.rThighDeg, b.rThighDeg, t),
    lKneeDeg: lerpNum(a.lKneeDeg, b.lKneeDeg, t),
    rKneeDeg: lerpNum(a.rKneeDeg, b.rKneeDeg, t),
    hipX: lerpNum(a.hipX ?? 0, b.hipX ?? 0, t),
    supportLiftY: lerpNum(a.supportLiftY ?? 0, b.supportLiftY ?? 0, t),
    jumpY: lerpNum(a.jumpY ?? 0, b.jumpY ?? 0, t),
    heelLift: lerpNum(a.heelLift ?? 0, b.heelLift ?? 0, t),
    lockFeetFactor: lerpNum(aLock, bLock, t),
    seatedMat: Boolean(a.seatedMat || b.seatedMat),
    plankShoulderH: lerpNum(a.plankShoulderH ?? 42, b.plankShoulderH ?? 42, t),
    plankHandX: lerpNum(a.plankHandX ?? 44, b.plankHandX ?? 44, t),
    plankForearmDown: a.plankForearmDown || b.plankForearmDown,
    plankKneesDown: a.plankKneesDown || b.plankKneesDown,
    plankRearBoxFeet: a.plankRearBoxFeet || b.plankRearBoxFeet,
    plankRightKneeDrive: lerpNum(a.plankRightKneeDrive ?? 0, b.plankRightKneeDrive ?? 0, t),
    plankLeftKneeDrive: lerpNum(a.plankLeftKneeDrive ?? 0, b.plankLeftKneeDrive ?? 0, t),
    plankPike: a.plankPike || b.plankPike,
    pullUpFraction: lerpNum(a.pullUpFraction ?? 0, b.pullUpFraction ?? 0, t),
  };
}

function shiftSkeleton(sk: SolvedSkeleton2D, dx: number, dy: number): SolvedSkeleton2D {
  const s = (pt: Point2D): Point2D => [pt[0] + dx, pt[1] + dy];
  return {
    ...sk,
    head: s(sk.head),
    neckBase: s(sk.neckBase),
    shMid: s(sk.shMid),
    lShoulder: s(sk.lShoulder),
    rShoulder: s(sk.rShoulder),
    lElbow: s(sk.lElbow),
    rElbow: s(sk.rElbow),
    lHand: s(sk.lHand),
    rHand: s(sk.rHand),
    hipCenter: s(sk.hipCenter),
    lHip: s(sk.lHip),
    rHip: s(sk.rHip),
    lKnee: s(sk.lKnee),
    rKnee: s(sk.rKnee),
    lFoot: s(sk.lFoot),
    rFoot: s(sk.rFoot),
  };
}

function mirrorSkeletonX(sk: SolvedSkeleton2D): SolvedSkeleton2D {
  const m = (pt: Point2D): Point2D => [RIG.CENTER_X * 2 - pt[0], pt[1]];
  return {
    ...sk,
    facing: -1,
    head: m(sk.head),
    neckBase: m(sk.neckBase),
    shMid: m(sk.shMid),
    lShoulder: m(sk.lShoulder),
    rShoulder: m(sk.rShoulder),
    lElbow: m(sk.lElbow),
    rElbow: m(sk.rElbow),
    lHand: m(sk.lHand),
    rHand: m(sk.rHand),
    hipCenter: m(sk.hipCenter),
    lHip: m(sk.lHip),
    rHip: m(sk.rHip),
    lKnee: m(sk.lKnee),
    rKnee: m(sk.rKnee),
    lFoot: m(sk.lFoot),
    rFoot: m(sk.rFoot),
    torsoDeg: 180 - sk.torsoDeg,
    headDeg: 180 - sk.headDeg,
  };
}

function solvePlankIK(kf: RigKeyframe2D, facing: 1 | -1): SolvedSkeleton2D {
  const floorY = RIG.GROUND_Y - RIG.FOOT_SOLE;
  const handOffsetX = kf.plankHandX ?? 46;
  const shHeight = Math.max(12, Math.min(44, kf.plankShoulderH ?? 40));
  const handPos: Point2D = [RIG.CENTER_X + handOffsetX, floorY];

  let shMid: Point2D;
  let hipCenter: Point2D;
  let lKnee: Point2D;
  let rKnee: Point2D;
  let lFoot: Point2D;
  let rFoot: Point2D;

  if (kf.plankPike) {
    // Pike pushup: inverted V with hips elevated high and hands planted on mat
    const pikeDip = Math.max(0, Math.min(1, (40 - shHeight) / 26)); // 0 = top pike, 1 = lowered head
    const footAnchor: Point2D = [RIG.CENTER_X - 48, floorY];
    const hipLiftAngle = -64 + pikeDip * 6;
    hipCenter = polar(footAnchor, RIG.THIGH + RIG.SHIN, hipLiftAngle);
    lKnee = polar(footAnchor, RIG.SHIN, hipLiftAngle);
    rKnee = [lKnee[0] + 2, lKnee[1]];
    lFoot = footAnchor;
    rFoot = [footAnchor[0] + 2, footAnchor[1]];
    const spineDownAngle = 24 + pikeDip * 22;
    shMid = polar(hipCenter, RIG.TORSO, spineDownAngle);
  } else if (kf.plankKneesDown) {
    // Knee / Incline pushup: knees anchored on mat behind hips
    const kneeAnchor: Point2D = [RIG.CENTER_X - 42, floorY];
    const bodySpan = RIG.THIGH + RIG.TORSO;
    const sinA = Math.min(0.92, shHeight / bodySpan);
    const bodyAngle = -Math.asin(sinA) / DEG_TO_RAD;
    hipCenter = polar(kneeAnchor, RIG.THIGH, bodyAngle);
    shMid = polar(hipCenter, RIG.TORSO, bodyAngle);
    lKnee = kneeAnchor;
    rKnee = [kneeAnchor[0] + 2, kneeAnchor[1]];
    lFoot = polar(kneeAnchor, RIG.SHIN, -138);
    rFoot = [lFoot[0] + 2, lFoot[1]];
  } else if (kf.plankForearmDown) {
    // Forearm plank: exact shoulder height 23px so upper arm connects cleanly to floor elbow
    const footAnchor: Point2D = [RIG.CENTER_X - 60, floorY];
    const bodySpan = RIG.TORSO + RIG.THIGH + RIG.SHIN;
    const forearmShHeight = 23;
    const bodyAngle = -Math.asin(forearmShHeight / bodySpan) / DEG_TO_RAD;
    lFoot = footAnchor;
    rFoot = [footAnchor[0] + 2, footAnchor[1]];
    lKnee = polar(footAnchor, RIG.SHIN, bodyAngle);
    rKnee = [lKnee[0] + 2, lKnee[1]];
    hipCenter = polar(lKnee, RIG.THIGH, bodyAngle);
    shMid = polar(hipCenter, RIG.TORSO, bodyAngle);
  } else {
    // Full straight-body plank or decline pushup (rear feet on box or floor), with subtle athletic pike during mountain climbers
    const rearFootY = kf.plankRearBoxFeet ? floorY - 30 : floorY;
    const isMountainClimber = (kf.plankLeftKneeDrive ?? 0) > 0 || (kf.plankRightKneeDrive ?? 0) > 0;
    const footAnchor: Point2D = [RIG.CENTER_X - (isMountainClimber ? 50 : 58), rearFootY];
    const bodySpan = RIG.TORSO + RIG.THIGH + RIG.SHIN;
    const dyTarget = rearFootY - (floorY - shHeight);
    const sinA = Math.max(-0.3, Math.min(0.9, dyTarget / bodySpan));
    const bodyAngle = -Math.asin(sinA) / DEG_TO_RAD;

    if (isMountainClimber) {
      // Slight athletic pike keeps hips ~30px above floor so driving knees clear the mat cleanly
      const legPikeAngle = bodyAngle - 11;
      lFoot = footAnchor;
      rFoot = [footAnchor[0] + 2, footAnchor[1]];
      lKnee = polar(footAnchor, RIG.SHIN, legPikeAngle);
      rKnee = [lKnee[0] + 2, lKnee[1]];
      hipCenter = polar(lKnee, RIG.THIGH, legPikeAngle);
      shMid = polar(hipCenter, RIG.TORSO, bodyAngle + 7);
    } else {
      lFoot = footAnchor;
      rFoot = [footAnchor[0] + 2, footAnchor[1]];
      lKnee = polar(footAnchor, RIG.SHIN, bodyAngle);
      rKnee = [lKnee[0] + 2, lKnee[1]];
      hipCenter = polar(lKnee, RIG.THIGH, bodyAngle);
      shMid = polar(hipCenter, RIG.TORSO, bodyAngle);
    }
  }

  const rShoulder: Point2D = [shMid[0] + 2, shMid[1]];
  const rHip: Point2D = [hipCenter[0] + 2, hipCenter[1]];

  // Smooth anatomical angular knee drive (zero IK pole flips, exact THIGH/SHIN lengths)
  const driveLeg = (hip: Point2D, knee: Point2D, foot: Point2D, drive: number): [Point2D, Point2D] => {
    if (drive <= 0.001) return [knee, foot];
    const baseThighDeg = (Math.atan2(knee[1] - hip[1], knee[0] - hip[0]) * 180) / Math.PI;
    const baseShinDeg = (Math.atan2(foot[1] - knee[1], foot[0] - knee[0]) * 180) / Math.PI;
    const baseKneeBend = ((baseShinDeg - baseThighDeg + 540) % 360) - 180;

    // Thigh sweeps forward-and-up toward chest (-10 deg), knee flexes early to 128 deg so shin/foot stay above mat
    const thighDeg = lerpNum(baseThighDeg, -10, drive);
    const kneeBend = lerpNum(baseKneeBend, 128, Math.sin(Math.pow(drive, 0.5) * (Math.PI / 2)));
    const dKnee = polar(hip, RIG.THIGH, thighDeg);
    const dFoot = polar(dKnee, RIG.SHIN, thighDeg + kneeBend);
    return [dKnee, dFoot];
  };

  [lKnee, lFoot] = driveLeg(hipCenter, lKnee, lFoot, kf.plankLeftKneeDrive ?? 0);
  [rKnee, rFoot] = driveLeg(rHip, rKnee, rFoot, kf.plankRightKneeDrive ?? 0);

  const torsoDeg = (Math.atan2(shMid[1] - hipCenter[1], shMid[0] - hipCenter[0]) * 180) / Math.PI;
  const headDeg = torsoDeg + (kf.headTiltDeg ?? 14);
  const neckBase = polar(shMid, RIG.NECK * 0.5, headDeg);
  const head = polar(shMid, RIG.HEAD_DIST, headDeg);

  let lElbow: Point2D;
  let lHand: Point2D;
  let rElbow: Point2D;
  let rHand: Point2D;

  if (kf.plankForearmDown) {
    // Forearm plank: exact UPPER_ARM reach from shMid down to mat + horizontal forearm
    const dyArm = floorY - shMid[1];
    const dxArm = Math.sqrt(Math.max(1, RIG.UPPER_ARM * RIG.UPPER_ARM - dyArm * dyArm));
    lElbow = [shMid[0] + dxArm, floorY];
    lHand = [lElbow[0] + RIG.FOREARM, floorY];
    rElbow = [lElbow[0] + 2, floorY];
    rHand = [rElbow[0] + RIG.FOREARM, floorY];
  } else {
    [lElbow, lHand] = solveTwoBoneIK2D(shMid, handPos, RIG.UPPER_ARM, RIG.FOREARM, -1);
    [rElbow, rHand] = solveTwoBoneIK2D(
      rShoulder,
      [handPos[0] + 2, handPos[1]],
      RIG.UPPER_ARM,
      RIG.FOREARM,
      -1
    );
  }

  const sk: SolvedSkeleton2D = {
    view: 'side',
    facing: 1,
    head,
    neckBase,
    shMid,
    lShoulder: shMid,
    rShoulder,
    lElbow,
    rElbow,
    lHand,
    rHand,
    hipCenter,
    lHip: hipCenter,
    rHip,
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg,
    headDeg,
    heelLift: 0,
  };

  return facing === -1 ? mirrorSkeletonX(sk) : sk;
}

function solvePullupBarIK(kf: RigKeyframe2D): SolvedSkeleton2D {
  const frac = kf.pullUpFraction ?? 0;
  const barY = RIG.BAR_Y;
  const lHand: Point2D = [RIG.CENTER_X - 18, barY];
  const rHand: Point2D = [RIG.CENTER_X + 18, barY];

  // Shoulder rises smoothly from dead hang (44px below bar) up to bar level (14px below bar)
  const shY = lerpNum(barY + 42, barY + 14, frac);
  const shMid: Point2D = [RIG.CENTER_X, shY];
  const lShoulder: Point2D = [RIG.CENTER_X - RIG.SH_HALF_W, shY];
  const rShoulder: Point2D = [RIG.CENTER_X + RIG.SH_HALF_W, shY];

  const [lElbow, lHandSolved] = solveTwoBoneIK2D(lShoulder, lHand, RIG.UPPER_ARM, RIG.FOREARM, -1);
  const [rElbow, rHandSolved] = solveTwoBoneIK2D(rShoulder, rHand, RIG.UPPER_ARM, RIG.FOREARM, 1);

  const torsoLean = kf.torsoLeanDeg ?? 0;
  const hipCenter = polar(shMid, RIG.TORSO, 90 + torsoLean);
  const lHip: Point2D = [hipCenter[0] - RIG.HIP_HALF_W, hipCenter[1]];
  const rHip: Point2D = [hipCenter[0] + RIG.HIP_HALF_W, hipCenter[1]];

  const head = polar(shMid, RIG.HEAD_DIST, -90 + (kf.headTiltDeg ?? 0));
  const neckBase = polar(shMid, RIG.NECK * 0.5, -90);

  // Legs (straight hang or tucked knee raises using thigh/knee parameters)
  const lKnee = polar(lHip, RIG.THIGH, kf.lThighDeg);
  const rKnee = polar(rHip, RIG.THIGH, kf.rThighDeg);
  const lFoot = polar(lKnee, RIG.SHIN, kf.lThighDeg - kf.lKneeDeg * 0.4);
  const rFoot = polar(rKnee, RIG.SHIN, kf.rThighDeg + kf.rKneeDeg * 0.4);

  return {
    view: 'front',
    facing: 1,
    head,
    neckBase,
    shMid,
    lShoulder,
    rShoulder,
    lElbow,
    rElbow,
    lHand: lHandSolved,
    rHand: rHandSolved,
    hipCenter,
    lHip,
    rHip,
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg: -90,
    headDeg: -90,
    heelLift: 0,
  };
}

function solveParallelBarsIK(kf: RigKeyframe2D): SolvedSkeleton2D {
  const dip = kf.pullUpFraction ?? 0; // 0 = locked top, 1 = deep dip bottom
  const barY = 112;
  const handPos: Point2D = [RIG.CENTER_X, barY];
  const shY = lerpNum(barY - 40, barY - 16, dip);
  const shMid: Point2D = [RIG.CENTER_X + 4, shY];
  const hipCenter = polar(shMid, RIG.TORSO, 96);
  const headDeg = -85;
  const neckBase = polar(shMid, RIG.NECK * 0.45, headDeg);
  const head = polar(shMid, RIG.HEAD_DIST, headDeg);

  const [lElbow, lHand] = solveTwoBoneIK2D(shMid, handPos, RIG.UPPER_ARM, RIG.FOREARM, -1);
  const [rElbow, rHand] = solveTwoBoneIK2D(
    [shMid[0] + 2, shMid[1]],
    [handPos[0] + 2, handPos[1]],
    RIG.UPPER_ARM,
    RIG.FOREARM,
    -1
  );

  const lKnee = polar(hipCenter, RIG.THIGH, kf.lThighDeg);
  const lFoot = polar(lKnee, RIG.SHIN, kf.lThighDeg + kf.lKneeDeg);
  const rKnee = polar(hipCenter, RIG.THIGH, kf.rThighDeg);
  const rFoot = polar(rKnee, RIG.SHIN, kf.rThighDeg + kf.rKneeDeg);

  return {
    view: 'side',
    facing: 1,
    head,
    neckBase,
    shMid,
    lShoulder: shMid,
    rShoulder: [shMid[0] + 2, shMid[1]],
    lElbow,
    rElbow,
    lHand,
    rHand,
    hipCenter,
    lHip: hipCenter,
    rHip: [hipCenter[0] + 2, hipCenter[1]],
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg: -84,
    headDeg,
    heelLift: 0,
  };
}

function solveBenchDipIK(kf: RigKeyframe2D): SolvedSkeleton2D {
  const dip = kf.pullUpFraction ?? 0; // 0 = arms straight, 1 = deep dip
  const floorY = RIG.GROUND_Y - RIG.FOOT_SOLE;
  const handPos: Point2D = [RIG.CENTER_X - 28, RIG.BENCH_Y];
  const shPos: Point2D = [RIG.CENTER_X - 18, lerpNum(RIG.BENCH_Y - 38, RIG.BENCH_Y - 18, dip)];
  const hipCenter = polar(shPos, RIG.TORSO, 85);
  const headDeg = -85;
  const neckBase = polar(shPos, RIG.NECK * 0.45, headDeg);
  const head = polar(shPos, RIG.HEAD_DIST, headDeg);

  const [lElbow, lHand] = solveTwoBoneIK2D(shPos, handPos, RIG.UPPER_ARM, RIG.FOREARM, -1);
  const [rElbow, rHand] = solveTwoBoneIK2D(
    [shPos[0] + 2, shPos[1]],
    [handPos[0] + 2, handPos[1]],
    RIG.UPPER_ARM,
    RIG.FOREARM,
    -1
  );

  const heelTarget: Point2D = [RIG.CENTER_X + 38, floorY];
  const [lKnee, lFoot] = solveTwoBoneIK2D(hipCenter, heelTarget, RIG.THIGH, RIG.SHIN, -1);
  const [rKnee, rFoot] = solveTwoBoneIK2D(
    [hipCenter[0] + 2, hipCenter[1]],
    [heelTarget[0] + 2, floorY],
    RIG.THIGH,
    RIG.SHIN,
    -1
  );

  return {
    view: 'side',
    facing: 1,
    head,
    neckBase,
    shMid: shPos,
    lShoulder: shPos,
    rShoulder: [shPos[0] + 2, shPos[1]],
    lElbow,
    rElbow,
    lHand,
    rHand,
    hipCenter,
    lHip: hipCenter,
    rHip: [hipCenter[0] + 2, hipCenter[1]],
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg: -85,
    headDeg,
    heelLift: 0,
  };
}

function solvePullupBarSideIK(kf: RigKeyframe2D): SolvedSkeleton2D {
  const frac = kf.pullUpFraction ?? 0;
  const barY = RIG.BAR_Y;
  const handPos: Point2D = [RIG.CENTER_X, barY];
  const shY = lerpNum(barY + 42, barY + 18, frac);
  const shMid: Point2D = [RIG.CENTER_X - 4, shY];
  const rShoulder: Point2D = [shMid[0] + 2, shMid[1]];
  const [lElbow, lHand] = solveTwoBoneIK2D(shMid, handPos, RIG.UPPER_ARM, RIG.FOREARM, 1);
  const [rElbow, rHand] = solveTwoBoneIK2D(rShoulder, [handPos[0] + 2, barY], RIG.UPPER_ARM, RIG.FOREARM, 1);

  const torsoDeg = kf.torsoDeg;
  const hipCenter = polar(shMid, RIG.TORSO, torsoDeg + 180);
  const rHip: Point2D = [hipCenter[0] + 2, hipCenter[1]];
  const headDeg = -85 + (kf.headTiltDeg ?? 0);
  const neckBase = polar(shMid, RIG.NECK * 0.45, headDeg);
  const head = polar(shMid, RIG.HEAD_DIST, headDeg);

  const lKnee = polar(hipCenter, RIG.THIGH, kf.lThighDeg);
  const lFoot = polar(lKnee, RIG.SHIN, kf.lThighDeg + kf.lKneeDeg);
  const rKnee = polar(rHip, RIG.THIGH, kf.rThighDeg);
  const rFoot = polar(rKnee, RIG.SHIN, kf.rThighDeg + kf.rKneeDeg);

  return {
    view: 'side',
    facing: 1,
    head,
    neckBase,
    shMid,
    lShoulder: shMid,
    rShoulder,
    lElbow,
    rElbow,
    lHand,
    rHand,
    hipCenter,
    lHip: hipCenter,
    rHip,
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg,
    headDeg,
    heelLift: 0,
  };
}

function solveSidePlankIK(kf: RigKeyframe2D): SolvedSkeleton2D {
  const floorY = RIG.GROUND_Y - RIG.FOOT_SOLE;
  const footAnchor: Point2D = [RIG.CENTER_X - 58, floorY];
  const shHeight = Math.max(20, Math.min(28, kf.plankShoulderH ?? 24));
  const bodySpan = RIG.TORSO + RIG.THIGH + RIG.SHIN;
  const bodyAngle = -Math.asin(shHeight / bodySpan) / DEG_TO_RAD;

  const lFoot = footAnchor;
  const rFoot: Point2D = [footAnchor[0] + 2, footAnchor[1] - 4];
  const lKnee = polar(footAnchor, RIG.SHIN, bodyAngle);
  const rKnee: Point2D = [lKnee[0] + 2, lKnee[1] - 4];
  const hipCenter = polar(lKnee, RIG.THIGH, bodyAngle);
  const shMid = polar(hipCenter, RIG.TORSO, bodyAngle);

  const headDeg = bodyAngle + (kf.headTiltDeg ?? 0);
  const neckBase = polar(shMid, RIG.NECK * 0.45, headDeg);
  const head = polar(shMid, RIG.HEAD_DIST, headDeg);

  // Bottom (right) forearm planted solidly on floor supporting shoulder; top (left) arm reaches up
  const dyArm = floorY - shMid[1];
  const dxArm = Math.sqrt(Math.max(1, RIG.UPPER_ARM * RIG.UPPER_ARM - dyArm * dyArm));
  const rElbow: Point2D = [shMid[0] + dxArm * 0.35, floorY];
  const rHand: Point2D = [rElbow[0] + RIG.FOREARM, floorY];

  const lElbow = polar(shMid, RIG.UPPER_ARM, kf.lArmDeg);
  const lHand = polar(lElbow, RIG.FOREARM, kf.lArmDeg - kf.lElbowDeg);

  return {
    view: 'side',
    facing: 1,
    head,
    neckBase,
    shMid,
    lShoulder: shMid,
    rShoulder: [shMid[0] + 2, shMid[1]],
    lElbow,
    rElbow,
    lHand,
    rHand,
    hipCenter,
    lHip: hipCenter,
    rHip: [hipCenter[0] + 2, hipCenter[1]],
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg: bodyAngle,
    headDeg,
    heelLift: 0,
  };
}

export function solveRigPose2D(
  kf: RigKeyframe2D,
  spec: ExerciseAnimation2DSpec
): SolvedSkeleton2D {
  const facing: 1 | -1 = spec.facing ?? 1;

  if (spec.anchor === 'floor_plank_ik') {
    return solvePlankIK(kf, facing);
  }
  if (spec.anchor === 'side_plank_ik') {
    return solveSidePlankIK(kf);
  }
  if (spec.anchor === 'pullup_bar') {
    return solvePullupBarIK(kf);
  }
  if (spec.anchor === 'pullup_bar_side') {
    return solvePullupBarSideIK(kf);
  }
  if (spec.anchor === 'parallel_bars') {
    return solveParallelBarsIK(kf);
  }
  if (spec.anchor === 'bench_dip') {
    return solveBenchDipIK(kf);
  }

  const baseHip: Point2D = [RIG.CENTER_X + (kf.hipX ?? 0), 100];

  if (spec.view === 'front') {
    const lean = kf.torsoLeanDeg ?? 0;
    const twist = kf.torsoTwist ?? 0;
    const spineUp = -90 + lean;
    const shMid = polar(baseHip, RIG.TORSO, spineUp);
    const shWidth = RIG.SH_HALF_W * Math.max(0.45, Math.cos(twist * 0.9));
    const hipWidth = RIG.HIP_HALF_W * Math.max(0.65, Math.cos(twist * 0.4));

    const perpRad = (spineUp + 90) * DEG_TO_RAD;
    const px = Math.cos(perpRad);
    const py = Math.sin(perpRad);

    const lShoulder: Point2D = [shMid[0] - px * shWidth, shMid[1] - py * shWidth];
    const rShoulder: Point2D = [shMid[0] + px * shWidth, shMid[1] + py * shWidth];
    const lHip: Point2D = [baseHip[0] - px * hipWidth, baseHip[1] - py * hipWidth];
    const rHip: Point2D = [baseHip[0] + px * hipWidth, baseHip[1] + py * hipWidth];

    const headDeg = spineUp + (kf.headTiltDeg ?? 0);
    const neckBase = polar(shMid, RIG.NECK * 0.45, headDeg);
    const head = polar(shMid, RIG.HEAD_DIST, headDeg);

    // Front view arms: positive elbow flexion bends inward/upward naturally
    const lElbow = polar(lShoulder, RIG.UPPER_ARM, kf.lArmDeg);
    const lHand = polar(lElbow, RIG.FOREARM, kf.lArmDeg + kf.lElbowDeg);
    const rElbow = polar(rShoulder, RIG.UPPER_ARM, kf.rArmDeg);
    const rHand = polar(rElbow, RIG.FOREARM, kf.rArmDeg - kf.rElbowDeg);

    // Front view legs: foreshortening on knee bend (steeper foreshortening when seatedMat is true)
    const kneeScale = kf.seatedMat ? 0.92 : 0.65;
    const shinScale = kf.seatedMat ? 0.85 : 0.25;
    const lKneeLen = RIG.THIGH * Math.max(0.22, Math.cos(Math.min(78, kf.lKneeDeg * kneeScale) * DEG_TO_RAD));
    const rKneeLen = RIG.THIGH * Math.max(0.22, Math.cos(Math.min(78, kf.rKneeDeg * kneeScale) * DEG_TO_RAD));
    const lKnee = polar(lHip, lKneeLen, kf.lThighDeg);
    const rKnee = polar(rHip, rKneeLen, kf.rThighDeg);

    const lShinLen = RIG.SHIN * Math.max(0.22, Math.cos(Math.min(76, kf.lKneeDeg * shinScale) * DEG_TO_RAD));
    const rShinLen = RIG.SHIN * Math.max(0.22, Math.cos(Math.min(76, kf.rKneeDeg * shinScale) * DEG_TO_RAD));
    const lFoot = polar(lKnee, lShinLen, 90 + (kf.lThighDeg - 90) * 0.35);
    const rFoot = polar(rKnee, rShinLen, 90 + (kf.rThighDeg - 90) * 0.35);

    let sk: SolvedSkeleton2D = {
      view: 'front',
      facing: 1,
      head,
      neckBase,
      shMid,
      lShoulder,
      rShoulder,
      lElbow,
      rElbow,
      lHand,
      rHand,
      hipCenter: baseHip,
      lHip,
      rHip,
      lKnee,
      rKnee,
      lFoot,
      rFoot,
      torsoDeg: spineUp,
      headDeg,
      heelLift: kf.heelLift ?? 0,
    };

    // Vertical & horizontal grounding (with continuous lockFeetFactor blend)
    const targetFloorY = RIG.GROUND_Y - RIG.FOOT_SOLE - (kf.jumpY ?? 0);
    const lowestFootY = Math.max(sk.lFoot[1], sk.rFoot[1]);
    const dy =
      spec.anchor === 'floor_mat'
        ? targetFloorY - Math.max(sk.hipCenter[1] + 5, sk.lFoot[1], sk.rFoot[1])
        : targetFloorY - lowestFootY;
    const lockFrac = kf.lockFeetFactor ?? (kf.lockFeetX ? 1 : 0);
    const dx = lockFrac > 0.001 ? (RIG.CENTER_X - (sk.lFoot[0] + sk.rFoot[0]) / 2) * lockFrac : 0;
    return shiftSkeleton(sk, dx, dy);
  }

  // SIDE VIEW (authored facing right +1, mirrored cleanly if facing === -1)
  const shMid = polar(baseHip, RIG.TORSO, kf.torsoDeg);
  const headDeg = kf.torsoDeg + (kf.headTiltDeg ?? 0);
  const neckBase = polar(shMid, RIG.NECK * 0.45, headDeg);
  const head = polar(shMid, RIG.HEAD_DIST, headDeg);

  // Subtle front/back shoulder & hip depth offset for crisp side-view silhouette separation
  const lShoulder = shMid;
  const rShoulder: Point2D = [shMid[0] + 2.2, shMid[1] - 0.8];
  const lHip = baseHip;
  const rHip: Point2D = [baseHip[0] + 2.0, baseHip[1] - 0.5];

  const lElbow = polar(lShoulder, RIG.UPPER_ARM, kf.lArmDeg);
  const lHand = polar(lElbow, RIG.FOREARM, kf.lArmDeg - kf.lElbowDeg);
  const rElbow = polar(rShoulder, RIG.UPPER_ARM, kf.rArmDeg);
  const rHand = polar(rElbow, RIG.FOREARM, kf.rArmDeg - kf.rElbowDeg);

  const lKnee = polar(lHip, RIG.THIGH, kf.lThighDeg);
  const lFoot = polar(lKnee, RIG.SHIN, kf.lThighDeg + kf.lKneeDeg);
  const rKnee = polar(rHip, RIG.THIGH, kf.rThighDeg);
  const rFoot = polar(rKnee, RIG.SHIN, kf.rThighDeg + kf.rKneeDeg);

  let sk: SolvedSkeleton2D = {
    view: 'side',
    facing: 1,
    head,
    neckBase,
    shMid,
    lShoulder,
    rShoulder,
    lElbow,
    rElbow,
    lHand,
    rHand,
    hipCenter: baseHip,
    lHip,
    rHip,
    lKnee,
    rKnee,
    lFoot,
    rFoot,
    torsoDeg: kf.torsoDeg,
    headDeg,
    heelLift: kf.heelLift ?? 0,
  };

  // Anchor alignment
  let dy = 0;
  let dx = 0;
  const matSurfaceY = RIG.GROUND_Y - RIG.FOOT_SOLE;

  if (spec.anchor === 'bench_supine' || spec.anchor === 'bench_incline' || spec.anchor === 'bench_sit') {
    const benchTopY = RIG.BENCH_Y - 5;
    if (spec.anchor === 'bench_supine') {
      // Back & hips rest flat on bench surface; feet planted on floor if reaching down
      const bodyBackY = Math.max(sk.hipCenter[1] + 5, sk.shMid[1] + 5);
      dy = benchTopY - bodyBackY;
    } else if (spec.anchor === 'bench_incline' || spec.anchor === 'bench_sit') {
      dy = benchTopY - (sk.hipCenter[1] + 5);
    }
  } else if (spec.anchor === 'floor_mat') {
    const lowestBodyY = Math.max(
      sk.hipCenter[1] + 6,
      sk.shMid[1] + 6,
      sk.head[1] + 5,
      sk.lFoot[1],
      sk.rFoot[1],
      sk.lKnee[1] + 4,
      sk.rKnee[1] + 4
    );
    dy = matSurfaceY - lowestBodyY;
  } else if (spec.anchor === 'wall_sit') {
    const lowestFootY = Math.max(sk.lFoot[1], sk.rFoot[1]);
    dy = matSurfaceY - lowestFootY;
    // Pin back close to wall at x = 112
    dx = 122 - sk.shMid[0];
  } else {
    const targetFloorY = matSurfaceY - (kf.jumpY ?? 0) - (kf.supportLiftY ?? 0);
    const lowestFootY = Math.max(sk.lFoot[1], sk.rFoot[1]);
    dy = targetFloorY - lowestFootY;
    const lockFrac = kf.lockFeetFactor ?? (kf.lockFeetX ? 1 : 0);
    if (lockFrac > 0.001) {
      dx = (RIG.CENTER_X - (sk.lFoot[0] + sk.rFoot[0]) / 2) * lockFrac;
    }
  }

  sk = shiftSkeleton(sk, dx, dy);
  return facing === -1 ? mirrorSkeletonX(sk) : sk;
}

export function evaluateAnimationPose2D(
  spec: ExerciseAnimation2DSpec,
  phase01: number
): { skeleton: SolvedSkeleton2D; intensity: number } {
  const frames = spec.keyframes;
  if (frames.length === 0) {
    throw new Error(`Animation spec ${spec.id} has no keyframes`);
  }
  if (frames.length === 1) {
    return { skeleton: solveRigPose2D(frames[0], spec), intensity: 0.5 };
  }

  // Build playback track: pingpong plays [0..n-1..0], cycle plays [0..n-1, 0]
  const sequence: RigKeyframe2D[] =
    spec.loopStyle === 'pingpong'
      ? [...frames, ...frames.slice(0, -1).reverse()]
      : [...frames, frames[0]];

  const segCount = sequence.length - 1;
  const wrappedPhase = ((phase01 % 1) + 1) % 1;
  const scaled = wrappedPhase * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const rawFrac = scaled - idx;

  // Continuous multi-frame cycles glide seamlessly without halting at each intermediate keyframe
  const localT = spec.continuousCycle ? rawFrac : easeInOutSine(rawFrac);
  const kf = interpolateKeyframe2D(sequence[idx], sequence[idx + 1], localT);

  // Smooth, 100% periodic intensity pulse (0 at loop start/end, peaking cleanly mid-cycle with zero jump)
  const intensity =
    spec.loopStyle === 'pingpong'
      ? 0.5 - 0.5 * Math.cos(wrappedPhase * Math.PI * 2)
      : frames.length === 2
      ? 0.5 - 0.5 * Math.cos(wrappedPhase * Math.PI * 2)
      : Math.abs(Math.sin(wrappedPhase * Math.PI * 2));

  return {
    skeleton: solveRigPose2D(kf, spec),
    intensity,
  };
}
