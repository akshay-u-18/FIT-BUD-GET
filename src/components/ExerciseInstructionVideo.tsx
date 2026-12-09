import React, { useState } from 'react';
import {
  Zap,
  Info,
  Activity,
  AlertTriangle,
  Wind,
  ChevronDown,
  ChevronUp,
  ArrowRightLeft,
  ShieldCheck,
} from 'lucide-react';
import { DETAILED_EXERCISE_LIBRARY, DetailedExercise } from '../data/exerciseLibrary';
import { ExerciseAnimator } from './ExerciseAnimator';
import { useApp } from '../context/AppContext';

export interface ExerciseInstructionVideoProps {
  exerciseId?: string;
  exerciseName: string;
  targetMuscle?: string;
  instructions?: string;
  defaultExpanded?: boolean;
}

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
  if (exerciseId) {
    const cleanId = exerciseId.toLowerCase().trim();
    const aliasedId = ID_ALIASES[cleanId];
    if (aliasedId) {
      const aliasMatch = DETAILED_EXERCISE_LIBRARY.find((e) => e.id.toLowerCase() === aliasedId);
      if (aliasMatch) return aliasMatch;
    }

    const idMatch = DETAILED_EXERCISE_LIBRARY.find((e) => e.id.toLowerCase() === cleanId);
    if (idMatch) return idMatch;

    // Strip timestamp/random suffix e.g. bw-squat-17239812
    const partialIdMatch = DETAILED_EXERCISE_LIBRARY.find(
      (e) => cleanId.startsWith(`${e.id.toLowerCase()}-`) || cleanId === e.id.toLowerCase()
    );
    if (partialIdMatch) return partialIdMatch;
  }

  const n = (name || '').toLowerCase().trim();
  if (n) {
    const exactNameMatch = DETAILED_EXERCISE_LIBRARY.find((e) => e.name.toLowerCase() === n);
    if (exactNameMatch) return exactNameMatch;

    const findById = (id: string): DetailedExercise | undefined =>
      DETAILED_EXERCISE_LIBRARY.find((e) => e.id === id);

    if (n.includes('incline') && n.includes('push')) return findById('bw-incline-pushup') || null;
    if (n.includes('decline') && n.includes('push')) return findById('bw-decline-pushup') || null;
    if (n.includes('diamond')) return findById('bw-diamond-pushup') || null;
    if (n.includes('pike')) return findById('bw-pike-pushup') || null;
    if (n.includes('pushup') || n.includes('push-up')) return findById('bw-pushup') || null;
    if (n.includes('hammer')) return findById('db-hammer-curl') || null;
    if (n.includes('concentration')) return findById('db-concentration-curl') || null;
    if (n.includes('barbell') && n.includes('curl')) return findById('bb-bicep-curl') || null;
    if (n.includes('bicep') || n.includes('curl')) return findById('db-bicep-curl') || null;
    if (n.includes('fly') || n.includes('flye')) return findById('db-flyes') || null;
    if (n.includes('bench press') || n.includes('chest press')) return findById('db-bench-press') || null;
    if (n.includes('tricep')) return findById('db-tricep-extension') || null;
    if (n.includes('dip')) return findById('bw-dips') || null;
    if (n.includes('lateral raise')) return findById('db-lateral-raises') || null;
    if (n.includes('arnold')) return findById('db-arnold-press') || null;
    if (n.includes('overhead press') || n.includes('shoulder press')) return findById('db-overhead-press') || null;
    if (n.includes('row')) return findById('db-bent-row') || null;
    if (n.includes('pulldown')) return findById('gym-lat-pulldown') || null;
    if (n.includes('superman')) return findById('bw-superman') || null;
    if (n.includes('goblet')) return findById('db-goblet-squat') || null;
    if (n.includes('bulgarian')) return findById('bw-bulgarian-split-squat') || null;
    if (n.includes('bridge')) return findById('bw-glute-bridge') || null;
    if (n.includes('squat')) return findById('bw-squat') || null;
    if (n.includes('lunge')) return findById('bw-lunges') || null;
    if (n.includes('calf')) return findById('bw-calf-raises') || null;
    if (n.includes('plank')) return findById('bw-plank') || null;
    if (n.includes('bicycle')) return findById('bw-bicycle-crunches') || null;
    if (n.includes('crunch')) return findById('bw-crunches') || null;
    if (n.includes('leg raise')) return findById('bw-leg-raises') || null;
    if (n.includes('burpee')) return findById('bw-burpees') || null;
    if (n.includes('jumping jack')) return findById('bw-jumping-jacks') || null;
    if (n.includes('climber')) return findById('bw-mountain-climbers') || null;
  }

  return null;
}

export const ExerciseInstructionVideo: React.FC<ExerciseInstructionVideoProps> = ({
  exerciseId,
  exerciseName,
  targetMuscle = '',
  instructions = '',
  defaultExpanded = true,
}) => {
  const { user } = useApp();
  const userExpLevel = (user?.profile?.experience || 'beginner') as 'beginner' | 'intermediate' | 'advanced';

  const exercise: DetailedExercise | null = findDetailedExercise(exerciseId, exerciseName, targetMuscle);

  const [activeTab, setActiveTab] = useState<'instructions' | 'level' | 'alternative' | 'safety'>('instructions');
  const [selectedExperience, setSelectedExperience] = useState<'beginner' | 'intermediate' | 'advanced'>(
    exercise?.difficulty || userExpLevel
  );
  const [isDetailsExpanded, setIsDetailsExpanded] = useState<boolean>(defaultExpanded);

  const currentLevelGuidance =
    exercise?.experienceGuidance?.[selectedExperience] ||
    exercise?.experienceGuidance?.beginner || {
      sets: 3,
      reps: '10–12 reps',
      restSeconds: 60,
      tip: 'Maintain steady tempo, controlled eccentric return, and full range of motion.',
    };

  const difficultyBadgeColor =
    exercise?.difficulty === 'advanced'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : exercise?.difficulty === 'intermediate'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-[#a4ff78]/15 text-[#a4ff78] border-[#a4ff78]/30';

  return (
    <div className="space-y-3 bg-[#091410] rounded-2xl border border-white/10 p-4 shadow-xl text-white">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-extrabold text-sm text-white font-manrope">
                {exercise?.name || exerciseName}
              </h4>
              {exercise?.difficulty && (
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold capitalize ${difficultyBadgeColor}`}>
                  {exercise.difficulty}
                </span>
              )}
              {exercise?.isBeginnerFriendly && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold">
                  Beginner-Friendly
                </span>
              )}
            </div>
            <span className="text-[10px] text-zinc-400 font-mono">
              Target: {exercise?.targetMuscle || targetMuscle || 'Full Muscle Focus'}
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
          className="text-xs text-zinc-300 hover:text-white flex items-center gap-1 font-mono transition"
        >
          <span>{isDetailsExpanded ? 'Hide Form Guide' : 'View Form Guide'}</span>
          {isDetailsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Auto-Playing Exercise Animation (No Play/Pause/Mute Controls) */}
      <ExerciseAnimator exercise={exercise} exerciseName={exerciseName} />

      {/* Target Muscles & Equipment Bar */}
      <div className="p-3 bg-black/50 rounded-xl border border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-zinc-400 uppercase font-mono">Muscles:</span>
          {(exercise?.primaryMuscles || [targetMuscle || 'Target Muscle']).map((m, idx) => (
            <span
              key={idx}
              className="px-2.5 py-0.5 rounded-lg bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 font-bold text-[11px] font-manrope flex items-center gap-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#a4ff78]" />
              <span>{m} (Primary)</span>
            </span>
          ))}
          {exercise?.secondaryMuscles?.slice(0, 2).map((m, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-medium font-manrope"
            >
              {m} (Assisting)
            </span>
          ))}
        </div>

        <div className="text-[11px] text-zinc-400 font-mono">
          Equipment: <strong className="text-white capitalize">{exercise?.equipmentDetails || exercise?.equipment || 'Bodyweight'}</strong>
        </div>
      </div>

      {/* Expandable Exercise Instructions & Safety Details */}
      {isDetailsExpanded && (
        <div className="space-y-3 pt-1 animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-black/60 rounded-xl border border-white/5 text-xs font-manrope">
            <button
              onClick={() => setActiveTab('instructions')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'instructions'
                  ? 'bg-[#a4ff78] text-[#07100d] shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Step-by-Step Form
            </button>
            <button
              onClick={() => setActiveTab('level')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'level'
                  ? 'bg-[#a4ff78] text-[#07100d] shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Sets & Reps
            </button>
            <button
              onClick={() => setActiveTab('safety')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'safety'
                  ? 'bg-[#a4ff78] text-[#07100d] shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Safety Tips
            </button>
            <button
              onClick={() => setActiveTab('alternative')}
              className={`py-2 px-2.5 rounded-lg font-bold text-center transition ${
                activeTab === 'alternative'
                  ? 'bg-[#a4ff78] text-[#07100d] shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Alternative
            </button>
          </div>

          {activeTab === 'instructions' && (
            <div className="p-4 bg-black/55 rounded-2xl border border-white/5 space-y-3 text-xs">
              <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-1">
                <span className="text-[10px] uppercase font-mono text-[#a4ff78] font-bold flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Starting Position:</span>
                </span>
                <p className="text-zinc-200 leading-relaxed font-manrope">
                  {exercise?.startingPosition || instructions || 'Maintain neutral spine, engage core, and control full range of motion.'}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono text-zinc-400 block tracking-wider">
                  Step-by-Step Instructions:
                </span>
                <div className="space-y-1.5">
                  {(exercise?.stepByStepInstructions || [instructions || 'Perform controlled reps with clean muscle focus.']).map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-zinc-200">
                      <span className="w-5 h-5 rounded-md bg-[#a4ff78]/15 text-[#a4ff78] font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed font-manrope">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-2.5 bg-sky-500/10 rounded-xl border border-sky-500/20 flex items-center gap-2 text-[11px] text-sky-200 font-mono">
                <Wind className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>
                  <strong>Breathing:</strong> {exercise?.breathingPattern || 'Exhale on exertion; inhale smoothly on return.'}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'level' && (
            <div className="p-4 bg-black/55 rounded-2xl border border-white/5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase font-mono text-zinc-400">Experience Level:</span>
                <div className="inline-flex rounded-lg bg-white/5 p-0.5 border border-white/10 text-[11px] font-manrope">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setSelectedExperience(lvl)}
                      className={`px-2.5 py-1 rounded-md capitalize transition font-bold ${
                        selectedExperience === lvl
                          ? 'bg-[#a4ff78] text-[#07100d] shadow'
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
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">Recommended Sets</span>
                  <strong className="text-base text-white font-manrope">{currentLevelGuidance.sets}</strong>
                </div>
                <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">Target Reps / Time</span>
                  <strong className="text-base text-[#a4ff78] font-manrope">{currentLevelGuidance.reps}</strong>
                </div>
                <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-mono text-zinc-400 block">Rest Period</span>
                  <strong className="text-base text-white font-manrope">{currentLevelGuidance.restSeconds}s</strong>
                </div>
              </div>

              <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-200 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span className="font-manrope">
                  <strong>Form Coaching Tip:</strong> {currentLevelGuidance.tip}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'safety' && (
            <div className="p-4 bg-black/55 rounded-2xl border border-white/5 space-y-3 text-xs font-manrope">
              <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-200 text-xs flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Important Safety Tip:</strong> {exercise?.safetyGuidance || 'Brace core, keep joints aligned, and stop if sharp pain occurs.'}
                </span>
              </div>

              <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20 space-y-1.5">
                <span className="text-[10px] uppercase font-mono text-rose-400 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Common Mistakes to Avoid:</span>
                </span>
                <ul className="space-y-1 text-zinc-300 pl-4 list-disc text-xs">
                  {(exercise?.commonMistakes || ['Swinging torso for momentum.', 'Rushing the lowering phase.']).map((mistake, idx) => (
                    <li key={idx} className="leading-relaxed">{mistake}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'alternative' && (
            <div className="p-4 bg-black/55 rounded-2xl border border-white/5 space-y-3 text-xs font-manrope">
              <div className="p-3 bg-[#a4ff78]/10 rounded-xl border border-[#a4ff78]/25 space-y-1">
                <span className="text-[10px] uppercase font-mono text-[#a4ff78] font-bold flex items-center gap-1">
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Beginner / Home Alternative:</span>
                </span>
                <h5 className="font-bold text-white text-sm">
                  {exercise?.beginnerAlternative?.name || 'Bodyweight Controlled Progression'}
                </h5>
                <p className="text-zinc-300 text-xs leading-relaxed">
                  {exercise?.beginnerAlternative?.description || 'Can be performed safely at home with zero gym equipment.'}
                </p>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-xs text-zinc-300">
                <span className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Equipment Required:</span>
                <p>{exercise?.equipmentDetails || 'No special equipment required.'}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
