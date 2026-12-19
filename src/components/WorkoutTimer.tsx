import React, { useState, useEffect } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  Volume2,
  VolumeX,
  Flame,
  Zap,
  ChevronDown,
  ChevronUp,
  Award,
  ListPlus,
  Activity,
  CheckCircle2,
} from 'lucide-react';

export interface WorkoutTimerProps {
  activeExerciseName?: string;
  requestedRestSeconds?: number | null;
  onRestRequestedHandled?: () => void;
  onSetLogged?: (exerciseName: string, durationSeconds: number) => void;
}

export const WorkoutTimer: React.FC<WorkoutTimerProps> = ({
  activeExerciseName,
  requestedRestSeconds,
  onRestRequestedHandled,
  onSetLogged,
}) => {
  const [activeTab, setActiveTab] = useState<'rest' | 'exercise'>('rest');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [restInitial, setRestInitial] = useState<number>(60);
  const [restRemaining, setRestRemaining] = useState<number>(60);
  const [isRestRunning, setIsRestRunning] = useState<boolean>(false);
  const [restAlert, setRestAlert] = useState<boolean>(false);

  const [sessionSeconds, setSessionSeconds] = useState<number>(0);
  const [isSessionRunning, setIsSessionRunning] = useState<boolean>(false);

  const [setSeconds, setSetSeconds] = useState<number>(0);
  const [isSetRunning, setIsSetRunning] = useState<boolean>(false);
  const [loggedSets, setLoggedSets] = useState<{ id: string; exercise: string; duration: number; timestamp: string }[]>([]);

  const playChime = (type: 'finish' | 'tick' | 'start') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === 'finish') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      } else if (type === 'start') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      }
    } catch {
      // AudioContext unavailable or blocked
    }
  };

  useEffect(() => {
    if (requestedRestSeconds && requestedRestSeconds > 0) {
      setRestInitial(requestedRestSeconds);
      setRestRemaining(requestedRestSeconds);
      setIsRestRunning(true);
      setActiveTab('rest');
      setRestAlert(false);
      playChime('start');
      if (onRestRequestedHandled) onRestRequestedHandled();
    }
  }, [requestedRestSeconds]);

  useEffect(() => {
    let interval: any = null;
    if (isRestRunning && restRemaining > 0) {
      interval = setInterval(() => {
        setRestRemaining((prev) => {
          if (prev <= 1) {
            setIsRestRunning(false);
            setRestAlert(true);
            playChime('finish');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRestRunning, restRemaining, soundEnabled]);

  useEffect(() => {
    let interval: any = null;
    if (isSessionRunning) {
      interval = setInterval(() => {
        setSessionSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isSessionRunning]);

  useEffect(() => {
    let interval: any = null;
    if (isSetRunning) {
      interval = setInterval(() => {
        setSetSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isSetRunning]);

  const toggleRest = () => {
    if (!isRestRunning) {
      if (restRemaining === 0) {
        setRestRemaining(restInitial);
      }
      playChime('start');
      setIsRestRunning(true);
      setRestAlert(false);
    } else {
      setIsRestRunning(false);
    }
  };

  const resetRest = () => {
    setIsRestRunning(false);
    setRestRemaining(restInitial);
    setRestAlert(false);
  };

  const adjustRest = (delta: number) => {
    setRestRemaining((prev) => Math.max(5, prev + delta));
    setRestInitial((prev) => Math.max(5, prev + delta));
  };

  const selectRestPreset = (seconds: number) => {
    setRestInitial(seconds);
    setRestRemaining(seconds);
    setIsRestRunning(true);
    setRestAlert(false);
    playChime('start');
  };

  const toggleSetTracker = () => {
    if (!isSetRunning) {
      setIsSetRunning(true);
      playChime('start');
      if (!isSessionRunning) setIsSessionRunning(true);
    } else {
      setIsSetRunning(false);
    }
  };

  const logCurrentSet = () => {
    if (setSeconds === 0) return;
    const name = activeExerciseName || 'Exercise Set';
    const newEntry = {
      id: `set-${Date.now()}`,
      exercise: name,
      duration: setSeconds,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setLoggedSets((prev) => [newEntry, ...prev]);
    if (onSetLogged) onSetLogged(name, setSeconds);
    setSetSeconds(0);
    setIsSetRunning(false);
    playChime('finish');
    setActiveTab('rest');
    setRestRemaining(restInitial);
    setIsRestRunning(true);
  };

  const resetSetTracker = () => {
    setIsSetRunning(false);
    setSetSeconds(0);
  };

  const toggleSession = () => {
    setIsSessionRunning(!isSessionRunning);
  };

  const resetSession = () => {
    setIsSessionRunning(false);
    setSessionSeconds(0);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatHourMinSec = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}h ${m}m ${s}s`;
    }
    return `${m}m ${s}s`;
  };

  const progressRatio = restInitial > 0 ? restRemaining / restInitial : 0;
  const strokeDashoffset = 283 * (1 - progressRatio);
  const estimatedCaloriesBurned = Math.round((sessionSeconds / 60) * 7.5);

  return (
    <div className="w-full bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl overflow-hidden transition-all text-[#DCF2E7]">
      {/* Header Bar */}
      <div className="px-5 py-4 border-b border-[#6EE7B7]/18 flex items-center justify-between bg-[#083022]/55">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#041D15]/70 text-[#6EE7B7] border border-[#6EE7B7]/25 flex items-center justify-center shrink-0">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                Workout <span className="text-[#5EEAD4]">Precision Timer</span>
              </h3>
              <span className="font-display text-xs font-semibold text-[#34D399]">
                · {isRestRunning || isSetRunning || isSessionRunning ? 'Active' : 'Ready'}
              </span>
            </div>
            <p className="text-xs text-[#C7E8D5]">
              Rest intervals, exercise duration &amp; active session pacing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border text-xs transition ${
              soundEnabled
                ? 'bg-[#083022]/70 border-[#6EE7B7]/28 text-[#6EE7B7]'
                : 'bg-[#041D15]/55 border-[#6EE7B7]/20 text-[#A7D7BE]'
            }`}
            title={soundEnabled ? 'Mute sound alerts' : 'Enable sound alerts'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-lg bg-[#041D15]/60 border border-[#6EE7B7]/22 text-[#A7D7BE] hover:text-[#F2FBF6] transition"
            title={isExpanded ? 'Collapse timer' : 'Expand timer'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Collapsed State Summary Bar */}
      {!isExpanded && (
        <div className="px-5 py-3 flex items-center justify-between text-xs bg-[#041D15]/40">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[#C7E8D5] font-medium">Rest Timer:</span>
              <span className={`stat-value font-bold ${restRemaining === 0 ? 'text-[#34D399]' : 'text-white'}`}>
                {formatTime(restRemaining)}
              </span>
              <button
                onClick={toggleRest}
                className="px-2.5 py-1 bg-[#15803D] border border-[#4ADE80]/30 text-white rounded-md text-xs font-semibold hover:bg-[#166534] transition shadow-[0_2px_8px_rgba(2,18,12,0.3)]"
              >
                {isRestRunning ? 'Pause' : 'Start'}
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 border-l border-[#6EE7B7]/18 pl-4">
              <span className="text-[#C7E8D5] font-medium">Session:</span>
              <span className="stat-value font-bold text-white">{formatTime(sessionSeconds)}</span>
              <span className="text-xs text-[#5EEAD4] tabular-nums">({estimatedCaloriesBurned} kcal)</span>
            </div>
          </div>

          <button
            onClick={() => setIsExpanded(true)}
            className="text-xs text-[#6EE7B7] hover:underline font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <span>Open Full Controls</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Expanded Controls Body */}
      {isExpanded && (
        <div className="p-5 sm:p-6 space-y-6">
          {/* Tabs */}
          <div className="flex items-center bg-[#041D15]/55 p-1 rounded-lg border border-[#6EE7B7]/20 max-w-md mx-auto">
            <button
              onClick={() => setActiveTab('rest')}
              className={`flex-1 py-2 px-4 rounded-md font-semibold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap ${
                activeTab === 'rest'
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_10px_rgba(2,18,12,0.3)]'
                  : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
              }`}
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span>Rest Countdown</span>
            </button>
            <button
              onClick={() => setActiveTab('exercise')}
              className={`flex-1 py-2 px-4 rounded-md font-semibold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap ${
                activeTab === 'exercise'
                  ? 'bg-[#15803D] text-white border border-[#4ADE80]/30 shadow-[0_2px_10px_rgba(2,18,12,0.3)]'
                  : 'text-[#A7D7BE] hover:text-[#F2FBF6]'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Set &amp; Session</span>
            </button>
          </div>

          {/* TAB 1: REST COUNTDOWN */}
          {activeTab === 'rest' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 flex flex-col items-center justify-center relative">
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="transparent"
                      className="text-[#031912]/80"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeDasharray="283"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className={`transition-all duration-500 ease-linear ${
                        restRemaining === 0
                          ? 'text-[#4ADE80]'
                          : isRestRunning
                          ? 'text-[#34D399]'
                          : 'text-[#5EEAD4]'
                      }`}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-[11px] font-semibold text-[#5EEAD4]">
                      {isRestRunning ? 'Resting' : restRemaining === 0 ? 'Ready!' : 'Paused'}
                    </span>
                    <span
                      className={`stat-value text-4xl font-extrabold tracking-tight my-1 ${
                        restRemaining === 0
                          ? 'text-[#34D399]'
                          : restRemaining <= 10 && isRestRunning
                          ? 'text-amber-300'
                          : 'text-white'
                      }`}
                    >
                      {formatTime(restRemaining)}
                    </span>
                    <span className="text-xs text-[#C7E8D5] tabular-nums">
                      Target: {restInitial}s
                    </span>
                  </div>
                </div>

                {restAlert && (
                  <div className="mt-3 px-3 py-1.5 rounded-lg bg-[#0D4A35]/70 border border-[#4ADE80]/40 text-[#6EE7B7] text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Rest complete! Time for the next set.</span>
                  </div>
                )}
              </div>

              <div className="md:col-span-7 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#A7D7BE] block mb-2">
                    Quick Rest Presets
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {[30, 45, 60, 90, 120].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => selectRestPreset(sec)}
                        className={`py-2 px-1 rounded-lg text-xs font-semibold tabular-nums transition border ${
                          restInitial === sec
                            ? 'bg-[#0D4A35]/65 border-[#4ADE80]/75 ring-1 ring-[#4ADE80]/25 text-[#F2FBF6]'
                            : 'bg-[#041D15]/48 border-[#6EE7B7]/20 text-[#C8E8D7] hover:bg-[#083324]/65 hover:text-[#F2FBF6]'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-1">
                  <button
                    onClick={toggleRest}
                    className={`flex-1 py-3 px-6 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition whitespace-nowrap ${
                      isRestRunning
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)]'
                    }`}
                  >
                    {isRestRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{isRestRunning ? 'Pause Rest' : 'Start Rest'}</span>
                  </button>

                  <button
                    onClick={resetRest}
                    className="p-3 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#A7D7BE] hover:text-[#F2FBF6] rounded-lg border border-[#6EE7B7]/25 transition"
                    title="Reset Countdown"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <div className="flex items-center bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/20 p-1">
                    <button
                      onClick={() => adjustRest(-15)}
                      className="px-2.5 py-1.5 text-[#A7D7BE] hover:text-[#F2FBF6] rounded transition text-xs font-bold"
                      title="-15 seconds"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-medium text-[#A7D7BE] tabular-nums px-1">15s</span>
                    <button
                      onClick={() => adjustRest(15)}
                      className="px-2.5 py-1.5 text-[#A7D7BE] hover:text-[#F2FBF6] rounded transition text-xs font-bold"
                      title="+15 seconds"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-[#083022]/52 rounded-lg border border-[#6EE7B7]/20 text-xs text-[#B2DFC8] flex items-start gap-2">
                  <Zap className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" />
                  <span>
                    Scientific rest: 45–60s for muscular endurance, 90–120s for hypertrophy, and 2–3 mins for heavy compound strength lifts.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EXERCISE DURATION & SESSION STOPWATCH */}
          {activeTab === 'exercise' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#083022]/50 backdrop-blur-sm border border-[#6EE7B7]/20 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-[#A7D7BE] block">
                        Current Set Duration
                      </span>
                      <h4 className="text-sm font-bold text-[#F2FBF6]">
                        {activeExerciseName || 'Active Exercise Set'}
                      </h4>
                    </div>
                    <span className={`text-xs font-semibold ${isSetRunning ? 'text-[#6EE7B7]' : 'text-[#A7D7BE]'}`}>
                      {isSetRunning ? 'Timing...' : 'Idle'}
                    </span>
                  </div>

                  <div className="text-center py-2">
                    <span className="stat-value text-5xl font-extrabold text-white">
                      {formatTime(setSeconds)}
                    </span>
                    <p className="text-xs text-[#C7E8D5] mt-1">
                      Measure time under tension (TUT) or timed holds
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleSetTracker}
                      className={`flex-1 py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition ${
                        isSetRunning
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)]'
                      }`}
                    >
                      {isSetRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isSetRunning ? 'Pause Set' : 'Start Set Timer'}</span>
                    </button>

                    <button
                      onClick={logCurrentSet}
                      disabled={setSeconds === 0}
                      className="px-3 py-2.5 bg-[#041D15]/60 hover:bg-[#083324]/75 disabled:opacity-40 text-[#F2FBF6] border border-[#6EE7B7]/25 font-semibold text-xs rounded-lg transition flex items-center gap-1"
                      title="Log this set duration and start rest"
                    >
                      <ListPlus className="w-4 h-4 text-[#6EE7B7]" />
                      <span>Log Set</span>
                    </button>

                    <button
                      onClick={resetSetTracker}
                      className="p-2.5 bg-[#041D15]/60 hover:bg-[#083324]/75 text-[#A7D7BE] hover:text-[#F2FBF6] border border-[#6EE7B7]/25 rounded-lg transition"
                      title="Reset Set Timer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-[#083022]/50 backdrop-blur-sm border border-[#6EE7B7]/20 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-[#A7D7BE] block">
                        Total Session Elapsed
                      </span>
                      <h4 className="text-sm font-bold text-[#F2FBF6]">Workout Session</h4>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[#6EE7B7] tabular-nums font-semibold">
                      <Flame className="w-3.5 h-3.5" />
                      <span>~{estimatedCaloriesBurned} kcal</span>
                    </div>
                  </div>

                  <div className="text-center py-2">
                    <span className="stat-value text-5xl font-extrabold text-[#A7F3D0]">
                      {formatTime(sessionSeconds)}
                    </span>
                    <p className="text-xs text-[#C7E8D5] mt-1 tabular-nums">
                      Total duration: {formatHourMinSec(sessionSeconds)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleSession}
                      className={`flex-1 py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition ${
                        isSessionRunning
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_12px_rgba(2,18,12,0.3)]'
                      }`}
                    >
                      {isSessionRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isSessionRunning ? 'Pause Session' : 'Start Session'}</span>
                    </button>

                    <button
                      onClick={resetSession}
                      className="p-2.5 bg-[#041D15]/60 hover:bg-[#083324]/75 text-[#A7D7BE] hover:text-[#F2FBF6] border border-[#6EE7B7]/25 rounded-lg transition"
                      title="Reset Session Stopwatch"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {loggedSets.length > 0 && (
                <div className="bg-[#083022]/50 border border-[#6EE7B7]/20 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#F2FBF6] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#6EE7B7]" />
                      <span className="tabular-nums">Completed Sets This Session ({loggedSets.length})</span>
                    </span>
                    <button
                      onClick={() => setLoggedSets([])}
                      className="text-xs text-[#A7D7BE] hover:text-rose-300 transition"
                    >
                      Clear Log
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1 max-h-36 overflow-y-auto">
                    {loggedSets.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="bg-[#041D15]/55 border border-[#6EE7B7]/20 px-3 py-2 rounded-lg flex items-center justify-between text-xs"
                      >
                        <div className="truncate mr-2">
                          <span className="text-[#A7D7BE] mr-1.5 tabular-nums font-medium">#{loggedSets.length - idx}</span>
                          <span className="text-[#F2FBF6] font-semibold">{entry.exercise}</span>
                        </div>
                        <span className="text-[#6EE7B7] font-semibold tabular-nums shrink-0">
                          {formatTime(entry.duration)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
