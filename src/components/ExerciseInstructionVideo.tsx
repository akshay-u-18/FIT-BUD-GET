import React, { useEffect, useState } from 'react';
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
import { WorkoutFigure2D } from './WorkoutFigure2D';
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

  useEffect(() => {
    setSelectedExperience(exercise?.difficulty || userExpLevel);
  }, [exercise?.id, exercise?.difficulty, userExpLevel]);

  const currentLevelGuidance =
    exercise?.experienceGuidance?.[selectedExperience] ||
    exercise?.experienceGuidance?.beginner || {
      sets: 3,
      reps: '10–12 reps',
      restSeconds: 60,
      tip: 'Maintain steady tempo, controlled eccentric return, and full range of motion.',
    };

  return (
    <div className="space-y-3 bg-[#052419]/58 backdrop-blur-md rounded-xl border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] p-4 text-[#DCF2E7]">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#6EE7B7]/18">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#083022]/75 text-[#6EE7B7] border border-[#6EE7B7]/25 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-display font-bold text-sm text-white">
                {exercise?.name || exerciseName}
              </h4>
              {exercise?.difficulty && (
                <span className="font-display text-xs font-semibold text-[#5EEAD4] capitalize">
                  · {exercise.difficulty}
                </span>
              )}
              {exercise?.isBeginnerFriendly && (
                <span className="text-xs font-semibold text-[#A7F3D0]">
                  · Beginner-Friendly
                </span>
              )}
            </div>
            <span className="text-xs text-[#C7E8D5]">
              Target: {exercise?.targetMuscle || targetMuscle || 'Full Muscle Focus'}
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
          className="text-xs text-[#6EE7B7] hover:underline font-semibold flex items-center gap-1 transition"
        >
          <span>{isDetailsExpanded ? 'Hide Form Guide' : 'View Form Guide'}</span>
          {isDetailsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Auto-Playing 2D Vector Exercise Animation */}
      <WorkoutFigure2D exercise={exercise} exerciseName={exerciseName} />

      {/* Target Muscles & Equipment Bar */}
      <div className="p-3 bg-[#083022]/52 rounded-lg border border-[#6EE7B7]/20 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 text-[#A7D7BE]">
          <span className="font-semibold text-[#F2FBF6]">Muscles:</span>
          {(exercise?.primaryMuscles || [targetMuscle || 'Target Muscle']).map((m, idx) => (
            <span key={idx} className="font-semibold text-[#6EE7B7]">
              {idx > 0 ? ' · ' : ''}{m} (Primary)
            </span>
          ))}
          {exercise?.secondaryMuscles?.slice(0, 2).map((m, idx) => (
            <span key={idx} className="text-[#A7D7BE]">
              · {m} (Assisting)
            </span>
          ))}
        </div>

        <div className="text-xs text-[#A7D7BE]">
          Equipment: <strong className="text-[#F2FBF6] capitalize">{exercise?.equipmentDetails || exercise?.equipment || 'Bodyweight'}</strong>
        </div>
      </div>

      {/* Expandable Exercise Instructions & Safety Details */}
      {isDetailsExpanded && (
        <div className="space-y-3 pt-1 animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 text-xs">
            <button
              onClick={() => setActiveTab('instructions')}
              className={`py-2 px-2.5 rounded-md font-semibold text-center transition ${
                activeTab === 'instructions'
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_8px_rgba(2,18,12,0.3)]'
                  : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
              }`}
            >
              Step-by-Step Form
            </button>
            <button
              onClick={() => setActiveTab('level')}
              className={`py-2 px-2.5 rounded-md font-semibold text-center transition ${
                activeTab === 'level'
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_8px_rgba(2,18,12,0.3)]'
                  : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
              }`}
            >
              Sets &amp; Reps
            </button>
            <button
              onClick={() => setActiveTab('safety')}
              className={`py-2 px-2.5 rounded-md font-semibold text-center transition ${
                activeTab === 'safety'
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_8px_rgba(2,18,12,0.3)]'
                  : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
              }`}
            >
              Safety Tips
            </button>
            <button
              onClick={() => setActiveTab('alternative')}
              className={`py-2 px-2.5 rounded-md font-semibold text-center transition ${
                activeTab === 'alternative'
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_8px_rgba(2,18,12,0.3)]'
                  : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
              }`}
            >
              Alternative
            </button>
          </div>

          {activeTab === 'instructions' && (
            <div className="p-4 bg-[#083022]/48 rounded-xl border border-[#6EE7B7]/20 space-y-3 text-xs">
              <div className="p-3 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 space-y-1">
                <span className="text-[11px] text-[#6EE7B7] font-semibold flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Starting Position</span>
                </span>
                <p className="text-[#DCF2E7] leading-relaxed">
                  {exercise?.startingPosition || instructions || 'Maintain neutral spine, engage core, and control full range of motion.'}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] text-[#A7D7BE] font-semibold block">
                  Step-by-Step Instructions
                </span>
                <div className="space-y-1.5">
                  {(exercise?.stepByStepInstructions || [instructions || 'Perform controlled reps with clean muscle focus.']).map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-[#E8F5EE]">
                      <span className="font-display w-5 h-5 rounded-md bg-[#041D15]/65 border border-[#6EE7B7]/25 text-[#34D399] text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 flex items-center gap-2 text-xs text-[#DCF2E7]">
                <Wind className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
                <span>
                  <strong className="text-[#F2FBF6]">Breathing:</strong> {exercise?.breathingPattern || 'Exhale on exertion; inhale smoothly on return.'}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'level' && (
            <div className="p-4 bg-[#083022]/48 rounded-xl border border-[#6EE7B7]/20 space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#A7D7BE]">Experience Level:</span>
                <div className="inline-flex rounded-lg bg-[#041D15]/60 p-0.5 border border-[#6EE7B7]/22 text-xs">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setSelectedExperience(lvl)}
                      className={`px-2.5 py-1 rounded-md capitalize transition font-semibold ${
                        selectedExperience === lvl
                          ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_6px_rgba(2,18,12,0.3)]'
                          : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20">
                  <span className="text-[11px] text-[#C7E8D5] block">Recommended Sets</span>
                  <strong className="stat-value text-base font-extrabold text-white">{currentLevelGuidance.sets}</strong>
                </div>
                <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20">
                  <span className="text-[11px] text-[#C7E8D5] block">Target Reps / Time</span>
                  <strong className="stat-value text-base font-extrabold text-[#34D399]">{currentLevelGuidance.reps}</strong>
                </div>
                <div className="p-2.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20">
                  <span className="text-[11px] text-[#C7E8D5] block">Rest Period</span>
                  <strong className="stat-value text-base font-extrabold text-[#5EEAD4]">{currentLevelGuidance.restSeconds}s</strong>
                </div>
              </div>

              <div className="p-3 bg-amber-950/55 rounded-lg border border-amber-400/35 text-amber-100 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-amber-200">Form Coaching Tip:</strong> {currentLevelGuidance.tip}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'safety' && (
            <div className="p-4 bg-[#083022]/48 rounded-xl border border-[#6EE7B7]/20 space-y-3 text-xs">
              <div className="p-3 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 text-[#DCF2E7] text-xs flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#F2FBF6]">Important Safety Tip:</strong> {exercise?.safetyGuidance || 'Brace core, keep joints aligned, and stop if sharp pain occurs.'}
                </span>
              </div>

              <div className="p-3 bg-rose-950/55 rounded-lg border border-rose-400/35 space-y-1.5">
                <span className="text-[11px] text-rose-200 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
                  <span>Common Mistakes to Avoid</span>
                </span>
                <ul className="space-y-1 text-rose-100 pl-4 list-disc text-xs">
                  {(exercise?.commonMistakes || ['Swinging torso for momentum.', 'Rushing the lowering phase.']).map((mistake, idx) => (
                    <li key={idx} className="leading-relaxed">{mistake}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'alternative' && (
            <div className="p-4 bg-[#083022]/48 rounded-xl border border-[#6EE7B7]/20 space-y-3 text-xs">
              <div className="p-3 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 space-y-1">
                <span className="text-[11px] text-[#6EE7B7] font-semibold flex items-center gap-1">
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Beginner / Home Alternative</span>
                </span>
                <h5 className="font-bold text-[#F2FBF6] text-sm">
                  {exercise?.beginnerAlternative?.name || 'Bodyweight Controlled Progression'}
                </h5>
                <p className="text-[#A7D7BE] text-xs leading-relaxed">
                  {exercise?.beginnerAlternative?.description || 'Can be performed safely at home with zero gym equipment.'}
                </p>
              </div>

              <div className="p-3 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 text-xs text-[#A7D7BE]">
                <span className="text-[11px] font-semibold text-[#F2FBF6] block mb-1">Equipment Required</span>
                <p>{exercise?.equipmentDetails || 'No special equipment required.'}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
