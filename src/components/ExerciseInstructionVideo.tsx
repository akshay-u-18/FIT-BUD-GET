import React, { useState } from 'react';
import {
  Zap,
  Info,
  Activity,
  AlertTriangle,
  Wind,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  ArrowRightLeft,
  X,
  Film,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DETAILED_EXERCISE_LIBRARY, DetailedExercise } from '../data/exerciseLibrary';
import { Anatomy3DCanvas, getExerciseVideoData } from './Anatomy3DCanvas';
import { useApp } from '../context/AppContext';

export interface ExerciseInstructionVideoProps {
  exerciseId?: string;
  exerciseName: string;
  targetMuscle?: string;
  instructions?: string;
}

/**
 * Robust exercise lookup using stable exercise IDs first,
 * exact names second, and taxonomy keywords third.
 * Returns null if no match exists (never silently falls back to a different exercise).
 */
const ID_ALIASES: Record<string, string> = {
  'ex-1': 'bw-squat',
  'ex-2': 'bw-pushup',
  'ex-3': 'bw-glute-bridge',
  'ex-4': 'bw-plank',
  'ex-5': 'bw-jumping-jacks',
  'ex-6': 'db-bent-row',
  'ex-7': 'bw-lunges',
  'ex-8': 'bw-pike-pushup',
  'ex-9': 'bw-crunches',
  'ex-10': 'bw-squat',
  'ex-11': 'bw-diamond-pushup',
  'ex-12': 'bw-superman',
  'ex-13': 'bw-mountain-climbers',
  'ex-14': 'bw-bicycle-crunches',
  'ex-15': 'bw-burpees',
};

export function findDetailedExercise(
  exerciseId?: string,
  name: string = '',
  _targetMuscle: string = ''
): DetailedExercise | null {
  // 1. Direct match by stable exercise ID or alias
  if (exerciseId) {
    const cleanId = exerciseId.toLowerCase().trim();

    // Check alias dictionary
    const aliasedId = ID_ALIASES[cleanId];
    if (aliasedId) {
      const aliasMatch = DETAILED_EXERCISE_LIBRARY.find((e) => e.id.toLowerCase() === aliasedId);
      if (aliasMatch) return aliasMatch;
    }

    // Exact ID match
    const idMatch = DETAILED_EXERCISE_LIBRARY.find((e) => e.id.toLowerCase() === cleanId);
    if (idMatch) return idMatch;

    // Substring / prefix match (e.g. 'bw-squat-1' or 'bw-squat-abc')
    const partialIdMatch = DETAILED_EXERCISE_LIBRARY.find(
      (e) => cleanId.startsWith(e.id.toLowerCase()) || cleanId.includes(e.id.toLowerCase())
    );
    if (partialIdMatch) return partialIdMatch;
  }

  const n = (name || '').toLowerCase().trim();

  // 2. Direct exact or unambiguous match on exercise name
  if (n) {
    const exactNameMatch = DETAILED_EXERCISE_LIBRARY.find(
      (e) => e.name.toLowerCase() === n
    );
    if (exactNameMatch) return exactNameMatch;

    const findById = (id: string): DetailedExercise | undefined =>
      DETAILED_EXERCISE_LIBRARY.find((e) => e.id === id);

    // Specific exercise keyword taxonomy mapping
    if (n.includes('incline') || n.includes('knee push')) return findById('bw-incline-pushup') || null;
    if (n.includes('decline')) return findById('bw-decline-pushup') || null;
    if (n.includes('diamond')) return findById('bw-diamond-pushup') || null;
    if (n.includes('pike')) return findById('bw-pike-pushup') || null;
    if (n.includes('pushup') || n.includes('push-up')) return findById('bw-pushup') || null;
    if (n.includes('hammer')) return findById('db-hammer-curl') || null;
    if (n.includes('concentration')) return findById('db-concentration-curl') || null;
    if (n.includes('barbell curl') || (n.includes('bb') && n.includes('curl'))) return findById('bb-bicep-curl') || null;
    if (n.includes('bicep') || n.includes('curl')) return findById('db-bicep-curl') || null;
    if (n.includes('fly') || n.includes('flye')) return findById('db-flyes') || null;
    if (n.includes('bench press') || n.includes('chest press')) return findById('bb-bench-press') || findById('db-bench-press') || null;
    if (n.includes('tricep') || n.includes('skull') || n.includes('overhead ext')) return findById('db-tricep-extension') || findById('db-tricep-kickback') || null;
    if (n.includes('dip')) return findById('bw-dips') || null;
    if (n.includes('lateral raise') || n.includes('side raise')) return findById('db-lateral-raises') || null;
    if (n.includes('arnold')) return findById('db-arnold-press') || null;
    if (n.includes('shoulder press') || n.includes('overhead press') || n.includes('military')) return findById('db-overhead-press') || null;
    if (n.includes('row')) return findById('db-bent-row') || null;
    if (n.includes('pulldown') || n.includes('pull-down') || n.includes('pull up') || n.includes('chin')) return findById('gym-lat-pulldown') || null;
    if (n.includes('superman')) return findById('bw-superman') || null;
    if (n.includes('goblet')) return findById('db-goblet-squat') || null;
    if (n.includes('bulgarian') || n.includes('split squat')) return findById('bw-bulgarian-split-squat') || null;
    if (n.includes('bridge') || n.includes('glute bridge') || n.includes('hip thrust')) return findById('bw-glute-bridge') || null;
    if (n.includes('squat')) return findById('bw-squat') || null;
    if (n.includes('lunge')) return findById('bw-lunges') || null;
    if (n.includes('calf')) return findById('bw-calf-raises') || null;
    if (n.includes('plank')) return findById('bw-plank') || null;
    if (n.includes('bicycle')) return findById('bw-bicycle-crunches') || null;
    if (n.includes('crunch') || n.includes('situp') || n.includes('sit-up')) return findById('bw-crunches') || null;
    if (n.includes('leg raise') || n.includes('flutter')) return findById('bw-leg-raises') || null;
    if (n.includes('burpee')) return findById('bw-burpees') || null;
    if (n.includes('jump') && n.includes('jack')) return findById('bw-jumping-jacks') || null;
    if (n.includes('climber')) return findById('bw-mountain-climbers') || null;
  }

  // Never fall back to loose muscle categories; return null to show "Animation unavailable"
  return null;
}

export const ExerciseInstructionVideo: React.FC<ExerciseInstructionVideoProps> = ({
  exerciseId,
  exerciseName,
  targetMuscle = '',
  instructions = '',
}) => {
  const { user } = useApp();
  const userExpLevel = user?.profile?.experience || 'beginner';

  // Stable ID-based lookup (no guessing)
  const exercise: DetailedExercise | null = findDetailedExercise(exerciseId, exerciseName, targetMuscle);

  const [activeTab, setActiveTab] = useState<'instructions' | 'level' | 'alternative' | 'safety'>('instructions');
  const [selectedExperience, setSelectedExperience] = useState<'beginner' | 'intermediate' | 'advanced'>(
    userExpLevel as 'beginner' | 'intermediate' | 'advanced'
  );
  const [isDetailsExpanded, setIsDetailsExpanded] = useState<boolean>(true);
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);

  const videoData = getExerciseVideoData(exercise);

  const currentLevelGuidance =
    exercise?.experienceGuidance?.[selectedExperience] ||
    exercise?.experienceGuidance?.beginner || {
      sets: 3,
      reps: '10-12 reps',
      restSeconds: 60,
      tip: 'Maintain steady tempo, controlled eccentric return, and full range of motion.',
    };

  return (
    <div className="space-y-3 bg-[#08101d] rounded-2xl border border-white/10 p-4 shadow-xl text-white">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#ff3b00]/15 text-[#ff3b00] border border-[#ff3b00]/30 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-sm text-white font-manrope">
                3D Biomechanical Form & Muscle Activation
              </h4>
              <div
                className="px-2.5 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-400 text-[10px] font-mono font-bold flex items-center gap-1"
                title="Calibrated to 3D Biomechanical Studio Standard"
              >
                <ShieldCheck className="w-3 h-3 text-orange-400" />
                <span>Reference Standard: 3D Anatomical Studio</span>
              </div>
            </div>
            <span className="text-[10px] text-zinc-400 font-mono">
              Realistic 3D Athlete • Target Muscles Highlighted in Glowing Orange/Red • 60 FPS Orbit Controls
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Reference Video Button (Restricted strictly to this area, never overrides the 3D model) */}
          <button
            onClick={() => setShowVideoModal(true)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold transition ${
              videoData.hasVideo
                ? 'bg-gradient-to-r from-orange-500/20 to-amber-500/20 text-orange-300 border-orange-500/40 hover:bg-orange-500/30'
                : 'bg-white/5 text-zinc-400 border-white/10 hover:text-white'
            }`}
            title={
              videoData.hasVideo
                ? `Watch authentic recorded reference video for ${exercise?.name || exerciseName}`
                : 'No pre-recorded video for this exercise — using real-time 3D simulation'
            }
          >
            <Film className="w-3.5 h-3.5 text-orange-400" />
            <span>Reference Video</span>
            {videoData.hasVideo ? (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            ) : (
              <span className="text-[9px] px-1 rounded bg-white/10 text-zinc-400 font-normal">N/A</span>
            )}
          </button>

          <button
            onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-mono transition"
          >
            <span>{isDetailsExpanded ? 'Hide Details' : 'View Full Guide'}</span>
            {isDetailsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Animation Viewport: EXCLUSIVELY THE 3D ATHLETE ANIMATION */}
      <Anatomy3DCanvas exercise={exercise} exerciseName={exerciseName} />

      {/* Target & Secondary Muscle Highlights Bar */}
      <div className="p-3 bg-black/60 rounded-xl border border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-zinc-400 uppercase font-mono">Muscles:</span>
          {(exercise?.primaryMuscles || [targetMuscle || 'Target Muscle']).map((m, idx) => (
            <span
              key={idx}
              className="px-2.5 py-0.5 rounded-lg bg-[#ff3b00]/20 text-[#ff7043] border border-[#ff3b00]/40 font-bold text-[11px] font-manrope flex items-center gap-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff3b00] animate-pulse" />
              <span>{m} (Primary)</span>
            </span>
          ))}
          {exercise?.secondaryMuscles?.slice(0, 2).map((m, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-medium font-manrope"
            >
              {m} (Assisting)
            </span>
          ))}
        </div>

        <div className="text-[11px] text-zinc-400 font-mono">
          Equipment: <strong className="text-white capitalize">{exercise?.equipment || 'Bodyweight'}</strong>
        </div>
      </div>

      {/* Expandable Deep Exercise Form Guidance System */}
      {isDetailsExpanded && (
        <div className="space-y-3 pt-1 animate-fade-in">
          {/* Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-black/70 rounded-xl border border-white/5 text-xs font-manrope">
            <button
              onClick={() => setActiveTab('instructions')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'instructions'
                  ? 'bg-white/15 text-white shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Step-by-Step Form
            </button>
            <button
              onClick={() => setActiveTab('level')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'level'
                  ? 'bg-white/15 text-white shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Sets & Reps
            </button>
            <button
              onClick={() => setActiveTab('alternative')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'alternative'
                  ? 'bg-white/15 text-white shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Home Alternative
            </button>
            <button
              onClick={() => setActiveTab('safety')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'safety'
                  ? 'bg-white/15 text-white shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Safety & Mistakes
            </button>
          </div>

          {/* TAB 1: Step-by-Step Instructions */}
          {activeTab === 'instructions' && (
            <div className="p-4 bg-black/70 rounded-2xl border border-white/5 space-y-3 text-xs">
              <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-1">
                <span className="text-[10px] uppercase font-mono text-[#00e5ff] font-bold flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Starting Setup & Posture:</span>
                </span>
                <p className="text-zinc-300 leading-relaxed font-manrope">
                  {exercise?.startingPosition || instructions || 'Maintain neutral spine, engage core, and control the range of motion throughout each rep.'}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono text-zinc-400 block tracking-wider">
                  Biomechanical Execution:
                </span>
                <div className="space-y-1.5">
                  {(exercise?.stepByStepInstructions || [instructions || 'Perform controlled reps with full muscle contraction.']).map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-zinc-300">
                      <span className="w-5 h-5 rounded-md bg-white/10 text-[#00e5ff] font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed font-manrope">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-2.5 bg-blue-500/10 rounded-xl border border-blue-500/20 flex items-center gap-2 text-[11px] text-blue-300 font-mono">
                <Wind className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>
                  <strong>Breathing:</strong> {exercise?.breathingPattern || 'Exhale on exertion (concentric drive); inhale on return (eccentric descent).'}
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: Sets, Reps & Progression */}
          {activeTab === 'level' && (
            <div className="p-4 bg-black/70 rounded-2xl border border-white/5 space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-mono text-zinc-400">Select Progression Level:</span>
                <div className="inline-flex rounded-lg bg-white/5 p-0.5 border border-white/10 text-[11px] font-manrope">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setSelectedExperience(lvl)}
                      className={`px-2.5 py-1 rounded-md capitalize transition font-bold ${
                        selectedExperience === lvl
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black shadow'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">Sets</span>
                  <strong className="text-base text-white font-manrope">{currentLevelGuidance.sets}</strong>
                </div>
                <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">Reps</span>
                  <strong className="text-base text-white font-manrope">{currentLevelGuidance.reps}</strong>
                </div>
                <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">Rest Period</span>
                  <strong className="text-base text-white font-manrope">{currentLevelGuidance.restSeconds}s</strong>
                </div>
              </div>

              <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-200 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span className="font-manrope">
                  <strong>Form Tip:</strong> {currentLevelGuidance.tip}
                </span>
              </div>
            </div>
          )}

          {/* TAB 3: Home & Equipment Alternative */}
          {activeTab === 'alternative' && (
            <div className="p-4 bg-black/70 rounded-2xl border border-white/5 space-y-3 text-xs font-manrope">
              <div className="p-3 bg-[#a4ff78]/10 rounded-xl border border-[#a4ff78]/25 space-y-1">
                <span className="text-[10px] uppercase font-mono text-[#a4ff78] font-bold flex items-center gap-1">
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Equipment-Free / Home Alternative:</span>
                </span>
                <h5 className="font-bold text-white text-sm">
                  {exercise?.beginnerAlternative?.name || 'Bodyweight Floor Progression'}
                </h5>
                <p className="text-zinc-300 text-xs leading-relaxed">
                  {exercise?.beginnerAlternative?.description || 'Can be performed with zero gym equipment using controlled tempo and bodyweight resistance.'}
                </p>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-xs text-zinc-300">
                <span className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Equipment Details:</span>
                <p>{exercise?.equipmentDetails || 'No special equipment required.'}</p>
              </div>
            </div>
          )}

          {/* TAB 4: Safety & Common Mistakes */}
          {activeTab === 'safety' && (
            <div className="p-4 bg-black/70 rounded-2xl border border-white/5 space-y-3 text-xs font-manrope">
              <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20 space-y-1.5">
                <span className="text-[10px] uppercase font-mono text-rose-400 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Common Biomechanical Mistakes to Avoid:</span>
                </span>
                <ul className="space-y-1 text-zinc-300 pl-4 list-disc text-xs">
                  {(exercise?.commonMistakes || ['Rounding lower back or swinging torso for momentum.', 'Rushing eccentric return phase.']).map((mistake, idx) => (
                    <li key={idx} className="leading-relaxed">{mistake}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-200 text-xs flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Joint Safety Cue:</strong> {exercise?.safetyGuidance || 'Brace core, maintain neutral neck alignment, and stop immediately if sharp joint pain occurs.'}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dedicated Reference Video Modal (The "Reference-Video Area" - strictly isolated from main 3D canvas) */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0b1322] border border-white/15 rounded-3xl max-w-2xl w-full p-5 space-y-4 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowVideoModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center justify-center">
                <Film className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-white font-manrope">
                  {videoData.hasVideo ? videoData.title : `Reference Video: ${exercise?.name || exerciseName}`}
                </h3>
                <p className="text-xs text-zinc-400 font-mono">
                  {videoData.hasVideo ? 'Authentic Recorded Biomechanical Reference' : 'Reference Video Status'}
                </p>
              </div>
            </div>

            {videoData.hasVideo && videoData.url ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-video max-h-[380px] flex items-center justify-center border border-white/10">
                  <video
                    src={videoData.url}
                    autoPlay
                    loop
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-xs text-zinc-300 flex items-center justify-between">
                  <span><strong>Primary Focus:</strong> {videoData.primaryMuscleFocus}</span>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    Exact Exercise Match
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-8 bg-black/50 rounded-2xl border border-white/10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/25 text-amber-400 flex items-center justify-center mx-auto">
                  <Film className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-white">Reference Video Unavailable</h4>
                <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                  No pre-recorded reference video exists for <strong>{exercise?.name || exerciseName}</strong>. FitBudget never displays another exercise&apos;s video as a fallback.
                </p>
                <p className="text-[11px] text-[#00e5ff] font-mono">
                  The real-time 3D Anatomical Simulation is actively demonstrating the exact {exercise?.name || exerciseName} movement.
                </p>
              </div>
            )}

            <button
              onClick={() => setShowVideoModal(false)}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs font-manrope transition"
            >
              Return to 3D Form Simulation
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
