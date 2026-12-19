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

  const currentDayIndex = (new Date().getDay() + 6) % 7;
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

  const [requestedRestSeconds, setRequestedRestSeconds] = useState<number | null>(null);
  const [activeExerciseName, setActiveExerciseName] = useState<string>('');

  const [isAddExerciseModalOpen, setIsAddExerciseModalOpen] = useState<boolean>(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState('Core & Abs');
  const [customSets, setCustomSets] = useState(3);
  const [customReps, setCustomReps] = useState('12 reps');
  const [customRest, setCustomRest] = useState(60);
  const [customInstructions, setCustomInstructions] = useState('');

  const [replacingExerciseId, setReplacingExerciseId] = useState<string | null>(null);
  const [replaceCategoryFilter, setReplaceCategoryFilter] = useState<string>('all');
  const [replaceEquipmentFilter, setReplaceEquipmentFilter] = useState<string>('all');
  const [replaceDifficultyFilter, setReplaceDifficultyFilter] = useState<string>('all');
  const [replaceSearchQuery, setReplaceSearchQuery] = useState<string>('');

  const [librarySearchQuery, setLibrarySearchQuery] = useState<string>('');
  const [libraryCategory, setLibraryCategory] = useState<string>('all');
  const [libraryMuscleGroup, setLibraryMuscleGroup] = useState<string>('All');
  const [libraryEquipment, setLibraryEquipment] = useState<string>('all');
  const [libraryDifficulty, setLibraryDifficulty] = useState<string>('all');
  const [previewLibraryExercise, setPreviewLibraryExercise] = useState<DetailedExercise | null>(
    null
  );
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

    if (opts.equipment !== 'all' && item.equipment !== opts.equipment) return false;
    if (opts.difficulty !== 'all' && item.difficulty !== opts.difficulty) return false;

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
  }, [
    librarySearchQuery,
    libraryCategory,
    libraryMuscleGroup,
    libraryEquipment,
    libraryDifficulty,
  ]);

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
  }, [
    replaceSearchQuery,
    replaceCategoryFilter,
    replaceEquipmentFilter,
    replaceDifficultyFilter,
  ]);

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
      instructions:
        customInstructions || 'Perform controlled movements keeping core braced throughout.',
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
    const exInstructions = detailedItem
      ? detailedItem.stepByStepInstructions.join(' ')
      : libItem?.instructions || '';
    const exEquipment =
      detailedItem?.equipmentDetails ||
      (libItem?.equipment === 'bodyweight' ? 'None (Bodyweight)' : 'Equipment Needed');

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
    <div className="space-y-8 pb-12 animate-fade-in text-[#E8F5EE]">
      {/* Asymmetric Editorial Training Header */}
      <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-2.5">
            <p className="kicker-label text-[#67E8F9] tabular-nums">
              {user?.profile?.goal ? user.profile.goal.replace('_', ' ') : 'Fitness'} ·{' '}
              {user?.profile?.equipment
                ? user.profile.equipment.replace(/_/g, ' ')
                : 'Home Workout'}{' '}
              · <span className="text-[#BEF264]">{user?.profile?.workoutDaysPerWeek || 4} Days/Week</span> ·{' '}
              {DETAILED_EXERCISE_LIBRARY.length} Exercises
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.08]">
              <span className="font-bold text-white">Workout </span>
              <span className="font-bold text-gradient-lime">Progression</span>
              <span className="font-normal text-[#C7E8D5]"> &amp; </span>
              <span className="font-bold text-gradient-aqua">Exercise Library</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#E8F5EE] leading-relaxed max-w-xl">
              Personalised weekly split with synchronized biomechanical form demonstrations, rest timing, and a{' '}
              <span className="stat-value font-extrabold text-[#67E8F9]">{DETAILED_EXERCISE_LIBRARY.length}</span>-movement reference library.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user?.profile && (
              <button
                type="button"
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
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] border border-[#6EE7B7]/28 font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw
                  className={`w-3.5 h-3.5 text-[#34D399] ${isSyncingSplit ? 'animate-spin' : ''}`}
                />
                <span>{isSyncingSplit ? 'Syncing...' : 'Sync Split with Profile'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsAddExerciseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Exercise</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 min-h-[200px] bg-[#041D15]/65 border-t lg:border-t-0 lg:border-l border-[#6EE7B7]/20">
          <img
            src={ASSETS.gym3D}
            alt="Workout training equipment in sunlit studio"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#6EE7B7]/20 pb-4">
        <div className="inline-flex items-center gap-1 p-1 bg-[#041D15]/60 backdrop-blur-sm rounded-lg border border-[#6EE7B7]/22 self-start">
          <button
            type="button"
            onClick={() => setViewMode('plan')}
            className={`px-4 py-2 rounded-md font-display font-semibold text-xs flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              viewMode === 'plan'
                ? 'bg-[#15803D] text-white shadow-sm'
                : 'text-[#C7E8D5] hover:text-white'
            }`}
          >
            <Dumbbell className="w-4 h-4 shrink-0" />
            <span>My Weekly Plan</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('library')}
            className={`px-4 py-2 rounded-md font-display font-semibold text-xs flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              viewMode === 'library'
                ? 'bg-[#15803D] text-white shadow-sm'
                : 'text-[#C7E8D5] hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              Exercise Library ({DETAILED_EXERCISE_LIBRARY.length})
            </span>
          </button>
        </div>

        <div className="text-xs text-[#C7E8D5]">
          Selected Day:{' '}
          <strong className="font-display text-[#A7F3D0]">{activeDayPlan?.dayName || days[selectedDayIdx]}</strong>
        </div>
      </div>

      {viewMode === 'plan' ? (
        <div className="space-y-6">
          {/* Clean Horizontal Mon-Sun Day Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18 overflow-hidden">
            {days.map((dayName, idx) => {
              const isToday = idx === currentDayIndex;
              const isSelected = idx === selectedDayIdx;
              const dayPlan = workoutSplit[idx];
              const isRest = dayPlan?.isRestDay || dayPlan?.exercises?.length === 0;

              return (
                <button
                  key={dayName}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  className={`px-4 py-3 text-left transition cursor-pointer flex flex-col gap-0.5 ${
                    isSelected
                      ? 'bg-[#15803D] border-[#4ADE80]/40 text-white'
                      : 'bg-transparent text-[#ECFAF2] hover:bg-[#083022]/55'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={isSelected ? 'text-white/90 font-display font-semibold' : 'text-[#5EEAD4] font-display font-semibold'}>
                      {isToday ? 'Today' : dayName.slice(0, 3)}
                    </span>
                    {isRest && (
                      <span className={isSelected ? 'text-white/80' : 'text-[#C7E8D5]'}>Rest</span>
                    )}
                  </div>
                  <span className="font-display font-bold text-xs">{dayName}</span>
                  <span
                    className={`text-[11px] truncate tabular-nums ${
                      isSelected ? 'text-white/85' : 'text-[#C7E8D5]'
                    }`}
                  >
                    {isRest ? 'Recovery' : `${dayPlan?.exercises?.length || 0} exercises`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Day Header & Integrated Workout Timer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-6 space-y-4">
              <div className="space-y-1.5">
                <p className="kicker-label text-[#67E8F9] tabular-nums">
                  {activeDayPlan?.dayName || days[selectedDayIdx]} · Est.{' '}
                  <span className="text-[#BEF264]">{activeDayPlan?.estimatedTotalMinutes || 35} mins</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-gradient-mint tracking-[-0.025em]">
                  {activeDayPlan?.focus || 'Full Body & Mobility'}
                </h2>
                <p className="text-xs text-[#E8F5EE] leading-relaxed">
                  {activeDayPlan?.isRestDay
                    ? 'Promotes neuromuscular recovery and glycogen replenishment. Light stretching or walking encouraged.'
                    : 'Focus on controlled eccentric tempo and full range of motion. Rest 60–90 seconds between working sets.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#6EE7B7]/18">
                <button
                  type="button"
                  onClick={() => setViewMode('library')}
                  className="px-4 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] border border-[#6EE7B7]/28 font-semibold text-xs rounded-lg flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#34D399]" />
                  <span>Browse Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => startTimer(60, activeDayPlan?.focus || 'General Rest')}
                  className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>Quick 60s Rest</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <WorkoutTimer
                activeExerciseName={activeExerciseName}
                requestedRestSeconds={requestedRestSeconds}
                onRestRequestedHandled={() => setRequestedRestSeconds(null)}
              />
            </div>
          </div>

          {/* Exercises List */}
          {activeDayPlan?.isRestDay ||
          !activeDayPlan?.exercises ||
          activeDayPlan.exercises.length === 0 ? (
            <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-10 text-center space-y-3">
              <h3 className="font-display font-bold text-white text-lg">
                Rest &amp; <span className="text-[#A7F3D0]">Active Recovery Day</span>
              </h3>
              <p className="text-xs text-[#C7E8D5] max-w-md mx-auto leading-relaxed">
                Rest days allow muscle tissue repair. Focus on hydration, hitting your protein target (
                <span className="stat-value font-bold text-[#34D399]">
                  {user?.profile?.calculatedMetrics?.targetProteinGrams || 85}g
                </span>
                ), or adding gentle mobility movements.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setViewMode('library')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Explore Mobility &amp; Stretching</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddExerciseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Exercise</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl divide-y divide-[#6EE7B7]/16 overflow-hidden">
              {activeDayPlan.exercises.map((exercise, index) => {
                const isCompleted = exercise.completed || false;
                return (
                  <div
                    key={exercise.id}
                    className={`p-5 sm:p-6 space-y-4 transition ${
                      isCompleted ? 'bg-[#0D4A35]/45' : 'bg-transparent'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-lg bg-[#083022]/70 text-[#BEF264] border border-[#6EE7B7]/25 stat-value font-bold text-xs flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <div>
                          <h4 className="font-display font-bold text-white text-base sm:text-lg">
                            {exercise.name}
                          </h4>
                          <span className="text-xs text-[#67E8F9] font-medium">
                            Target: {exercise.targetMuscle}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="stat-value font-bold text-[#BEF264] text-sm">
                          {exercise.sets} Sets · {exercise.reps}
                        </span>
                        <button
                          type="button"
                          onClick={() => startTimer(exercise.restSeconds || 60, exercise.name)}
                          className="px-3 py-1.5 bg-[#083022]/70 hover:bg-[#0C4430]/80 text-[#5EEAD4] border border-[#6EE7B7]/22 font-semibold rounded-lg flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                        >
                          <Timer className="w-3.5 h-3.5" />
                          <span>{exercise.restSeconds || 60}s Rest</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-[#C7E8D5] leading-relaxed">
                      <Info className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                      <span>{exercise.instructions}</span>
                    </div>

                    <ExerciseInstructionVideo
                      exerciseId={exercise.exerciseId || exercise.id}
                      exerciseName={exercise.name}
                      targetMuscle={exercise.targetMuscle}
                      instructions={exercise.instructions}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setReplacingExerciseId(exercise.id)}
                          className="flex items-center gap-1 text-[#A7D7BE] hover:text-[#F2FBF6] font-semibold transition cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Swap</span>
                        </button>
                        <span className="text-[#6EE7B7]/30">|</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(exercise.id)}
                          className="flex items-center gap-1 text-[#A7D7BE] hover:text-rose-300 font-semibold transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Skip</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleExerciseComplete(exercise.id)}
                        className={`px-4 py-1.5 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer ${
                          isCompleted
                            ? 'bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white'
                            : 'bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#ECFAF2] border border-[#6EE7B7]/28'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Exercise Library Explorer */
        <div className="space-y-6">
          <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-5 relative">
                <Search className="w-4 h-4 text-[#A7D7BE] absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search Squat, Push-Up, Band Row, Plank..."
                  value={librarySearchQuery}
                  onChange={(e) => setLibrarySearchQuery(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
                {librarySearchQuery && (
                  <button
                    type="button"
                    onClick={() => setLibrarySearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2.5 text-[#A7D7BE] hover:text-[#F2FBF6]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by Muscle Group"
                  value={libraryMuscleGroup}
                  onChange={(e) => setLibraryMuscleGroup(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {MUSCLE_GROUP_OPTIONS.map((mg) => (
                    <option key={mg} value={mg}>
                      {mg === 'All' ? 'All Muscles' : mg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <select
                  aria-label="Filter by Equipment"
                  value={libraryEquipment}
                  onChange={(e) => setLibraryEquipment(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {EQUIPMENT_OPTIONS.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by Difficulty"
                  value={libraryDifficulty}
                  onChange={(e) => setLibraryDifficulty(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {DIFFICULTY_OPTIONS.map((diff) => (
                    <option key={diff.id} value={diff.id}>
                      {diff.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {EXERCISE_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setLibraryCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition shrink-0 cursor-pointer ${
                    libraryCategory === cat.id
                      ? 'bg-[#15803D] border border-[#4ADE80]/30 text-white'
                      : 'bg-[#041D15]/48 text-[#C8E8D7] hover:text-[#F2FBF6] hover:bg-[#083324]/65 border border-[#6EE7B7]/20'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#6EE7B7]/18 text-xs">
              <span className="text-[#A7D7BE] tabular-nums">
                Showing <strong className="text-[#F2FBF6]">{filteredLibraryExercises.length}</strong>{' '}
                of <strong className="text-[#F2FBF6]">{DETAILED_EXERCISE_LIBRARY.length}</strong>{' '}
                exercises
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {user?.profile && (
                  <button
                    type="button"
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#083022]/70 hover:bg-[#0C4430]/80 border border-[#6EE7B7]/22 text-[#6EE7B7] font-semibold transition whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Filter for My Profile</span>
                  </button>
                )}

                {hasActiveLibraryFilters && (
                  <button
                    type="button"
                    onClick={resetLibraryFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#A7D7BE] hover:text-[#F2FBF6] font-semibold transition whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {filteredLibraryExercises.length === 0 ? (
            <div className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-10 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] text-center space-y-3">
              <p className="text-sm font-bold text-[#F2FBF6]">No exercises matched your filters.</p>
              <button
                type="button"
                onClick={resetLibraryFilters}
                className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition cursor-pointer"
              >
                Show All {DETAILED_EXERCISE_LIBRARY.length} Exercises
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLibraryExercises.map((item) => {
                const userExp =
                  (userExperience as 'beginner' | 'intermediate' | 'advanced') || 'beginner';
                const guidance =
                  item.experienceGuidance[userExp] || item.experienceGuidance.beginner;
                const justAdded = addedFeedbackId === item.id;

                return (
                  <div
                    key={item.id}
                    className="bg-[#052419]/58 backdrop-blur-md rounded-xl p-5 border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] hover:border-[#4ADE80]/45 flex flex-col justify-between gap-4 transition"
                  >
                    <div className="space-y-2">
                      <div className="text-[11px] font-medium text-[#5EEAD4] capitalize">
                        {formatCategoryLabel(item.category)} · {item.difficulty}
                        {item.isBeginnerFriendly ? ' · Beginner Friendly' : ''}
                      </div>

                      <div>
                        <h3 className="font-display font-bold text-base text-white leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#C7E8D5] mt-0.5">{item.targetMuscle}</p>
                      </div>

                      <div className="grid grid-cols-3 divide-x divide-[#6EE7B7]/18 py-2 bg-[#083022]/52 rounded-lg border border-[#6EE7B7]/20 text-center text-[11px]">
                        <div className="px-2">
                          <span className="text-[11px] text-[#C7E8D5] block">Equipment</span>
                          <span className="font-display font-semibold text-white capitalize">
                            {item.equipment}
                          </span>
                        </div>
                        <div className="px-2">
                          <span className="text-[11px] text-[#C7E8D5] block">Sets × Reps</span>
                          <span className="stat-value font-bold text-[#34D399]">
                            {guidance.sets} × {guidance.reps}
                          </span>
                        </div>
                        <div className="px-2">
                          <span className="text-[11px] text-[#C7E8D5] block">Rest</span>
                          <span className="stat-value font-bold text-[#5EEAD4]">
                            {guidance.restSeconds}s
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[#C7E8D5] line-clamp-2 leading-relaxed">
                        {item.startingPosition}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#6EE7B7]/18">
                      <button
                        type="button"
                        onClick={() => setPreviewLibraryExercise(item)}
                        className="flex-1 py-2 px-3 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#E8F5EE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#5EEAD4]" />
                        <span>View Form</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddLibraryExerciseToDay(item)}
                        className={`flex-1 py-2 px-3 font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                          justAdded
                            ? 'bg-[#10B981] text-white'
                            : 'bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)]'
                        }`}
                      >
                        {justAdded ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {justAdded
                            ? 'Added!'
                            : `Add to ${(activeDayPlan?.dayName || days[selectedDayIdx]).slice(0, 3)}`}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Exercise Detail & Animation Modal */}
      {previewLibraryExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-2xl bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-5 sm:p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#6EE7B7]/18">
              <div>
                <p className="font-display text-xs font-semibold text-[#5EEAD4] capitalize">
                  {formatCategoryLabel(previewLibraryExercise.category)} ·{' '}
                  {previewLibraryExercise.difficulty}
                </p>
                <h3 className="font-display font-bold text-lg text-white">
                  {previewLibraryExercise.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLibraryExercise(null)}
                aria-label="Close exercise preview"
                className="p-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] hover:text-white transition cursor-pointer"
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

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#6EE7B7]/18">
              <button
                type="button"
                onClick={() => setPreviewLibraryExercise(null)}
                className="px-4 py-2 text-xs font-semibold text-[#C7E8D5] hover:text-white bg-[#083324]/60 hover:bg-[#0C4430]/75 rounded-lg border border-[#6EE7B7]/28 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleAddLibraryExerciseToDay(previewLibraryExercise);
                  setPreviewLibraryExercise(null);
                  setViewMode('plan');
                }}
                className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg flex items-center gap-1.5 transition cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#6EE7B7]/18">
              <h3 className="font-display font-bold text-base text-white">
                Add Custom Exercise
              </h3>
              <button
                type="button"
                onClick={() => setIsAddExerciseModalOpen(false)}
                aria-label="Close add exercise modal"
                className="p-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomExerciseSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1.5">Exercise Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pull-ups, Bulgarian Split Squats"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-white placeholder-[#C7E8D5]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1.5">
                  Target Muscle Group
                </label>
                <input
                  type="text"
                  value={customMuscle}
                  onChange={(e) => setCustomMuscle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-white focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#A7F3D0] mb-1.5">Sets</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={customSets}
                    onChange={(e) => setCustomSets(parseInt(e.target.value, 10) || 3)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-white focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#A7F3D0] mb-1.5">Reps</label>
                  <input
                    type="text"
                    value={customReps}
                    onChange={(e) => setCustomReps(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg tabular-nums text-white focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#A7F3D0] mb-1.5">Rest (s)</label>
                  <input
                    type="number"
                    step="15"
                    value={customRest}
                    onChange={(e) => setCustomRest(parseInt(e.target.value, 10) || 60)}
                    className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold tabular-nums text-white focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1.5">
                  Form Instructions (optional)
                </label>
                <textarea
                  rows={2}
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#E8F5EE] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#6EE7B7]/18">
                <button
                  type="button"
                  onClick={() => setIsAddExerciseModalOpen(false)}
                  className="px-4 py-2 font-semibold text-[#C7E8D5] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)] font-semibold rounded-lg transition cursor-pointer"
                >
                  Add Exercise
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Replace Exercise Selector Modal */}
      {replacingExerciseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-2xl bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4 max-h-[88vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#6EE7B7]/18">
              <div className="flex items-center gap-2.5">
                <ArrowRightLeft className="w-4 h-4 text-[#34D399]" />
                <div>
                  <h3 className="font-display font-bold text-base text-white">
                    Choose Replacement Exercise <span className="text-[#A7F3D0]">({filteredReplacementExercises.length})</span>
                  </h3>
                  <span className="text-[11px] text-[#C7E8D5]">
                    All {DETAILED_EXERCISE_LIBRARY.length} exercises include motion demonstrations
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReplacingExerciseId(null)}
                aria-label="Close replacement selector"
                className="p-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#C7E8D5] hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6">
                <input
                  type="text"
                  placeholder="Search curls, push-ups, bands, stretching..."
                  value={replaceSearchQuery}
                  onChange={(e) => setReplaceSearchQuery(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] placeholder-[#A7D7BE]/65 focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={replaceEquipmentFilter}
                  onChange={(e) => setReplaceEquipmentFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {EQUIPMENT_OPTIONS.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={replaceDifficultyFilter}
                  onChange={(e) => setReplaceDifficultyFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs text-[#F2FBF6] focus:bg-[#041D15]/88 focus:border-[#52E09C] focus:outline-none"
                >
                  {DIFFICULTY_OPTIONS.map((diff) => (
                    <option key={diff.id} value={diff.id}>
                      {diff.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {EXERCISE_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setReplaceCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    replaceCategoryFilter === cat.id
                      ? 'bg-[#15803D] border border-[#4ADE80]/30 text-white'
                      : 'bg-[#041D15]/48 text-[#C8E8D7] border border-[#6EE7B7]/20 hover:bg-[#083324]/65 hover:text-[#F2FBF6]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="border border-[#6EE7B7]/22 rounded-xl divide-y divide-[#6EE7B7]/16">
              {filteredReplacementExercises.length === 0 ? (
                <p className="text-center text-[#A7D7BE] py-6">No matching exercises found.</p>
              ) : (
                filteredReplacementExercises.map((item) => {
                  const userExp =
                    (userExperience as 'beginner' | 'intermediate' | 'advanced') || 'beginner';
                  const guidance =
                    item.experienceGuidance[userExp] || item.experienceGuidance.beginner;

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleReplaceExerciseSubmit(item.id)}
                      className="px-4 py-3 hover:bg-[#083022]/55 cursor-pointer transition flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <h5 className="font-display font-bold text-white text-xs">
                          {item.name}
                        </h5>
                        <p className="text-[11px] text-[#C7E8D5] tabular-nums capitalize">
                          {item.targetMuscle} · {item.difficulty} · {item.equipment} ·{' '}
                          <span className="text-[#A7F3D0] font-semibold">
                            {guidance.sets} sets × {guidance.reps}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        className="px-3 py-1.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer"
                      >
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
