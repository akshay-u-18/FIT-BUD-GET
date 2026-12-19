import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { DetailedExercise } from '../data/exerciseTypes';
import {
  evaluateAnimationPose2D,
  ExerciseAnimation2DSpec,
  Point2D,
  RIG,
  SolvedSkeleton2D,
} from '../data/characterRig2D';
import { getExerciseAnimation2D } from '../data/exerciseAnimations2D';

export interface WorkoutFigure2DProps {
  exercise?: DetailedExercise | null;
  exerciseName: string;
}

/** Builds a smooth anatomical capsule path tapering from radius r1 at `a` to radius r2 at `b`. */
function taperedLimbPath(a: Point2D, b: Point2D, r1: number, r2: number): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  if (d < 0.5) {
    return `M ${a[0] - r1} ${a[1]} A ${r1} ${r1} 0 1 0 ${a[0] + r1} ${a[1]} A ${r1} ${r1} 0 1 0 ${a[0] - r1} ${a[1]} Z`;
  }
  const nx = -dy / d;
  const ny = dx / d;
  const p1: Point2D = [a[0] + nx * r1, a[1] + ny * r1];
  const p2: Point2D = [b[0] + nx * r2, b[1] + ny * r2];
  const p3: Point2D = [b[0] - nx * r2, b[1] - ny * r2];
  const p4: Point2D = [a[0] - nx * r1, a[1] - ny * r1];
  return [
    `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`,
    `L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`,
    `A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${p3[0].toFixed(1)} ${p3[1].toFixed(1)}`,
    `L ${p4[0].toFixed(1)} ${p4[1].toFixed(1)}`,
    `A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`,
    'Z',
  ].join(' ');
}

function midPoint(a: Point2D, b: Point2D, t = 0.5): Point2D {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function angleDeg(a: Point2D, b: Point2D): number {
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
}

const OUTLINE = '#041C14';
const SKIN_MAIN = '#F3CFB0';
const SKIN_BACK = '#CCA383';
const SHIRT_MAIN = '#10B981';
const SHIRT_DARK = '#059669';
const SHORTS_MAIN = '#0B3528';
const SHORTS_TRIM = '#34D399';
const HAIR_COLOR = '#0D221B';

interface LimbColors {
  skin: string;
  sleeveOrShort?: string;
}

const BackLimbSet: React.FC<{
  sk: SolvedSkeleton2D;
  kind: 'arm' | 'leg';
}> = ({ sk, kind }) => {
  const colors: LimbColors = { skin: SKIN_BACK, sleeveOrShort: '#06261C' };

  if (kind === 'leg') {
    const knee = sk.rKnee;
    const hip = sk.rHip;
    const foot = sk.rFoot;
    const shortEnd = midPoint(hip, knee, 0.55);
    return (
      <g>
        <path d={taperedLimbPath(hip, knee, 6.8, 5.1)} fill={colors.skin} stroke={OUTLINE} strokeWidth={1.6} />
        <path d={taperedLimbPath(hip, shortEnd, 7.2, 6.4)} fill={colors.sleeveOrShort} stroke={OUTLINE} strokeWidth={1.5} />
        <path d={taperedLimbPath(knee, foot, 4.9, 3.5)} fill={colors.skin} stroke={OUTLINE} strokeWidth={1.6} />
        <Sneaker foot={foot} knee={knee} view={sk.view} facing={sk.facing} heelLift={sk.heelLift} back />
      </g>
    );
  }

  const sh = sk.rShoulder;
  const el = sk.rElbow;
  const ha = sk.rHand;
  const sleeveEnd = midPoint(sh, el, 0.36);
  return (
    <g>
      <path d={taperedLimbPath(sh, el, 5.1, 4.1)} fill={colors.skin} stroke={OUTLINE} strokeWidth={1.5} />
      <path d={taperedLimbPath(sh, sleeveEnd, 5.7, 5.0)} fill={SHIRT_DARK} stroke={OUTLINE} strokeWidth={1.4} />
      <path d={taperedLimbPath(el, ha, 4.0, 3.1)} fill={colors.skin} stroke={OUTLINE} strokeWidth={1.5} />
      <circle cx={ha[0]} cy={ha[1]} r={3.6} fill={colors.skin} stroke={OUTLINE} strokeWidth={1.4} />
    </g>
  );
};

const FrontLimbSet: React.FC<{
  sk: SolvedSkeleton2D;
  kind: 'arm' | 'leg';
  side?: 'l' | 'r';
}> = ({ sk, kind, side = 'l' }) => {
  if (kind === 'leg') {
    const hip = side === 'l' ? sk.lHip : sk.rHip;
    const knee = side === 'l' ? sk.lKnee : sk.rKnee;
    const foot = side === 'l' ? sk.lFoot : sk.rFoot;
    const shortEnd = midPoint(hip, knee, 0.56);
    return (
      <g>
        <path d={taperedLimbPath(hip, knee, 7.2, 5.3)} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.65} />
        <path d={taperedLimbPath(hip, shortEnd, 7.6, 6.7)} fill={SHORTS_MAIN} stroke={OUTLINE} strokeWidth={1.6} />
        <path d={taperedLimbPath(knee, foot, 5.1, 3.7)} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.65} />
        <Sneaker foot={foot} knee={knee} view={sk.view} facing={sk.facing} heelLift={sk.heelLift} />
      </g>
    );
  }

  const sh = side === 'l' ? sk.lShoulder : sk.rShoulder;
  const el = side === 'l' ? sk.lElbow : sk.rElbow;
  const ha = side === 'l' ? sk.lHand : sk.rHand;
  const sleeveEnd = midPoint(sh, el, 0.36);
  return (
    <g>
      <path d={taperedLimbPath(sh, el, 5.4, 4.3)} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.6} />
      <path d={taperedLimbPath(sh, sleeveEnd, 6.1, 5.3)} fill={SHIRT_MAIN} stroke={OUTLINE} strokeWidth={1.5} />
      <path d={taperedLimbPath(el, ha, 4.2, 3.2)} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.6} />
      <circle cx={ha[0]} cy={ha[1]} r={3.8} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.5} />
    </g>
  );
};

const Sneaker: React.FC<{
  foot: Point2D;
  knee: Point2D;
  view: 'side' | 'front';
  facing: 1 | -1;
  heelLift: number;
  back?: boolean;
}> = ({ foot, knee, view, facing, heelLift, back = false }) => {
  const upperColor = back ? '#059669' : '#10B981';
  const soleColor = back ? '#CBD5E1' : '#F8FAFC';

  if (view === 'front') {
    return (
      <g transform={`translate(${foot[0].toFixed(1)}, ${(foot[1] + 1).toFixed(1)})`}>
        <rect x={-5.5} y={-2.5} width={11} height={5.5} rx={2.8} fill={upperColor} stroke={OUTLINE} strokeWidth={1.4} />
        <rect x={-5.8} y={1.5} width={11.6} height={2.3} rx={1.1} fill={soleColor} stroke={OUTLINE} strokeWidth={1.1} />
      </g>
    );
  }

  // Side view shoe oriented naturally forward along facing (or rotated along shin if inverted/bridge)
  const shinDeg = angleDeg(knee, foot);
  const footOnGround = foot[1] > RIG.GROUND_Y - 12 && shinDeg > 35 && shinDeg < 145;
  const tilt = footOnGround ? (heelLift > 1 ? 16 * facing : 0) : (shinDeg - 90) * 0.35;

  return (
    <g transform={`translate(${foot[0].toFixed(1)}, ${foot[1].toFixed(1)}) scale(${facing}, 1) rotate(${tilt.toFixed(1)})`}>
      <path
        d="M -5 -2.5 L 1.5 -3.5 L 9.5 0.5 C 11 1.3 11 3 9 3.6 L -5.2 3.6 C -6.2 3.6 -6.5 1.5 -5 -2.5 Z"
        fill={upperColor}
        stroke={OUTLINE}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path
        d="M -5.4 2.4 L 9.6 2.4 C 10.2 3.2 9.4 4.1 8.4 4.1 L -4.8 4.1 C -5.8 4.1 -6 3 -5.4 2.4 Z"
        fill={soleColor}
        stroke={OUTLINE}
        strokeWidth={1.1}
      />
    </g>
  );
};

const TorsoAndHead: React.FC<{ sk: SolvedSkeleton2D }> = ({ sk }) => {
  const { hipCenter, shMid, head, neckBase, lShoulder, rShoulder, lHip, rHip, view, facing } = sk;
  const waistMid = midPoint(hipCenter, shMid, 0.25);

  // Head orientation angle relative to upright
  const headAngle = view === 'front' ? sk.headDeg + 90 : 0;

  return (
    <g>
      {/* Neck connecting torso seamlessly to head */}
      <path d={taperedLimbPath(neckBase, head, 4.6, 4.1)} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.5} />

      {/* Torso */}
      {view === 'front' ? (
        <g>
          {/* Shorts Pelvis Block */}
          <path
            d={`M ${(lHip[0] - 2).toFixed(1)} ${(lHip[1] - 4).toFixed(1)}
                L ${(rHip[0] + 2).toFixed(1)} ${(rHip[1] - 4).toFixed(1)}
                L ${(rHip[0] + 3).toFixed(1)} ${(rHip[1] + 6).toFixed(1)}
                L ${(lHip[0] - 3).toFixed(1)} ${(lHip[1] + 6).toFixed(1)} Z`}
            fill={SHORTS_MAIN}
            stroke={OUTLINE}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {/* Athletic Top Trapezoid */}
          <path
            d={`M ${lShoulder[0].toFixed(1)} ${lShoulder[1].toFixed(1)}
                Q ${shMid[0].toFixed(1)} ${(shMid[1] - 4).toFixed(1)} ${rShoulder[0].toFixed(1)} ${rShoulder[1].toFixed(1)}
                L ${(rHip[0] + 1).toFixed(1)} ${(rHip[1] - 2).toFixed(1)}
                L ${(lHip[0] - 1).toFixed(1)} ${(lHip[1] - 2).toFixed(1)} Z`}
            fill={SHIRT_MAIN}
            stroke={OUTLINE}
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
          {/* Jersey Waist Trim */}
          <line
            x1={lHip[0]}
            y1={lHip[1] - 2}
            x2={rHip[0]}
            y2={rHip[1] - 2}
            stroke={SHORTS_TRIM}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          {/* Subtle Center Collar */}
          <path
            d={`M ${(shMid[0] - 5).toFixed(1)} ${(shMid[1] - 2).toFixed(1)} Q ${shMid[0].toFixed(1)} ${(shMid[1] + 3).toFixed(1)} ${(shMid[0] + 5).toFixed(1)} ${(shMid[1] - 2).toFixed(1)}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth={1.3}
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Side View Athletic Shirt + Shorts Waist */}
          <path d={taperedLimbPath(hipCenter, shMid, 7.2, 9.6)} fill={SHIRT_MAIN} stroke={OUTLINE} strokeWidth={1.7} />
          <path d={taperedLimbPath(hipCenter, waistMid, 7.5, 7.3)} fill={SHORTS_MAIN} stroke={OUTLINE} strokeWidth={1.6} />
          <circle cx={shMid[0]} cy={shMid[1]} r={7.2} fill={SHIRT_MAIN} />
          {/* Subtle side seam highlight */}
          <path
            d={taperedLimbPath(waistMid, shMid, 3.2, 4.6)}
            fill={SHIRT_DARK}
            opacity={0.45}
          />
        </g>
      )}

      {/* Expressive Athletic Head & Hair */}
      <g transform={`translate(${head[0].toFixed(1)}, ${head[1].toFixed(1)}) rotate(${headAngle.toFixed(1)})`}>
        {view === 'front' ? (
          <g>
            <ellipse cx={0} cy={0} rx={9.8} ry={10.8} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.6} />
            {/* Modern athletic hair top */}
            <path
              d="M -9.6 -2 C -10.5 -10.5, -4 -12.8, 0 -12.5 C 5.5 -12.8, 10.5 -10, 9.6 -2 C 7.5 -5.8, 3 -7.5, -2 -6.5 C -6 -5.8, -8 -4, -9.6 -2 Z"
              fill={HAIR_COLOR}
              stroke={OUTLINE}
              strokeWidth={1.3}
            />
            {/* Clean balanced eyes */}
            <circle cx={-3.4} cy={0.5} r={1.25} fill={OUTLINE} />
            <circle cx={3.4} cy={0.5} r={1.25} fill={OUTLINE} />
            <path d="M -2.2 4.6 Q 0 6.1 2.2 4.6" fill="none" stroke="#9B674B" strokeWidth={1.2} strokeLinecap="round" />
          </g>
        ) : (
          <g transform={`rotate(${(sk.headDeg + 90).toFixed(1)}) scale(${facing}, 1)`}>
            <ellipse cx={0} cy={0} rx={9.6} ry={10.6} fill={SKIN_MAIN} stroke={OUTLINE} strokeWidth={1.6} />
            {/* Athletic swept hair */}
            <path
              d="M -8.8 2.5 C -10.8 -4.5, -7 -12, 1.5 -11.5 C 6.8 -11.2, 10 -7.5, 8.8 -3.5 C 5 -6.2, -1 -6.2, -3.5 -2.2 C -4.8 0, -5.8 3.2, -8.8 2.5 Z"
              fill={HAIR_COLOR}
              stroke={OUTLINE}
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
            {/* Ear & forward gaze eye */}
            <circle cx={-2.5} cy={1.2} r={2.2} fill={SKIN_BACK} stroke={OUTLINE} strokeWidth={1.1} />
            <circle cx={5.4} cy={-0.4} r={1.3} fill={OUTLINE} />
            <path d="M 4.4 4.2 Q 6.4 4.5 7.4 3.5" fill="none" stroke="#9B674B" strokeWidth={1.15} strokeLinecap="round" />
          </g>
        )}
      </g>
    </g>
  );
};

const MuscleHighlightsOverlay: React.FC<{
  sk: SolvedSkeleton2D;
  exercise?: DetailedExercise | null;
  intensity: number;
  blurId: string;
}> = ({ sk, exercise, intensity, blurId }) => {
  const zones: { pt: Point2D; r: number; primary: boolean }[] = [];
  const primaryList = exercise?.highlightMuscles?.primary || [];
  const secondaryList = exercise?.highlightMuscles?.secondary || [];
  const torsoMid = midPoint(sk.hipCenter, sk.shMid, 0.58);
  const absMid = midPoint(sk.hipCenter, sk.shMid, 0.32);

  const pushMuscle = (key: string, primary: boolean) => {
    const k = key.toLowerCase();
    if (k.includes('chest')) zones.push({ pt: midPoint(sk.shMid, torsoMid, 0.45), r: 10, primary });
    else if (k.includes('lat') || k.includes('back')) zones.push({ pt: torsoMid, r: 11, primary });
    else if (k.includes('deltoid') || k.includes('shoulder')) {
      zones.push({ pt: sk.lShoulder, r: 7.5, primary });
      if (sk.view === 'front') zones.push({ pt: sk.rShoulder, r: 7.5, primary });
    } else if (k.includes('trap')) zones.push({ pt: midPoint(sk.shMid, sk.neckBase, 0.5), r: 8, primary });
    else if (k.includes('bicep') || k.includes('tricep')) {
      zones.push({ pt: midPoint(sk.lShoulder, sk.lElbow, 0.55), r: 6.5, primary });
      if (sk.view === 'front') zones.push({ pt: midPoint(sk.rShoulder, sk.rElbow, 0.55), r: 6.5, primary });
    } else if (k.includes('forearm')) {
      zones.push({ pt: midPoint(sk.lElbow, sk.lHand, 0.45), r: 5.5, primary });
    } else if (k.includes('abs') || k.includes('oblique')) {
      zones.push({ pt: absMid, r: 9.5, primary });
    } else if (k.includes('glute')) {
      zones.push({ pt: sk.hipCenter, r: 9.5, primary });
    } else if (k.includes('quad') || k.includes('hamstring')) {
      zones.push({ pt: midPoint(sk.lHip, sk.lKnee, 0.5), r: 8.5, primary });
      if (sk.view === 'front') zones.push({ pt: midPoint(sk.rHip, sk.rKnee, 0.5), r: 8.5, primary });
    } else if (k.includes('calv')) {
      zones.push({ pt: midPoint(sk.lKnee, sk.lFoot, 0.42), r: 6.5, primary });
      if (sk.view === 'front') zones.push({ pt: midPoint(sk.rKnee, sk.rFoot, 0.42), r: 6.5, primary });
    }
  };

  primaryList.forEach((m) => pushMuscle(m, true));
  secondaryList.slice(0, 2).forEach((m) => pushMuscle(m, false));

  const primaryOpacity = 0.22 + intensity * 0.34;
  const secondaryOpacity = 0.14 + intensity * 0.18;

  return (
    <g pointerEvents="none">
      {zones.map((z, idx) => (
        <circle
          key={idx}
          cx={z.pt[0]}
          cy={z.pt[1]}
          r={z.r}
          fill={z.primary ? '#4ADE80' : '#38BDF8'}
          opacity={z.primary ? primaryOpacity : secondaryOpacity}
          filter={`url(#${blurId})`}
        />
      ))}
    </g>
  );
};

const BackgroundProps: React.FC<{
  spec: ExerciseAnimation2DSpec;
  sk: SolvedSkeleton2D;
}> = ({ spec, sk }) => {
  const floorY = RIG.GROUND_Y;
  const benchY = RIG.BENCH_Y;

  return (
    <g>
      {spec.prop === 'mat' && (
        <g>
          <rect x={44} y={floorY - 4} width={252} height={7} rx={3.5} fill="#0F4A37" stroke="#34D399" strokeOpacity={0.35} strokeWidth={1.2} />
          <line x1={52} y1={floorY - 2} x2={288} y2={floorY - 2} stroke="#6EE7B7" strokeOpacity={0.25} strokeWidth={1} />
        </g>
      )}

      {spec.prop === 'wall' && (
        <g>
          <rect
            x={(spec.propAnchor?.[0] ?? 112) - 8}
            y={spec.propAnchor?.[1] ?? 40}
            width={10}
            height={floorY - (spec.propAnchor?.[1] ?? 40)}
            rx={2}
            fill="#0D3B2C"
            stroke="#6EE7B7"
            strokeOpacity={0.3}
            strokeWidth={1.2}
          />
        </g>
      )}

      {spec.prop === 'box_step' && (
        <g>
          {(() => {
            const bx = spec.propAnchor?.[0] ?? 150;
            const by = spec.propAnchor?.[1] ?? 156;
            const h = floorY - by;
            return (
              <g>
                <rect x={bx - 22} y={by} width={44} height={h} rx={4} fill="#0F3D2E" stroke="#6EE7B7" strokeOpacity={0.45} strokeWidth={1.4} />
                <rect x={bx - 22} y={by} width={44} height={5} rx={2.5} fill="#10B981" opacity={0.4} />
              </g>
            );
          })()}
        </g>
      )}

      {spec.prop === 'bench_flat' && (
        <g>
          <rect x={122} y={benchY} width={10} height={floorY - benchY} rx={2} fill="#0B2E22" stroke="#6EE7B7" strokeOpacity={0.35} strokeWidth={1.2} />
          <rect x={208} y={benchY} width={10} height={floorY - benchY} rx={2} fill="#0B2E22" stroke="#6EE7B7" strokeOpacity={0.35} strokeWidth={1.2} />
          <rect x={108} y={benchY - 5} width={124} height={10} rx={4} fill="#0F4735" stroke="#6EE7B7" strokeOpacity={0.45} strokeWidth={1.4} />
        </g>
      )}

      {spec.prop === 'bench_incline' && (
        <g>
          <line x1={124} y1={benchY + 2} x2={114} y2={floorY} stroke="#0B2E22" strokeWidth={7} strokeLinecap="round" />
          <line x1={186} y1={benchY + 2} x2={192} y2={floorY} stroke="#0B2E22" strokeWidth={7} strokeLinecap="round" />
          <rect x={156} y={benchY - 4} width={42} height={9} rx={4} fill="#0F4735" stroke="#6EE7B7" strokeOpacity={0.45} strokeWidth={1.4} />
          <line x1={126} y1={benchY - 38} x2={160} y2={benchY} stroke="#0F4735" strokeWidth={11} strokeLinecap="round" />
          <line x1={126} y1={benchY - 38} x2={160} y2={benchY} stroke="#6EE7B7" strokeOpacity={0.45} strokeWidth={1.2} strokeLinecap="round" />
        </g>
      )}

      {spec.prop === 'leg_press_machine' && (
        <g>
          <line x1={124} y1={benchY - 36} x2={166} y2={benchY + 4} stroke="#0F4735" strokeWidth={12} strokeLinecap="round" />
          <line x1={134} y1={floorY} x2={236} y2={floorY - 72} stroke="#14533E" strokeWidth={5} strokeLinecap="round" />
          <line
            x1={sk.lFoot[0] + 6}
            y1={sk.lFoot[1] - 18}
            x2={sk.lFoot[0] + 18}
            y2={sk.lFoot[1] + 16}
            stroke="#34D399"
            strokeWidth={6}
            strokeLinecap="round"
          />
          <rect x={122} y={benchY} width={10} height={floorY - benchY} rx={2} fill="#0B2E22" />
        </g>
      )}

      {spec.prop === 'pullup_bar' && (
        <g>
          <line x1={108} y1={RIG.BAR_Y} x2={108} y2={floorY} stroke="#134E3A" strokeWidth={5} strokeLinecap="round" />
          <line x1={232} y1={RIG.BAR_Y} x2={232} y2={floorY} stroke="#134E3A" strokeWidth={5} strokeLinecap="round" />
          <line x1={104} y1={RIG.BAR_Y} x2={236} y2={RIG.BAR_Y} stroke="#A7F3D0" strokeWidth={5} strokeLinecap="round" />
        </g>
      )}

      {spec.prop === 'parallel_bars' && (
        <g>
          <line x1={134} y1={112} x2={134} y2={floorY} stroke="#134E3A" strokeWidth={5} strokeLinecap="round" />
          <line x1={206} y1={112} x2={206} y2={floorY} stroke="#134E3A" strokeWidth={5} strokeLinecap="round" />
          <line x1={126} y1={112} x2={214} y2={112} stroke="#A7F3D0" strokeWidth={5} strokeLinecap="round" />
        </g>
      )}

      {/* Resistance bands routed cleanly to anchor/feet */}
      {spec.prop === 'band_underfoot' && (
        <g stroke="#5EEAD4" strokeWidth={2.5} strokeLinecap="round" fill="none" opacity={0.9}>
          <line x1={sk.lFoot[0]} y1={sk.lFoot[1]} x2={sk.lHand[0]} y2={sk.lHand[1]} />
          {sk.view === 'front' && <line x1={sk.rFoot[0]} y1={sk.rFoot[1]} x2={sk.rHand[0]} y2={sk.rHand[1]} />}
        </g>
      )}

      {(spec.prop === 'band_anchor_front' || spec.prop === 'band_anchor_high') && (
        <g>
          {(() => {
            const ax = spec.propAnchor?.[0] ?? 264;
            const ay = spec.propAnchor?.[1] ?? 108;
            return (
              <g>
                <circle cx={ax} cy={ay} r={5} fill="#34D399" stroke={OUTLINE} strokeWidth={1.4} />
                <line x1={ax} y1={ay} x2={sk.lHand[0]} y2={sk.lHand[1]} stroke="#5EEAD4" strokeWidth={2.6} strokeLinecap="round" />
                {sk.view === 'front' && (
                  <line x1={ax} y1={ay} x2={sk.rHand[0]} y2={sk.rHand[1]} stroke="#5EEAD4" strokeWidth={2.2} strokeLinecap="round" opacity={0.75} />
                )}
              </g>
            );
          })()}
        </g>
      )}

      {spec.prop === 'band_behind_back' && (
        <line
          x1={sk.shMid[0] - 8}
          y1={sk.shMid[1] + 6}
          x2={sk.lHand[0]}
          y2={sk.lHand[1]}
          stroke="#5EEAD4"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      )}

      {spec.prop === 'band_ankles' && (
        <line
          x1={sk.lFoot[0]}
          y1={sk.lFoot[1] - 5}
          x2={sk.rFoot[0]}
          y2={sk.rFoot[1] - 5}
          stroke="#5EEAD4"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

const ForegroundProps: React.FC<{
  spec: ExerciseAnimation2DSpec;
  sk: SolvedSkeleton2D;
  phase01: number;
}> = ({ spec, sk, phase01 }) => {
  const drawDumbbell = (pt: Point2D, angle: number, scale = 1, key?: string) => (
    <g key={key} transform={`translate(${pt[0].toFixed(1)}, ${pt[1].toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})`}>
      <rect x={-9} y={-2} width={18} height={4} rx={1.5} fill="#94A3B8" stroke={OUTLINE} strokeWidth={1.1} />
      <rect x={-11.5} y={-5.5} width={5.5} height={11} rx={2} fill="#1E293B" stroke="#34D399" strokeWidth={1.1} />
      <rect x={6} y={-5.5} width={5.5} height={11} rx={2} fill="#1E293B" stroke="#34D399" strokeWidth={1.1} />
    </g>
  );

  if (spec.prop === 'dumbbells') {
    if (sk.view === 'front') {
      return (
        <g>
          {drawDumbbell(sk.lHand, 0, 0.95, 'l-db')}
          {drawDumbbell(sk.rHand, 0, 0.95, 'r-db')}
        </g>
      );
    }
    return <g>{drawDumbbell(sk.lHand, angleDeg(sk.lElbow, sk.lHand) + 90, 1, 's-db')}</g>;
  }

  if (spec.prop === 'single_dumbbell') {
    const mid = midPoint(sk.lHand, sk.rHand);
    return <g>{drawDumbbell(mid, 0, 1.15, 'single-db')}</g>;
  }

  if (spec.prop === 'barbell') {
    if (sk.view === 'front') {
      const dx = sk.rHand[0] - sk.lHand[0];
      const dy = sk.rHand[1] - sk.lHand[1];
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      const mid = midPoint(sk.lHand, sk.rHand);
      return (
        <g transform={`translate(${mid[0].toFixed(1)}, ${mid[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
          <rect x={-46} y={-1.8} width={92} height={3.6} rx={1.5} fill="#CBD5E1" stroke={OUTLINE} strokeWidth={1.1} />
          <rect x={-44} y={-10} width={6} height={20} rx={2} fill="#0F172A" stroke="#34D399" strokeWidth={1.2} />
          <rect x={-37} y={-7.5} width={4.5} height={15} rx={1.5} fill="#1E293B" stroke="#34D399" strokeWidth={1} />
          <rect x={38} y={-10} width={6} height={20} rx={2} fill="#0F172A" stroke="#34D399" strokeWidth={1.2} />
          <rect x={32.5} y={-7.5} width={4.5} height={15} rx={1.5} fill="#1E293B" stroke="#34D399" strokeWidth={1} />
        </g>
      );
    }
    return (
      <g transform={`translate(${sk.lHand[0].toFixed(1)}, ${sk.lHand[1].toFixed(1)})`}>
        <circle cx={0} cy={0} r={10.5} fill="#0F172A" stroke="#34D399" strokeWidth={1.5} />
        <circle cx={0} cy={0} r={4} fill="#CBD5E1" stroke={OUTLINE} strokeWidth={1} />
      </g>
    );
  }

  if (spec.prop === 'towel') {
    return (
      <line
        x1={sk.lHand[0]}
        y1={sk.lHand[1]}
        x2={sk.rHand[0]}
        y2={sk.rHand[1]}
        stroke="#E2E8F0"
        strokeWidth={3.2}
        strokeLinecap="round"
      />
    );
  }

  if (spec.prop === 'jump_rope') {
    const midX = (sk.lHand[0] + sk.rHand[0]) / 2;
    const arcY = 186 - Math.sin(phase01 * Math.PI) * 140;
    return (
      <path
        d={`M ${sk.lHand[0].toFixed(1)} ${sk.lHand[1].toFixed(1)} Q ${midX.toFixed(1)} ${arcY.toFixed(1)} ${sk.rHand[0].toFixed(1)} ${sk.rHand[1].toFixed(1)}`}
        fill="none"
        stroke="#5EEAD4"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.85}
      />
    );
  }

  return null;
};

export const WorkoutFigure2D: React.FC<WorkoutFigure2DProps> = ({ exercise, exerciseName }) => {
  const animSpec = useMemo(
    () => getExerciseAnimation2D(exercise?.animationKey || exercise?.id),
    [exercise?.animationKey, exercise?.id]
  );

  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');
  const floorGlowId = `stageFloorGlow-${uid}`;
  const muscleBlurId = `muscleGlowBlur-${uid}`;

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isInViewport, setIsInViewport] = useState<boolean>(true);
  const [phase01, setPhase01] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const accumMsRef = useRef<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '220px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    lastTsRef.current = null;
    accumMsRef.current = 0;
    setPhase01(0);
  }, [animSpec.id]);

  useEffect(() => {
    if (!isPlaying || !isInViewport) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const tick = (ts: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = ts;
      }
      const dt = Math.min(50, Math.max(0, ts - lastTsRef.current));
      lastTsRef.current = ts;
      accumMsRef.current = (accumMsRef.current + dt) % animSpec.cycleMs;
      setPhase01(accumMsRef.current / animSpec.cycleMs);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, isInViewport, animSpec.cycleMs]);

  const { skeleton, intensity } = useMemo(
    () => evaluateAnimationPose2D(animSpec, phase01),
    [animSpec, phase01]
  );

  const currentPhaseLabel = intensity >= 0.5 ? animSpec.phaseLabels[1] : animSpec.phaseLabels[0];

  const guideSvgPath = useMemo(() => {
    const g = animSpec.guidePath;
    if (g.type === 'circle') {
      return `M ${(g.from[0] - 12).toFixed(1)} ${g.from[1].toFixed(1)} a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0`;
    }
    if (g.type === 'arc' && g.ctrl) {
      return `M ${g.from[0]} ${g.from[1]} Q ${g.ctrl[0]} ${g.ctrl[1]} ${g.to[0]} ${g.to[1]}`;
    }
    return `M ${g.from[0]} ${g.from[1]} L ${g.to[0]} ${g.to[1]}`;
  }, [animSpec.guidePath]);

  return (
    <div ref={containerRef} className="rounded-xl bg-[#031912]/72 border border-[#6EE7B7]/25 overflow-hidden">
      {/* Compact Top Control Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[#6EE7B7]/15 bg-[#052419]/65">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold text-[#5EEAD4] uppercase tracking-wider shrink-0">
            2D Form Demo
          </span>
          <span className="text-xs text-[#DCF2E7] font-medium truncate">
            {exercise?.name || exerciseName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              accumMsRef.current = 0;
              lastTsRef.current = null;
              setPhase01(0);
            }}
            className="p-1.5 rounded-md text-[#A7D7BE] hover:text-white hover:bg-[#0D3B2C] transition"
            aria-label="Restart exercise demonstration"
            title="Restart"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#15803D]/85 hover:bg-[#15803D] text-white text-[11px] font-semibold border border-[#4ADE80]/30 transition"
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>

      {/* Main 2D Vector Stage */}
      <div className="relative flex items-center justify-center px-3 pt-2 pb-1 bg-gradient-to-b from-[#042117]/75 to-[#02140E]/90">
        <svg
          viewBox={`0 0 ${RIG.VIEW_W} ${RIG.VIEW_H}`}
          className="w-full max-w-[420px] h-auto select-none"
          role="img"
          aria-label={`2D exercise form demonstration for ${exercise?.name || exerciseName}`}
        >
          <defs>
            <radialGradient id={floorGlowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>
            <filter id={muscleBlurId} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>

          {/* Subtle Studio Floor Grid & Spotlight */}
          <ellipse cx={RIG.CENTER_X} cy={RIG.GROUND_Y + 2} rx={118} ry={12} fill={`url(#${floorGlowId})`} />
          <line
            x1={26}
            y1={RIG.GROUND_Y}
            x2={RIG.VIEW_W - 26}
            y2={RIG.GROUND_Y}
            stroke="#6EE7B7"
            strokeOpacity={0.28}
            strokeWidth={1.5}
            strokeLinecap="round"
          />

          {/* Subtle Dashed Motion Guide */}
          <path
            d={guideSvgPath}
            fill="none"
            stroke="#5EEAD4"
            strokeOpacity={0.34}
            strokeWidth={1.5}
            strokeDasharray="3.5 3.5"
            strokeLinecap="round"
          />

          {/* Background Equipment & Anchor Props */}
          <BackgroundProps spec={animSpec} sk={skeleton} />

          {/* Back Limbs (Far Side in Side View) */}
          {skeleton.view === 'side' && (
            <g>
              <BackLimbSet sk={skeleton} kind="leg" />
              <BackLimbSet sk={skeleton} kind="arm" />
            </g>
          )}

          {/* Front View Symmetrical Legs Behind Pelvis & Shirt */}
          {skeleton.view === 'front' && (
            <g>
              <FrontLimbSet sk={skeleton} kind="leg" side="l" />
              <FrontLimbSet sk={skeleton} kind="leg" side="r" />
            </g>
          )}

          {/* Connected Torso, Shorts, Neck & Head */}
          <TorsoAndHead sk={skeleton} />

          {/* Front/Primary Limbs */}
          {skeleton.view === 'side' ? (
            <g>
              <FrontLimbSet sk={skeleton} kind="leg" side="l" />
              <FrontLimbSet sk={skeleton} kind="arm" side="l" />
            </g>
          ) : (
            <g>
              <FrontLimbSet sk={skeleton} kind="arm" side="l" />
              <FrontLimbSet sk={skeleton} kind="arm" side="r" />
            </g>
          )}

          {/* Target Muscle Activation Glow */}
          <MuscleHighlightsOverlay sk={skeleton} exercise={exercise} intensity={intensity} blurId={muscleBlurId} />

          {/* Foreground Hand-Held Equipment */}
          <ForegroundProps spec={animSpec} sk={skeleton} phase01={phase01} />
        </svg>
      </div>

      {/* Phase Cue & Loop Scrub Progress */}
      <div className="px-3.5 py-2 border-t border-[#6EE7B7]/15 bg-[#052419]/65 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#A7F3D0] font-semibold">{currentPhaseLabel}</span>
          <span className="text-[#A7D7BE] tabular-nums text-[11px]">
            Cycle {Math.round(phase01 * 100)}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#031610] overflow-hidden border border-[#6EE7B7]/15">
          <div
            className="h-full bg-gradient-to-r from-[#10B981] to-[#5EEAD4]"
            style={{ width: `${(intensity * 100).toFixed(1)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
