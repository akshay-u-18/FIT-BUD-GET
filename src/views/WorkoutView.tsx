import React, { useState, useEffect, useMemo } from 'react';
import {
  Dumbbell,
  Timer,
  CheckCircle2,
  Plus,
  ArrowRightLeft,
  Trash2,
  Sparkles,
  Info,
  Search,
  Filter,
  X,
  Eye,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WorkoutExercise } from '../../server/db';
import { EXERCISE_LIBRARY } from '../utils/workoutGenerator';
import {
  DETAILED_EXERCISE_LIBRARY,
  DetailedExercise,
  EXERCISE_CATEGORY_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
  EQUIPMENT_OPTIONS,
  DIFFICULTY_OPTIONS,
} from '../data/exerciseLibrary';
import { ASSETS } from '../assets/images';
import { ExerciseInstructionVideo } from '../components/ExerciseInstructionVideo';
import { WorkoutTimer } from '../components/WorkoutTimer';

export const WorkoutView: React.FC = () => {
  const { user, updatePlan, saveTodayLog, regenerateAllPlans } = useApp();
  const userExperience = user?.profile?.experience || 'beginner';
  const [isSyncingSplit, setIsSyncingSplit] = useState(false);

  const workoutSplit = user?.plan?.workoutSplit || [];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const currentDayIndex = (new Date().getDay() + 6) % 7; // Monday = 0
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(currentDayIndex);
  const [viewMode, setViewMode] = useState<'plan' | 'library'>('plan');

  const activeDayPlan = workoutSplit[selectedDayIdx] || workoutSplit[0];
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');

  useEffect(() => {
    if (activeDayPlan?.exercises && activeDayPlan.exercises.length > 0) {
      if (!activeDayPlan.exercises.some((e) => e.id === selectedExerciseId)) {
        setSelectedExerciseId(activeDayPlan.exercises[0].id);
      }
    } else {
      setSelectedExerciseId('');
    }
  }, [selectedDayIdx, activeDayPlan, selectedExerciseId]);

  // Rest & Exercise Timer State (delegated to WorkoutTimer)
  const [requestedRestSeconds, setRequestedRestSeconds] = useState<number | null>(null);
  const [activeExerciseName, setActiveExerciseName] = useState<string>('');

  // Add Custom Exercise modal
  const [isAddExerciseModalOpen, setIsAddExerciseModalOpen] = useState<boolean>(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState('Core & Abs');
  const [customSets, setCustomSets] = useState(3);
  const [customReps, setCustomReps] = useState('12 reps');
  const [customRest, setCustomRest] = useState(60);
  const [customInstructions, setCustomInstructions] = useState('');

  // Replace Exercise modal
  const [replacingExerciseId, setReplacingExerciseId] = useState<string | null>(null);
  const [replaceCategoryFilter, setReplaceCategoryFilter] = useState<string>('all');
  const [replaceEquipmentFilter, setReplaceEquipmentFilter] = useState<string>('all');
  const [replaceDifficultyFilter, setReplaceDifficultyFilter] = useState<string>('all');
  const [replaceSearchQuery, setReplaceSearchQuery] = useState<string>('');

  // Exercise Library Explorer state
  const [librarySearchQuery, setLibrarySearchQuery] = useState<string>('');
  const [libraryCategory, setLibraryCategory] = useState<string>('all');
  const [libraryMuscleGroup, setLibraryMuscleGroup] = useState<string>('All');
  const [libraryEquipment, setLibraryEquipment] = useState<string>('all');
  const [libraryDifficulty, setLibraryDifficulty] = useState<string>('all');
  const [previewLibraryExercise, setPreviewLibraryExercise] = useState<DetailedExercise | null>(null);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  const startTimer = (seconds: number, exerciseName?: string) => {
    setRequestedRestSeconds(seconds);
    if (exerciseName) {
      setActiveExerciseName(exerciseName);
    }
  };

  const matchesExerciseFilters = (
    item: DetailedExercise,
    opts: {
      search: string;
      category: string;
      muscleGroup: string;
      equipment: string;
      difficulty: string;
    }
  ) => {
    if (opts.category !== 'all') {
      if (opts.category === 'bodyweight_only') {
        if (item.equipment !== 'bodyweight') return false;
      } else if (opts.category === 'dumbbells_only') {
        if (item.equipment !== 'dumbbells') return false;
      } else if (opts.category === 'bands_only') {
        if (item.equipment !== 'bands') return false;
      } else if (opts.category === 'beginner_friendly') {
        if (!item.isBeginnerFriendly && item.difficulty !== 'beginner') return false;
      } else if (item.category !== opts.category) {
        return false;
      }
    }

    if (opts.muscleGroup !== 'All') {
      const mg = opts.muscleGroup.toLowerCase();
      const categoryMatch =
        (mg === 'core' && item.category === 'core') ||
        (mg === 'full body' && item.category === 'full_body') ||
        (mg === 'mobility' && item.category === 'stretching_mobility') ||
        (mg === 'warm-up & cool-down' && item.category === 'warmup_cooldown') ||
        (mg === 'cardio' && item.category === 'cardio') ||
        item.category === mg;

      const textMatch =
        item.targetMuscle.toLowerCase().includes(mg) ||
        item.primaryMuscles.some((m) => m.toLowerCase().includes(mg)) ||
        item.secondaryMuscles.some((m) => m.toLowerCase().includes(mg));

      if (!categoryMatch && !textMatch) return false;
    }

    if (opts.equipment !== 'all' && item.equipment !== opts.equipment) {
      return false;
    }

    if (opts.difficulty !== 'all' && item.difficulty !== opts.difficulty) {
      return false;
    }

    if (opts.search.trim()) {
      const q = opts.search.toLowerCase().trim();
      const hay = [
        item.name,
        item.targetMuscle,
        item.category.replace('_', ' '),
        item.equipment,
        item.equipmentDetails,
        item.difficulty,
        ...item.primaryMuscles,
        ...item.secondaryMuscles,
      ]
        .join(' ')
        .toLowerCase();

      if (!hay.includes(q)) return false;
    }

    return true;
  };

  const filteredLibraryExercises = useMemo(() => {
    return DETAILED_EXERCISE_LIBRARY.filter((item) =>
      matchesExerciseFilters(item, {
        search: librarySearchQuery,
        category: libraryCategory,
        muscleGroup: libraryMuscleGroup,
        equipment: libraryEquipment,
        difficulty: libraryDifficulty,
      })
    );
  }, [librarySearchQuery, libraryCategory, libraryMuscleGroup, libraryEquipment, libraryDifficulty]);

  const filteredReplacementExercises = useMemo(() => {
    return DETAILED_EXERCISE_LIBRARY.filter((item) =>
      matchesExerciseFilters(item, {
        search: replaceSearchQuery,
        category: replaceCategoryFilter,
        muscleGroup: 'All',
        equipment: replaceEquipmentFilter,
        difficulty: replaceDifficultyFilter,
      })
    );
  }, [replaceSearchQuery, replaceCategoryFilter, replaceEquipmentFilter, replaceDifficultyFilter]);

  const hasActiveLibraryFilters =
    librarySearchQuery.trim() !== '' ||
    libraryCategory !== 'all' ||
    libraryMuscleGroup !== 'All' ||
    libraryEquipment !== 'all' ||
    libraryDifficulty !== 'all';

  const resetLibraryFilters = () => {
    setLibrarySearchQuery('');
    setLibraryCategory('all');
    setLibraryMuscleGroup('All');
    setLibraryEquipment('all');
    setLibraryDifficulty('all');
  };

  const handleToggleExerciseComplete = async (exerciseId: string) => {
    const updatedSplit = workoutSplit.map((day, idx) => {
      if (idx !== selectedDayIdx) return day;
      return {
        ...day,
        exercises: day.exercises.map((ex) =>
          ex.id === exerciseId ? { ...ex, completed: !ex.completed } : ex
        ),
      };
    });

    await updatePlan({ workoutSplit: updatedSplit });

    const currentExercises = updatedSplit[selectedDayIdx]?.exercises || [];
    const allDone = currentExercises.length > 0 && currentExercises.every((e) => e.completed);
    if (allDone && selectedDayIdx === currentDayIndex) {
      await saveTodayLog({ workoutCompleted: true });
    }
  };

  const handleRemoveExercise = async (exerciseId: string) => {
    const updatedSplit = workoutSplit.map((day, idx) => {
      if (idx !== selectedDayIdx) return day;
      return {
        ...day,
        exercises: day.exercises.filter((ex) => ex.id !== exerciseId),
      };
    });
    await updatePlan({ workoutSplit: updatedSplit });
  };

  const handleAddLibraryExerciseToDay = async (item: DetailedExercise) => {
    const userExp = (userExperience as 'beginner' | 'intermediate' | 'advanced') || 'beginner';
    const guidance = item.experienceGuidance[userExp] || item.experienceGuidance.beginner;
    const estMins = Math.max(4, Math.round((guidance.sets * (45 + guidance.restSeconds)) / 60));

    const newEx: WorkoutExercise = {
      id: `${item.id}-${Date.now()}`,
      exerciseId: item.id,
      name: item.name,
      targetMuscle: item.targetMuscle,
      sets: guidance.sets,
      reps: guidance.reps,
      restSeconds: guidance.restSeconds,
      estimatedMinutes: estMins,
      instructions: item.stepByStepInstructions.join(' '),
      equipmentNeeded: item.equipmentDetails,
      completed: false,
    };

    const updatedSplit = workoutSplit.map((day, idx) => {
      if (idx !== selectedDayIdx) return day;
      return {
        ...day,
        isRestDay: false,
        exercises: [...day.exercises, newEx],
        estimatedTotalMinutes: (day.estimatedTotalMinutes || 0) + estMins,
      };
    });

    await updatePlan({ workoutSplit: updatedSplit });
    setAddedFeedbackId(item.id);
    setTimeout(() => {
      setAddedFeedbackId((prev) => (prev === item.id ? null : prev));
    }, 1800);
  };

  const handleAddCustomExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const newEx: WorkoutExercise = {
      id: `custom-${Date.now()}`,
      name: customName,
      targetMuscle: customMuscle,
      sets: customSets,
      reps: customReps,
      restSeconds: customRest,
      estimatedMinutes: Math.round((customSets * (45 + customRest)) / 60),
      instructions: customInstructions || 'Perform controlled movements keeping core braced throughout.',
      equipmentNeeded: 'None / User Choice',
      completed: false,
    };

    const updatedSplit = workoutSplit.map((day, idx) => {
      if (idx !== selectedDayIdx) return day;
      return {
        ...day,
        isRestDay: false,
        exercises: [...day.exercises, newEx],
        estimatedTotalMinutes: (day.estimatedTotalMinutes || 0) + newEx.estimatedMinutes,
      };
    });

    await updatePlan({ workoutSplit: updatedSplit });
    setIsAddExerciseModalOpen(false);
    setCustomName('');
    setCustomInstructions('');
  };

  const handleReplaceExerciseSubmit = async (replacementLibId: string) => {
    const detailedItem = DETAILED_EXERCISE_LIBRARY.find((e) => e.id === replacementLibId);
    const libItem = EXERCISE_LIBRARY.find((e) => e.id === replacementLibId);
    if ((!detailedItem && !libItem) || !replacingExerciseId) return;

    const userExp = (userExperience as 'beginner' | 'intermediate' | 'advanced') || 'beginner';
    const guidance = detailedItem?.experienceGuidance[userExp] || {
      sets: libItem?.defaultSets || 3,
      reps: libItem?.defaultReps || '10-12 reps',
      restSeconds: libItem?.restSeconds || 60,
    };

    const exName = detailedItem?.name || libItem?.name || '';
    const exMuscle = detailedItem?.targetMuscle || libItem?.targetMuscle || '';
    const exInstructions = detailedItem ? detailedItem.stepByStepInstructions.join(' ') : libItem?.instructions || '';
    const exEquipment =
      detailedItem?.equipmentDetails || (libItem?.equipment === 'bodyweight' ? 'None (Bodyweight)' : 'Equipment Needed');

    const updatedSplit = workoutSplit.map((day, idx) => {
      if (idx !== selectedDayIdx) return day;
      return {
        ...day,
        exercises: day.exercises.map((ex) => {
          if (ex.id !== replacingExerciseId) return ex;
          return {
            ...ex,
            id: `${replacementLibId}-${Date.now()}`,
            exerciseId: replacementLibId,
            name: exName,
            targetMuscle: exMuscle,
            sets: guidance.sets,
            reps: guidance.reps,
            restSeconds: guidance.restSeconds,
            instructions: exInstructions,
            equipmentNeeded: exEquipment,
          };
        }),
      };
    });

    await updatePlan({ workoutSplit: updatedSplit });
    setReplacingExerciseId(null);
  };

  const formatCategoryLabel = (cat: string) => {
    if (cat === 'stretching_mobility') return 'Stretching & Mobility';
    if (cat === 'warmup_cooldown') return 'Warm-up & Cool-down';
    if (cat === 'full_body') return 'Full-Body';
    return cat.charAt(0).toUpperCase() + cat.slice(1);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in text-white">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-b from-[#0f1f18] via-[#091410] to-[#07100d] border border-white/10 shadow-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="absolute right-0 top-0 bottom-0 w-full md:w-1/3 opacity-20 md:opacity-35 pointer-events-none overflow-hidden">
          <img
            src={ASSETS.gym3D}
            alt="Workout Training"
            className="w-full h-full object-cover object-center filter saturate-125"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07100d] via-[#07100d]/85 to-transparent" />
        </div>

        <div className="relative z-10 space-y-2 max-w-xl">
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 rounded-md text-[10px] font-bold uppercase tracking-wider font-manrope">
              {user?.profile?.goal ? user.profile.goal.replace('_', ' ') : 'Fitness'}
            </span>
            <span className="px-2.5 py-0.5 bg-white/5 text-zinc-200 border border-white/10 rounded-md text-[10px] font-bold uppercase tracking-wider font-manrope">
              {user?.profile?.equipment ? user.profile.equipment.replace('_', ' ') : 'Home Workout'}
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              {user?.profile?.workoutDaysPerWeek || 4} Days / Week • {DETAILED_EXERCISE_LIBRARY.length} Exercises
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-manrope">
            Workout Progression &amp; Exercise Library
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-light">
            Personalised for your <strong className="text-white">{user?.profile?.goal?.replace('_', ' ') || 'fitness'}</strong> goal and{' '}
            <strong className="text-white">{user?.profile?.activityLevel?.replace('_', ' ') || 'moderate'}</strong> activity level ({user?.profile?.experience || 'Beginner'}). Follow synchronized form animations or explore all {DETAILED_EXERCISE_LIBRARY.length} exercises.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          {user?.profile && (
            <button
              onClick={async () => {
                if (!user.profile) return;
                setIsSyncingSplit(true);
                try {
                  await regenerateAllPlans(user.profile);
                } finally {
                  setIsSyncingSplit(false);
                }
              }}
              disabled={isSyncingSplit}
              className="flex items-center gap-1.5 px-4 py-3 bg-white/10 hover:bg-white/15 text-white border border-white/15 font-bold text-xs rounded-2xl transition active:scale-95 font-manrope"
            >
              <RotateCcw className={`w-3.5 h-3.5 text-[#a4ff78] ${isSyncingSplit ? 'animate-spin' : ''}`} />
              <span>{isSyncingSplit ? 'Syncing...' : 'Sync Split with Profile'}</span>
            </button>
          )}
          <button
            onClick={() => setIsAddExerciseModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-3 bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] font-extrabold text-xs rounded-2xl shadow-lg shadow-[#a4ff78]/20 transition active:scale-95 font-manrope"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Exercise</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: Weekly Plan vs Exercise Library Explorer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0a1611] p-2 rounded-2xl border border-white/10">
        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
          <button
            onClick={() => setViewMode('plan')}
            className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition font-manrope ${
              viewMode === 'plan'
                ? 'bg-[#a4ff78] text-[#07100d] shadow-md'
                : 'text-zinc-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            <span>My Weekly Plan</span>
          </button>
          <button
            onClick={() => setViewMode('library')}
            className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition font-manrope ${
              viewMode === 'library'
                ? 'bg-[#a4ff78] text-[#07100d] shadow-md'
                : 'text-zinc-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Exercise Library ({DETAILED_EXERCISE_LIBRARY.length})</span>
          </button>
        </div>

        <div className="px-3 text-[11px] text-zinc-400 font-mono flex items-center justify-between sm:justify-end gap-2">
          <span>Active Day:</span>
          <strong className="text-[#a4ff78]">{activeDayPlan?.dayName || days[selectedDayIdx]}</strong>
        </div>
      </div>

      {viewMode === 'plan' ? (
        <>
          {/* Days of Week Selector Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {days.map((dayName, idx) => {
              const isToday = idx === currentDayIndex;
              const isSelected = idx === selectedDayIdx;
              const dayPlan = workoutSplit[idx];
              const isRest = dayPlan?.isRestDay || dayPlan?.exercises?.length === 0;

              return (
                <button
                  key={dayName}
                  onClick={() => setSelectedDayIdx(idx)}
                  className={`px-4 py-3 rounded-2xl border text-left shrink-0 transition flex flex-col gap-0.5 min-w-[105px] font-manrope ${
                    isSelected
                      ? 'bg-[#a4ff78] text-[#07100d] border-[#a4ff78] shadow-lg ring-2 ring-[#a4ff78]/35 font-bold'
                      : 'bg-[#0b1812] text-zinc-300 border-white/10 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        isSelected ? 'text-[#07100d]/80' : 'text-zinc-500'
                      }`}
                    >
                      {isToday ? 'Today' : dayName.substring(0, 3)}
                    </span>
                    {isRest && (
                      <span
                        className={`text-[9px] px-1 rounded font-bold ${
                          isSelected ? 'bg-[#07100d]/15 text-[#07100d]' : 'bg-white/10 text-zinc-400'
                        }`}
                      >
                        Rest
                      </span>
                    )}
                  </div>
                  <span className="font-black text-xs">{dayName}</span>
                  <span className={`text-[10px] truncate ${isSelected ? 'text-[#07100d]/80' : 'text-zinc-500'}`}>
                    {isRest ? 'Recovery' : `${dayPlan?.exercises?.length || 0} exercises`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Day Banner */}
          <div className="bg-[#0b1812] text-white rounded-3xl p-6 border border-white/10 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 rounded-md text-[10px] font-bold uppercase tracking-wider font-manrope">
                  {activeDayPlan?.dayName || days[selectedDayIdx]}
                </span>
                <span className="text-xs text-zinc-400 font-mono">
                  Est. Duration: {activeDayPlan?.estimatedTotalMinutes || 35} mins
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white font-manrope">
                {activeDayPlan?.focus || 'Full Body & Mobility'}
              </h2>
              <p className="text-xs text-zinc-400 font-light">
                {activeDayPlan?.isRestDay
                  ? 'Promotes neuromuscular recovery and glycogen replenishment. Light stretching or walking encouraged.'
                  : 'Focus on full range of motion. Rest 60–90 seconds between sets for optimal strength output.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setViewMode('library')}
                className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-[#a4ff78] border border-[#a4ff78]/30 font-bold text-xs rounded-2xl flex items-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Browse Library</span>
              </button>
              <button
                onClick={() => startTimer(60, activeDayPlan?.focus || 'General Rest')}
                className="px-4 py-2.5 bg-black/50 hover:bg-black/70 text-zinc-200 border border-white/10 font-bold text-xs rounded-2xl flex items-center gap-2 transition"
              >
                <Timer className="w-4 h-4 text-[#a4ff78]" />
                <span>Quick 60s Rest</span>
              </button>
            </div>
          </div>

          {/* Integrated Workout Timer */}
          <WorkoutTimer
            activeExerciseName={activeExerciseName}
            requestedRestSeconds={requestedRestSeconds}
            onRestRequestedHandled={() => setRequestedRestSeconds(null)}
          />

          {/* Exercises List */}
          {activeDayPlan?.isRestDay || !activeDayPlan?.exercises || activeDayPlan.exercises.length === 0 ? (
            <div className="bg-gradient-to-b from-[#0d1d16] to-[#08120e] rounded-3xl p-10 border border-white/10 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#a4ff78]/10 text-[#a4ff78] border border-[#a4ff78]/30 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="font-extrabold text-white text-base">Rest & Active Recovery Day</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Rest days are where muscles repair and grow stronger. Focus on hydration, meeting your protein target (
                {user?.profile?.calculatedMetrics?.targetProteinGrams || 85}g), or add light mobility from the library.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => setViewMode('library')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] font-extrabold text-xs rounded-xl transition"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Explore Mobility & Stretching</span>
                </button>
                <button
                  onClick={() => setIsAddExerciseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-200 font-bold text-xs rounded-xl transition border border-white/10"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Exercise</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {activeDayPlan.exercises.map((exercise, index) => {
                const isCompleted = exercise.completed || false;
                return (
                  <div
                    key={exercise.id}
                    className={`rounded-3xl border transition shadow-md overflow-hidden ${
                      isCompleted
                        ? 'border-[#a4ff78]/50 bg-[#0c2116]'
                        : 'bg-gradient-to-b from-[#0d1c15] to-[#08120e] border-white/10'
                    }`}
                  >
                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-xl bg-black/60 text-[#a4ff78] font-black text-xs flex items-center justify-center border border-white/10">
                            {index + 1}
                          </span>
                          <div>
                            <h4 className="font-extrabold text-white text-base">{exercise.name}</h4>
                            <span className="text-[11px] text-[#69e681] font-bold">
                              Target: {exercise.targetMuscle}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2.5 py-1 bg-black/50 font-bold text-zinc-200 rounded-lg border border-white/10">
                            {exercise.sets} Sets
                          </span>
                          <span className="px-2.5 py-1 bg-black/50 font-bold text-zinc-200 rounded-lg border border-white/10">
                            {exercise.reps}
                          </span>
                          <button
                            onClick={() => startTimer(exercise.restSeconds || 60, exercise.name)}
                            className="px-2.5 py-1 bg-[#a4ff78]/10 hover:bg-[#a4ff78]/20 text-[#a4ff78] border border-[#a4ff78]/30 font-bold rounded-lg flex items-center gap-1 transition"
                            title={`Start ${exercise.restSeconds || 60}s rest timer for ${exercise.name}`}
                          >
                            <Timer className="w-3 h-3 text-[#a4ff78]" />
                            <span>{exercise.restSeconds || 60}s Rest</span>
                          </button>
                        </div>
                      </div>

                      <div className="p-3 bg-black/40 rounded-2xl border border-white/5 text-xs text-zinc-300 flex items-start gap-2">
                        <Info className="w-4 h-4 text-[#a4ff78] shrink-0 mt-0.5" />
                        <span>{exercise.instructions}</span>
                      </div>

                      {/* Auto-Playing Unique Exercise Animation & Instructions */}
                      <ExerciseInstructionVideo
                        exerciseId={exercise.exerciseId || exercise.id}
                        exerciseName={exercise.name}
                        targetMuscle={exercise.targetMuscle}
                        instructions={exercise.instructions}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setReplacingExerciseId(exercise.id)}
                            className="flex items-center gap-1 text-zinc-400 hover:text-white font-semibold transition"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>Swap</span>
                          </button>
                          <span className="text-zinc-600">•</span>
                          <button
                            onClick={() => handleRemoveExercise(exercise.id)}
                            className="flex items-center gap-1 text-zinc-400 hover:text-rose-400 font-semibold transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Skip</span>
                          </button>
                        </div>

                        <button
                          onClick={() => handleToggleExerciseComplete(exercise.id)}
                          className={`px-4 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${
                            isCompleted
                              ? 'bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] shadow-md'
                              : 'bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/15'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* ==================== EXERCISE LIBRARY EXPLORER (114 EXERCISES) ==================== */
        <div className="space-y-4">
          {/* Search & Filters Panel */}
          <div className="bg-[#0b1812] rounded-3xl p-5 border border-white/10 shadow-xl space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Search Bar */}
              <div className="lg:col-span-5 relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search exercises (e.g. Squat, Push-Up, Band Row, Plank, Plank Jack)..."
                  value={librarySearchQuery}
                  onChange={(e) => setLibrarySearchQuery(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs font-semibold text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
                {librarySearchQuery && (
                  <button
                    onClick={() => setLibrarySearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Muscle Group Filter */}
              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by Muscle Group"
                  value={libraryMuscleGroup}
                  onChange={(e) => setLibraryMuscleGroup(e.target.value)}
                  className="w-full px-3 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  {MUSCLE_GROUP_OPTIONS.map((mg) => (
                    <option key={mg} value={mg} className="bg-[#07100d] text-white">
                      {mg === 'All' ? 'All Muscles' : mg}
                    </option>
                  ))}
                </select>
              </div>

              {/* Equipment Filter */}
              <div className="lg:col-span-3">
                <select
                  aria-label="Filter by Equipment"
                  value={libraryEquipment}
                  onChange={(e) => setLibraryEquipment(e.target.value)}
                  className="w-full px-3 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  {EQUIPMENT_OPTIONS.map((eq) => (
                    <option key={eq.id} value={eq.id} className="bg-[#07100d] text-white">
                      {eq.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Difficulty Filter */}
              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by Difficulty"
                  value={libraryDifficulty}
                  onChange={(e) => setLibraryDifficulty(e.target.value)}
                  className="w-full px-3 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  {DIFFICULTY_OPTIONS.map((diff) => (
                    <option key={diff.id} value={diff.id} className="bg-[#07100d] text-white">
                      {diff.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {EXERCISE_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setLibraryCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition font-manrope ${
                    libraryCategory === cat.id
                      ? 'bg-[#a4ff78] text-[#07100d] shadow'
                      : 'bg-black/45 text-zinc-400 border border-white/10 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Results Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <Filter className="w-3.5 h-3.5 text-[#a4ff78]" />
                <span>
                  Showing <strong className="text-[#a4ff78]">{filteredLibraryExercises.length}</strong> of{' '}
                  <strong>{DETAILED_EXERCISE_LIBRARY.length}</strong> exercises
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {user?.profile && (
                  <button
                    onClick={() => {
                      const eq = user.profile?.equipment;
                      setLibraryEquipment(
                        eq === 'home_no_equipment'
                          ? 'bodyweight'
                          : eq === 'dumbbells'
                          ? 'dumbbells'
                          : eq === 'resistance_bands'
                          ? 'bands'
                          : 'all'
                      );
                      setLibraryDifficulty(user.profile?.experience || 'beginner');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#a4ff78]/15 hover:bg-[#a4ff78]/25 text-[#a4ff78] border border-[#a4ff78]/30 font-bold transition"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Filter for My Profile</span>
                  </button>
                )}

                {hasActiveLibraryFilters && (
                  <button
                    onClick={resetLibraryFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white font-semibold transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Empty State or Library Grid */}
          {filteredLibraryExercises.length === 0 ? (
            <div className="bg-[#0b1812] rounded-3xl p-10 border border-white/10 text-center space-y-3">
              <p className="text-sm font-bold text-white">No exercises matched your filters.</p>
              <p className="text-xs text-zinc-400">
                Try clearing your search query or switching muscle, equipment, or difficulty filters.
              </p>
              <button
                onClick={resetLibraryFilters}
                className="px-4 py-2 bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] font-extrabold text-xs rounded-xl transition"
              >
                Show All {DETAILED_EXERCISE_LIBRARY.length} Exercises
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLibraryExercises.map((item) => {
                const userExp = (userExperience as 'beginner' | 'intermediate' | 'advanced') || 'beginner';
                const guidance = item.experienceGuidance[userExp] || item.experienceGuidance.beginner;
                const justAdded = addedFeedbackId === item.id;

                return (
                  <div
                    key={item.id}
                    className="bg-[#0b1812] rounded-3xl p-5 border border-white/10 hover:border-[#a4ff78]/45 shadow-md flex flex-col justify-between gap-4 transition group"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#a4ff78]/10 text-[#a4ff78] border border-[#a4ff78]/25 text-[10px] font-bold uppercase tracking-wider">
                          {formatCategoryLabel(item.category)}
                        </span>
                        <div className="flex items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold capitalize border ${
                              item.difficulty === 'advanced'
                                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                                : item.difficulty === 'intermediate'
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            }`}
                          >
                            {item.difficulty}
                          </span>
                          {item.isBeginnerFriendly && (
                            <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-300 border border-sky-500/25 text-[10px] font-bold">
                              Beginner Safe
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-extrabold text-sm text-white group-hover:text-[#a4ff78] transition font-manrope">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{item.targetMuscle}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 p-2 bg-black/45 rounded-xl border border-white/5 text-center text-[11px]">
                        <div>
                          <span className="text-[9px] text-zinc-500 block uppercase">Equipment</span>
                          <span className="font-bold text-zinc-200 capitalize">{item.equipment}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-zinc-500 block uppercase">Sets × Reps</span>
                          <span className="font-bold text-[#a4ff78]">
                            {guidance.sets} × {guidance.reps}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] text-zinc-500 block uppercase">Rest</span>
                          <span className="font-bold text-zinc-200">{guidance.restSeconds}s</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                        {item.startingPosition}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                      <button
                        onClick={() => setPreviewLibraryExercise(item)}
                        className="flex-1 py-2 px-3 bg-white/5 hover:bg-white/10 text-white font-bold text-xs rounded-xl border border-white/10 flex items-center justify-center gap-1.5 transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#a4ff78]" />
                        <span>View Form</span>
                      </button>
                      <button
                        onClick={() => handleAddLibraryExerciseToDay(item)}
                        className={`flex-1 py-2 px-3 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition ${
                          justAdded
                            ? 'bg-emerald-500 text-black'
                            : 'bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d]'
                        }`}
                      >
                        {justAdded ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{justAdded ? 'Added!' : `Add to ${(activeDayPlan?.dayName || days[selectedDayIdx]).slice(0, 3)}`}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Exercise Detail & Animation Modal (from Library Explorer) */}
      {previewLibraryExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-white">
          <div className="w-full max-w-2xl bg-[#091410] rounded-3xl p-5 sm:p-6 shadow-2xl border border-white/15 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#a4ff78]">
                  {formatCategoryLabel(previewLibraryExercise.category)} • {previewLibraryExercise.difficulty}
                </span>
                <h3 className="font-black text-lg text-white font-manrope">{previewLibraryExercise.name}</h3>
              </div>
              <button
                onClick={() => setPreviewLibraryExercise(null)}
                aria-label="Close exercise preview"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ExerciseInstructionVideo
              exerciseId={previewLibraryExercise.id}
              exerciseName={previewLibraryExercise.name}
              targetMuscle={previewLibraryExercise.targetMuscle}
              instructions={previewLibraryExercise.stepByStepInstructions.join(' ')}
              defaultExpanded={true}
            />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                onClick={() => setPreviewLibraryExercise(null)}
                className="px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white bg-white/5 rounded-xl border border-white/10 transition"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  await handleAddLibraryExerciseToDay(previewLibraryExercise);
                  setPreviewLibraryExercise(null);
                  setViewMode('plan');
                }}
                className="px-5 py-2 bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to {activeDayPlan?.dayName || days[selectedDayIdx]} Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Exercise Modal */}
      {isAddExerciseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in text-white">
          <div className="w-full max-w-md bg-[#091410] rounded-3xl p-6 shadow-2xl border border-white/15 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-white">Add Custom Exercise</h3>
              <button
                onClick={() => setIsAddExerciseModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomExerciseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Exercise Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pull-ups, Bulgarian Split Squats"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-xl font-semibold text-white focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Target Muscle Group</label>
                <input
                  type="text"
                  value={customMuscle}
                  onChange={(e) => setCustomMuscle(e.target.value)}
                  className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Sets</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={customSets}
                    onChange={(e) => setCustomSets(parseInt(e.target.value, 10) || 3)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-xl font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Reps</label>
                  <input
                    type="text"
                    value={customReps}
                    onChange={(e) => setCustomReps(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Rest (s)</label>
                  <input
                    type="number"
                    step="15"
                    value={customRest}
                    onChange={(e) => setCustomRest(parseInt(e.target.value, 10) || 60)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-xl font-bold text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Form Instructions (optional)</label>
                <textarea
                  rows={2}
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-xl text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddExerciseModalOpen(false)}
                  className="px-4 py-2 font-semibold text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] font-extrabold rounded-xl transition"
                >
                  Add Exercise
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Replace Exercise Selector Modal (Powered by all 114 Exercises) */}
      {replacingExerciseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-white">
          <div className="w-full max-w-2xl bg-[#091410] rounded-3xl p-6 shadow-2xl border border-white/15 space-y-4 max-h-[88vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-[#a4ff78]" />
                <div>
                  <h3 className="font-extrabold text-base text-white font-manrope">
                    Choose Replacement Exercise ({filteredReplacementExercises.length})
                  </h3>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    All {DETAILED_EXERCISE_LIBRARY.length} exercises include custom auto-playing motion animations & muscle highlights
                  </span>
                </div>
              </div>
              <button
                onClick={() => setReplacingExerciseId(null)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Search & Equipment / Difficulty Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-6">
                <input
                  type="text"
                  placeholder="Search curls, push-ups, bands, stretching, cardio..."
                  value={replaceSearchQuery}
                  onChange={(e) => setReplaceSearchQuery(e.target.value)}
                  className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={replaceEquipmentFilter}
                  onChange={(e) => setReplaceEquipmentFilter(e.target.value)}
                  className="w-full px-2.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white"
                >
                  {EQUIPMENT_OPTIONS.map((eq) => (
                    <option key={eq.id} value={eq.id} className="bg-[#07100d]">
                      {eq.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={replaceDifficultyFilter}
                  onChange={(e) => setReplaceDifficultyFilter(e.target.value)}
                  className="w-full px-2.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white"
                >
                  {DIFFICULTY_OPTIONS.map((diff) => (
                    <option key={diff.id} value={diff.id} className="bg-[#07100d]">
                      {diff.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px] font-manrope">
              {EXERCISE_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setReplaceCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
                    replaceCategoryFilter === cat.id
                      ? 'bg-[#a4ff78] text-[#07100d] font-extrabold shadow'
                      : 'bg-black/60 text-zinc-400 border border-white/10 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Exercise List */}
            <div className="space-y-2 pt-1">
              {filteredReplacementExercises.length === 0 ? (
                <p className="text-center text-zinc-400 py-6">No matching exercises found.</p>
              ) : (
                filteredReplacementExercises.map((item) => {
                  const userExp = (userExperience as 'beginner' | 'intermediate' | 'advanced') || 'beginner';
                  const guidance = item.experienceGuidance[userExp] || item.experienceGuidance.beginner;

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleReplaceExerciseSubmit(item.id)}
                      className="p-3.5 rounded-2xl border border-white/10 hover:border-[#a4ff78]/50 bg-black/55 hover:bg-black/80 cursor-pointer transition flex items-center justify-between gap-3 group"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h5 className="font-extrabold text-white text-xs group-hover:text-[#a4ff78] transition font-manrope">
                            {item.name}
                          </h5>
                          <span className="px-2 py-0.5 rounded bg-[#a4ff78]/10 text-[#a4ff78] border border-[#a4ff78]/25 font-mono text-[9px] font-bold">
                            {item.targetMuscle}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-white/5 text-zinc-300 font-mono text-[9px] capitalize">
                            {item.difficulty}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-mono">
                          <span className="capitalize">{item.equipment}</span>
                          <span>•</span>
                          <span>
                            {guidance.sets} sets × {guidance.reps}
                          </span>
                          <span>•</span>
                          <span>{guidance.restSeconds}s rest</span>
                        </div>
                      </div>

                      <button className="px-3.5 py-1.5 bg-[#a4ff78] hover:bg-[#69e681] text-[#07100d] font-extrabold rounded-xl text-xs font-manrope shrink-0 shadow transition active:scale-95">
                        Select
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
