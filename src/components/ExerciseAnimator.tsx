import React, { useEffect, useState } from 'react';
import { DetailedExercise, HighlightMuscleKey } from '../data/exerciseTypes';
import { BodyPose, EXERCISE_MOTIONS, ExerciseMotionSpec } from '../data/exerciseMotions';

interface ExerciseAnimatorProps {
  exercise: DetailedExercise | null;
  exerciseName: string;
  compact?: boolean;
}

type Point = [number, number];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Point, b: Point, t: number): Point {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

function lerpPose(a: BodyPose, b: BodyPose, t: number): BodyPose {
  return {
    head: lerpPt(a.head, b.head, t),
    neck: lerpPt(a.neck, b.neck, t),
    lShoulder: lerpPt(a.lShoulder, b.lShoulder, t),
    rShoulder: lerpPt(a.rShoulder, b.rShoulder, t),
    lElbow: lerpPt(a.lElbow, b.lElbow, t),
    rElbow: lerpPt(a.rElbow, b.rElbow, t),
    lHand: lerpPt(a.lHand, b.lHand, t),
    rHand: lerpPt(a.rHand, b.rHand, t),
    hipCenter: lerpPt(a.hipCenter, b.hipCenter, t),
    lHip: lerpPt(a.lHip, b.lHip, t),
    rHip: lerpPt(a.rHip, b.rHip, t),
    lKnee: lerpPt(a.lKnee, b.lKnee, t),
    rKnee: lerpPt(a.rKnee, b.rKnee, t),
    lFoot: lerpPt(a.lFoot, b.lFoot, t),
    rFoot: lerpPt(a.rFoot, b.rFoot, t),
  };
}

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function midPoint(a: Point, b: Point, ratio = 0.5): Point {
  return [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
}

export const ExerciseAnimator: React.FC<ExerciseAnimatorProps> = ({
  exercise,
  exerciseName,
  compact = false,
}) => {
  const spec: ExerciseMotionSpec | null = exercise ? EXERCISE_MOTIONS[exercise.id] || null : null;
  const [phase, setPhase] = useState(0); // 0..1 continuous cycle

  useEffect(() => {
    if (!spec) return;
    let rafId = 0;
    const cycleMs = spec.cycleMs || 2400;
    const totalMs = spec.altPeakPose ? cycleMs * 2 : cycleMs;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) % totalMs;
      setPhase(elapsed / totalMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [spec?.id, spec?.cycleMs, spec?.altPeakPose]);

  if (!spec) {
    return (
      <div className="relative rounded-2xl bg-gradient-to-b from-[#081510] to-[#040a07] border border-[#a4ff78]/20 p-6 flex flex-col items-center justify-center text-center min-h-[210px] space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-[#a4ff78]/10 border border-[#a4ff78]/25 flex items-center justify-center text-[#a4ff78]">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="5" r="2.2" />
            <path d="M12 8v5m0 0-3 6m3-6 3 6M7 11h10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h5 className="text-xs font-extrabold text-white font-manrope">{exerciseName}</h5>
        <p className="text-[11px] text-zinc-400 max-w-xs leading-relaxed">
          Custom exercise form guide active. Follow the step-by-step form instructions and safety cues below.
        </p>
      </div>
    );
  }

  // Compute current interpolated BodyPose + contraction intensity (0..1)
  let pose: BodyPose;
  let intensity = 0;

  if (spec.altPeakPose) {
    // 0..0.25 start->peak, 0.25..0.5 peak->start, 0.5..0.75 start->altPeak, 0.75..1.0 altPeak->start
    if (phase < 0.25) {
      const t = easeInOutSine(phase / 0.25);
      pose = lerpPose(spec.startPose, spec.peakPose, t);
      intensity = t;
    } else if (phase < 0.5) {
      const t = easeInOutSine((phase - 0.25) / 0.25);
      pose = lerpPose(spec.peakPose, spec.startPose, t);
      intensity = 1 - t;
    } else if (phase < 0.75) {
      const t = easeInOutSine((phase - 0.5) / 0.25);
      pose = lerpPose(spec.startPose, spec.altPeakPose, t);
      intensity = t;
    } else {
      const t = easeInOutSine((phase - 0.75) / 0.25);
      pose = lerpPose(spec.altPeakPose, spec.startPose, t);
      intensity = 1 - t;
    }
  } else if (spec.midPose) {
    // 0..0.32 start->mid, 0.32..0.64 mid->peak, 0.64..1.0 peak->start
    if (phase < 0.32) {
      const t = easeInOutSine(phase / 0.32);
      pose = lerpPose(spec.startPose, spec.midPose, t);
      intensity = t * 0.55;
    } else if (phase < 0.64) {
      const t = easeInOutSine((phase - 0.32) / 0.32);
      pose = lerpPose(spec.midPose, spec.peakPose, t);
      intensity = 0.55 + t * 0.45;
    } else {
      const t = easeInOutSine((phase - 0.64) / 0.36);
      pose = lerpPose(spec.peakPose, spec.startPose, t);
      intensity = 1 - t;
    }
  } else {
    // Classic 0..0.46 start->peak, 0.46..0.54 pause, 0.54..1.0 peak->start
    if (phase < 0.46) {
      const t = easeInOutSine(phase / 0.46);
      pose = lerpPose(spec.startPose, spec.peakPose, t);
      intensity = t;
    } else if (phase < 0.54) {
      pose = spec.peakPose;
      intensity = 1;
    } else {
      const t = easeInOutSine((phase - 0.54) / 0.46);
      pose = lerpPose(spec.peakPose, spec.startPose, t);
      intensity = 1 - t;
    }
  }

  const primarySet = new Set<HighlightMuscleKey>(exercise?.highlightMuscles?.primary || []);
  const secondarySet = new Set<HighlightMuscleKey>(exercise?.highlightMuscles?.secondary || []);

  const muscleColor = (keys: HighlightMuscleKey[]) => {
    const isPrim = keys.some((k) => primarySet.has(k));
    const isSec = keys.some((k) => secondarySet.has(k));
    if (isPrim) {
      return {
        active: true,
        fill: `rgba(164, 255, 120, ${0.38 + intensity * 0.47})`,
        stroke: '#a4ff78',
      };
    }
    if (isSec) {
      return {
        active: true,
        fill: `rgba(56, 189, 248, ${0.22 + intensity * 0.3})`,
        stroke: '#38bdf8',
      };
    }
    return { active: false, fill: 'transparent', stroke: 'transparent' };
  };

  const torsoCenter = midPoint(
    midPoint(pose.lShoulder, pose.rShoulder),
    midPoint(pose.lHip, pose.rHip),
    0.45
  );
  const chestPos = midPoint(midPoint(pose.lShoulder, pose.rShoulder), torsoCenter, 0.35);
  const absPos = midPoint(torsoCenter, midPoint(pose.lHip, pose.rHip), 0.55);

  const lBicep = midPoint(pose.lShoulder, pose.lElbow, 0.5);
  const rBicep = midPoint(pose.rShoulder, pose.rElbow, 0.5);
  const lForearm = midPoint(pose.lElbow, pose.lHand, 0.5);
  const rForearm = midPoint(pose.rElbow, pose.rHand, 0.5);
  const lThigh = midPoint(pose.lHip, pose.lKnee, 0.5);
  const rThigh = midPoint(pose.rHip, pose.rKnee, 0.5);
  const lCalf = midPoint(pose.lKnee, pose.lFoot, 0.45);
  const rCalf = midPoint(pose.rKnee, pose.rFoot, 0.45);

  const guidePathD =
    spec.motionGuide.pathType === 'arc' && spec.motionGuide.ctrl
      ? `M ${spec.motionGuide.from[0]} ${spec.motionGuide.from[1]} Q ${spec.motionGuide.ctrl[0]} ${spec.motionGuide.ctrl[1]} ${spec.motionGuide.to[0]} ${spec.motionGuide.to[1]}`
      : spec.motionGuide.pathType === 'circle' && spec.motionGuide.ctrl
      ? `M ${spec.motionGuide.from[0]} ${spec.motionGuide.from[1]} Q ${spec.motionGuide.ctrl[0]} ${spec.motionGuide.ctrl[1]} ${spec.motionGuide.to[0]} ${spec.motionGuide.to[1]}`
      : `M ${spec.motionGuide.from[0]} ${spec.motionGuide.from[1]} L ${spec.motionGuide.to[0]} ${spec.motionGuide.to[1]}`;

  const currentPhaseLabel = intensity >= 0.55 ? spec.phaseLabels[1] : spec.phaseLabels[0];

  const renderDumbbells = () => {
    const drawDb = (pt: Point, key: string) => (
      <g key={key} transform={`translate(${pt[0]}, ${pt[1]})`}>
        <rect x="-8" y="-3" width="16" height="6" rx="1.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="1" />
        <rect x="-11" y="-6" width="5" height="12" rx="1.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
        <rect x="6" y="-6" width="5" height="12" rx="1.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
      </g>
    );
    if (spec.prop === 'single_dumbbell') {
      const center = midPoint(pose.lHand, pose.rHand);
      return drawDb(center, 'db-single');
    }
    return (
      <>
        {drawDb(pose.lHand, 'db-l')}
        {drawDb(pose.rHand, 'db-r')}
      </>
    );
  };

  const renderBarbell = () => {
    if (spec.view === 'front') {
      const dx = pose.rHand[0] - pose.lHand[0];
      const dy = pose.rHand[1] - pose.lHand[1];
      const x1 = pose.lHand[0] - dx * 0.45;
      const y1 = pose.lHand[1] - dy * 0.45;
      const x2 = pose.rHand[0] + dx * 0.45;
      const y2 = pose.rHand[1] + dy * 0.45;
      return (
        <g>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
          <rect x={x1 - 5} y={y1 - 12} width="7" height="24" rx="2" fill="#475569" stroke="#a4ff78" strokeWidth="1" />
          <rect x={x2 - 2} y={y2 - 12} width="7" height="24" rx="2" fill="#475569" stroke="#a4ff78" strokeWidth="1" />
        </g>
      );
    }
    const barPt = midPoint(pose.lHand, pose.rHand);
    return (
      <g transform={`translate(${barPt[0]}, ${barPt[1]})`}>
        <circle cx="0" cy="0" r="14" fill="#334155" stroke="#a4ff78" strokeWidth="2" opacity="0.9" />
        <circle cx="0" cy="0" r="4" fill="#cbd5e1" />
      </g>
    );
  };

  const renderResistanceBand = () => {
    const bandStroke = '#a4ff78';
    if (spec.prop === 'band_underfoot') {
      const lBase = pose.lFoot;
      const rBase = pose.rFoot;
      return (
        <g opacity="0.88">
          <line x1={lBase[0]} y1={lBase[1]} x2={pose.lHand[0]} y2={pose.lHand[1]} stroke={bandStroke} strokeWidth="3" strokeDasharray="none" />
          <line x1={rBase[0]} y1={rBase[1]} x2={pose.rHand[0]} y2={pose.rHand[1]} stroke={bandStroke} strokeWidth="3" />
          <line x1={lBase[0]} y1={lBase[1]} x2={rBase[0]} y2={rBase[1]} stroke={bandStroke} strokeWidth="3" />
        </g>
      );
    }
    if (spec.prop === 'band_anchor_front' || spec.prop === 'band_anchor_side' || spec.prop === 'band_overhead') {
      const anchor = spec.anchorPoint || [160, 14];
      return (
        <g opacity="0.9">
          <circle cx={anchor[0]} cy={anchor[1]} r="4" fill="#38bdf8" />
          <line x1={anchor[0]} y1={anchor[1]} x2={pose.lHand[0]} y2={pose.lHand[1]} stroke={bandStroke} strokeWidth="2.8" />
          <line x1={anchor[0]} y1={anchor[1]} x2={pose.rHand[0]} y2={pose.rHand[1]} stroke={bandStroke} strokeWidth="2.8" />
        </g>
      );
    }
    if (spec.prop === 'band_behind_back') {
      const back = midPoint(pose.lShoulder, pose.rShoulder);
      return (
        <g opacity="0.9">
          <path d={`M ${pose.lHand[0]} ${pose.lHand[1]} Q ${back[0] - 24} ${back[1] + 6} ${back[0]} ${back[1] + 4} Q ${back[0] + 24} ${back[1] + 6} ${pose.rHand[0]} ${pose.rHand[1]}`} fill="none" stroke={bandStroke} strokeWidth="3" />
        </g>
      );
    }
    if (spec.prop === 'band_ankles') {
      return (
        <line x1={pose.lKnee[0]} y1={pose.lKnee[1] + 10} x2={pose.rKnee[0]} y2={pose.rKnee[1] + 10} stroke={bandStroke} strokeWidth="4" strokeLinecap="round" />
      );
    }
    return null;
  };

  const renderStructureProp = () => {
    if (spec.benchLine) {
      const [x1, y1, x2, y2] = spec.benchLine;
      return (
        <g>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth="8" strokeLinecap="round" />
          <line x1={x1 + 14} y1={y1 + 4} x2={x1 + 14} y2={182} stroke="#334155" strokeWidth="5" />
          <line x1={x2 - 14} y1={y2 + 4} x2={x2 - 14} y2={182} stroke="#334155" strokeWidth="5" />
        </g>
      );
    }
    if (spec.prop === 'chair_step') {
      const anchor = spec.anchorPoint || [220, 128];
      return (
        <g>
          <rect x={anchor[0] - 24} y={anchor[1]} width="48" height={182 - anchor[1]} rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
      );
    }
    if (spec.prop === 'pullup_bar') {
      return (
        <g>
          <line x1="72" y1="24" x2="248" y2="24" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
          <line x1="76" y1="24" x2="76" y2="182" stroke="#334155" strokeWidth="4" />
          <line x1="244" y1="24" x2="244" y2="182" stroke="#334155" strokeWidth="4" />
        </g>
      );
    }
    if (spec.prop === 'parallel_bars') {
      const anchor = spec.anchorPoint || [160, 102];
      return (
        <g>
          <line x1="126" y1={anchor[1]} x2="232" y2={anchor[1]} stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
          <line x1="132" y1={anchor[1]} x2="132" y2="182" stroke="#334155" strokeWidth="4" />
          <line x1="224" y1={anchor[1]} x2="224" y2="182" stroke="#334155" strokeWidth="4" />
        </g>
      );
    }
    if (spec.prop === 'wall') {
      const x = spec.anchorPoint?.[0] ?? 112;
      return <line x1={x} y1="24" x2={x} y2="182" stroke="#334155" strokeWidth="7" strokeLinecap="round" />;
    }
    if (spec.prop === 'leg_press_sled') {
      const fp = midPoint(pose.lFoot, pose.rFoot);
      return (
        <g>
          <line x1="68" y1="158" x2="162" y2="158" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
          <line x1="76" y1="110" x2="112" y2="158" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
          <line x1={fp[0] - 8} y1={fp[1] - 24} x2={fp[0] + 12} y2={fp[1] + 24} stroke="#94a3b8" strokeWidth="7" strokeLinecap="round" />
        </g>
      );
    }
    if (spec.prop === 'jump_rope') {
      const sagY = 192 - intensity * 165;
      return (
        <path
          d={`M ${pose.lHand[0]} ${pose.lHand[1]} Q 160 ${sagY} ${pose.rHand[0]} ${pose.rHand[1]}`}
          fill="none"
          stroke="#a4ff78"
          strokeWidth="2.2"
          opacity="0.85"
        />
      );
    }
    if (spec.prop === 'towel_grip') {
      return (
        <line x1={pose.lHand[0]} y1={pose.lHand[1]} x2={pose.rHand[0]} y2={pose.rHand[1]} stroke="#a4ff78" strokeWidth="3.5" strokeLinecap="round" />
      );
    }
    return null;
  };

  const torsoFill = '#1b2e26';
  const limbStroke = '#dbe7e0';
  const limbBackStroke = '#8ea69a';
  const jointFill = '#a4ff78';

  const chestHighlight = muscleColor(['chest']);
  const absHighlight = muscleColor(['abs', 'obliques']);
  const deltHighlight = muscleColor(['deltoids_front', 'deltoids_side', 'deltoids_rear']);
  const backHighlight = muscleColor(['lats', 'traps']);
  const bicepHighlight = muscleColor(['biceps']);
  const tricepHighlight = muscleColor(['triceps']);
  const forearmHighlight = muscleColor(['forearms']);
  const quadHighlight = muscleColor(['quads']);
  const hamHighlight = muscleColor(['hamstrings', 'glutes']);
  const calfHighlight = muscleColor(['calves']);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#071510] via-[#050e0b] to-[#030705] border border-[#a4ff78]/20 shadow-inner">
      {/* Top Status Badges (No Play/Pause/Mute controls per requirements) */}
      <div className="flex items-center justify-between px-3.5 pt-3 pb-1 text-[10px] font-mono">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#a4ff78]/12 text-[#a4ff78] border border-[#a4ff78]/30 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#a4ff78] animate-pulse" />
          <span>{currentPhaseLabel}</span>
        </span>
        {!compact && (
          <span className="text-zinc-400 uppercase tracking-wider text-[9px]">
            {exercise?.muscleGroup || 'Full Form Guide'}
          </span>
        )}
      </div>

      {/* Responsive Animated Biomechanical Figure Canvas */}
      <div className={`w-full flex items-center justify-center ${compact ? 'h-[175px]' : 'h-[235px] sm:h-[260px]'}`}>
        <svg viewBox="0 0 320 205" className="w-full h-full max-w-[440px]" role="img" aria-label={`${exerciseName} exercise demonstration animation`}>
          <defs>
            <pattern id={`grid-${spec.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(164,255,120,0.05)" strokeWidth="0.7" />
            </pattern>
            <radialGradient id={`floorGlow-${spec.id}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(164,255,120,0.16)" />
              <stop offset="100%" stopColor="rgba(164,255,120,0)" />
            </radialGradient>
            <filter id={`muscleGlow-${spec.id}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Studio Grid + Floor Plane */}
          <rect x="0" y="0" width="320" height="205" fill={`url(#grid-${spec.id})`} />
          <ellipse cx="160" cy="184" rx="110" ry="12" fill={`url(#floorGlow-${spec.id})`} />
          <line x1="28" y1="182" x2="292" y2="182" stroke="rgba(164,255,120,0.22)" strokeWidth="1.5" strokeLinecap="round" />

          {/* Motion Direction Guide */}
          <path
            d={guidePathD}
            fill="none"
            stroke="rgba(164,255,120,0.32)"
            strokeWidth="1.8"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />

          {/* Structural Equipment Props (benches, boxes, pullup bar, wall) */}
          {renderStructureProp()}

          {/* Elastic Bands Behind Body */}
          {renderResistanceBand()}

          {/* Back Leg (Right) */}
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={pose.rHip[0]} y1={pose.rHip[1]} x2={pose.rKnee[0]} y2={pose.rKnee[1]} stroke={limbBackStroke} strokeWidth="9.5" />
            <line x1={pose.rKnee[0]} y1={pose.rKnee[1]} x2={pose.rFoot[0]} y2={pose.rFoot[1]} stroke={limbBackStroke} strokeWidth="7.5" />
            <ellipse cx={pose.rFoot[0] + 3} cy={pose.rFoot[1]} rx="6" ry="3.2" fill="#475569" />
          </g>

          {/* Back Arm (Right) */}
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={pose.rShoulder[0]} y1={pose.rShoulder[1]} x2={pose.rElbow[0]} y2={pose.rElbow[1]} stroke={limbBackStroke} strokeWidth="7.5" />
            <line x1={pose.rElbow[0]} y1={pose.rElbow[1]} x2={pose.rHand[0]} y2={pose.rHand[1]} stroke={limbBackStroke} strokeWidth="6.5" />
          </g>

          {/* Torso Polygon */}
          <polygon
            points={`${pose.lShoulder[0]},${pose.lShoulder[1]} ${pose.rShoulder[0]},${pose.rShoulder[1]} ${pose.rHip[0]},${pose.rHip[1]} ${pose.lHip[0]},${pose.lHip[1]}`}
            fill={torsoFill}
            stroke="#c5ffd8"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Spine / Centerline */}
          <line
            x1={midPoint(pose.lShoulder, pose.rShoulder)[0]}
            y1={midPoint(pose.lShoulder, pose.rShoulder)[1]}
            x2={pose.hipCenter[0]}
            y2={pose.hipCenter[1]}
            stroke="rgba(164,255,120,0.28)"
            strokeWidth="2"
          />

          {/* Active Torso Muscle Highlights */}
          {chestHighlight.active && (
            <ellipse cx={chestPos[0]} cy={chestPos[1]} rx="10" ry="6" fill={chestHighlight.fill} stroke={chestHighlight.stroke} strokeWidth="1" filter={`url(#muscleGlow-${spec.id})`} />
          )}
          {absHighlight.active && (
            <ellipse cx={absPos[0]} cy={absPos[1]} rx="7" ry="10" fill={absHighlight.fill} stroke={absHighlight.stroke} strokeWidth="1" filter={`url(#muscleGlow-${spec.id})`} />
          )}
          {backHighlight.active && (
            <ellipse cx={torsoCenter[0]} cy={torsoCenter[1]} rx="11" ry="8" fill={backHighlight.fill} stroke={backHighlight.stroke} strokeWidth="1" filter={`url(#muscleGlow-${spec.id})`} />
          )}

          {/* Front Leg (Left) */}
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={pose.lHip[0]} y1={pose.lHip[1]} x2={pose.lKnee[0]} y2={pose.lKnee[1]} stroke={limbStroke} strokeWidth="10" />
            <line x1={pose.lKnee[0]} y1={pose.lKnee[1]} x2={pose.lFoot[0]} y2={pose.lFoot[1]} stroke={limbStroke} strokeWidth="8" />
            <ellipse cx={pose.lFoot[0] + 3} cy={pose.lFoot[1]} rx="6.5" ry="3.4" fill="#a4ff78" />
          </g>

          {/* Leg Active Muscle Highlights */}
          {quadHighlight.active && (
            <>
              <circle cx={lThigh[0]} cy={lThigh[1]} r="6.5" fill={quadHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
              <circle cx={rThigh[0]} cy={rThigh[1]} r="6" fill={quadHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
            </>
          )}
          {hamHighlight.active && (
            <>
              <circle cx={pose.hipCenter[0]} cy={pose.hipCenter[1]} r="7" fill={hamHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
              <circle cx={lThigh[0] - 2} cy={lThigh[1]} r="5.5" fill={hamHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
            </>
          )}
          {calfHighlight.active && (
            <>
              <circle cx={lCalf[0]} cy={lCalf[1]} r="5" fill={calfHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
              <circle cx={rCalf[0]} cy={rCalf[1]} r="4.5" fill={calfHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
            </>
          )}

          {/* Neck & Head */}
          <line x1={pose.neck[0]} y1={pose.neck[1]} x2={pose.head[0]} y2={pose.head[1]} stroke={limbStroke} strokeWidth="5.5" strokeLinecap="round" />
          <circle cx={pose.head[0]} cy={pose.head[1]} r="10.5" fill="#13251d" stroke="#f5faf6" strokeWidth="2.4" />
          <circle cx={pose.head[0] + (spec.view === 'side' || spec.view === 'bench_side' || spec.view === 'floor_side' ? 4 : 0)} cy={pose.head[1] - 1} r="1.8" fill="#a4ff78" />

          {/* Front Arm (Left) */}
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={pose.lShoulder[0]} y1={pose.lShoulder[1]} x2={pose.lElbow[0]} y2={pose.lElbow[1]} stroke={limbStroke} strokeWidth="8" />
            <line x1={pose.lElbow[0]} y1={pose.lElbow[1]} x2={pose.lHand[0]} y2={pose.lHand[1]} stroke={limbStroke} strokeWidth="6.8" />
          </g>

          {/* Arm & Shoulder Active Muscle Highlights */}
          {deltHighlight.active && (
            <>
              <circle cx={pose.lShoulder[0]} cy={pose.lShoulder[1]} r="6" fill={deltHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
              <circle cx={pose.rShoulder[0]} cy={pose.rShoulder[1]} r="6" fill={deltHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
            </>
          )}
          {(bicepHighlight.active || tricepHighlight.active) && (
            <>
              <circle cx={lBicep[0]} cy={lBicep[1]} r="5" fill={bicepHighlight.active ? bicepHighlight.fill : tricepHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
              <circle cx={rBicep[0]} cy={rBicep[1]} r="5" fill={bicepHighlight.active ? bicepHighlight.fill : tricepHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
            </>
          )}
          {forearmHighlight.active && (
            <>
              <circle cx={lForearm[0]} cy={lForearm[1]} r="4.5" fill={forearmHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
              <circle cx={rForearm[0]} cy={rForearm[1]} r="4.5" fill={forearmHighlight.fill} filter={`url(#muscleGlow-${spec.id})`} />
            </>
          )}

          {/* Joint Markers */}
          {[pose.lShoulder, pose.rShoulder, pose.lElbow, pose.rElbow, pose.lKnee, pose.rKnee].map((pt, idx) => (
            <circle key={idx} cx={pt[0]} cy={pt[1]} r="2.6" fill={jointFill} opacity="0.9" />
          ))}

          {/* Hand Dumbbells / Barbell rendered over hands */}
          {(spec.prop === 'dumbbells' ||
            spec.prop === 'single_dumbbell' ||
            spec.prop === 'bench_flat_db' ||
            spec.prop === 'bench_incline_db') &&
            renderDumbbells()}
          {(spec.prop === 'barbell' || spec.prop === 'bench_flat_bb') && renderBarbell()}

          {/* Hands */}
          <circle cx={pose.lHand[0]} cy={pose.lHand[1]} r="3.2" fill="#f5faf6" />
          <circle cx={pose.rHand[0]} cy={pose.rHand[1]} r="3.2" fill="#f5faf6" />
        </svg>
      </div>

      {/* Subtle Bottom Muscle Legend */}
      {!compact && (
        <div className="px-3.5 pb-2.5 flex items-center justify-between text-[10px] font-mono text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#a4ff78]" />
              <span>Primary Target</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <span>Assisting</span>
            </span>
          </div>
          <span className="text-[#a4ff78]/80 font-bold">Auto-Loop Guide</span>
        </div>
      )}
    </div>
  );
};
