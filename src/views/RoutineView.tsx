import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Edit2,
  Plus,
  Trash2,
  Sparkles,
  Sun,
  Coffee,
  Briefcase,
  Utensils,
  Dumbbell,
  Moon,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DailyRoutineEvent } from '../../server/db';

export const RoutineView: React.FC = () => {
  const { user, updatePlan, todayLog, saveTodayLog, regenerateAllPlans } = useApp();
  const [isSyncingRoutine, setIsSyncingRoutine] = useState(false);

  const profile = user?.profile;
  const routine = user?.plan?.dailyRoutine || [];
  const completedEvents = todayLog.routineEventsCompleted || [];

  const [editingEvent, setEditingEvent] = useState<DailyRoutineEvent | null>(null);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('16:00');
  const [newType, setNewType] = useState<DailyRoutineEvent['type']>('snack');
  const [newDescription, setNewDescription] = useState('');

  const toggleEventComplete = async (eventId: string) => {
    const isCompleted = completedEvents.includes(eventId);
    const updated = isCompleted
      ? completedEvents.filter((id) => id !== eventId)
      : [...completedEvents, eventId];

    await saveTodayLog({ routineEventsCompleted: updated });
  };

  const handleSaveEdit = async () => {
    if (!editingEvent) return;
    const updated = routine.map((ev) => (ev.id === editingEvent.id ? editingEvent : ev));
    updated.sort((a, b) => a.time.localeCompare(b.time));
    await updatePlan({ dailyRoutine: updated });
    setEditingEvent(null);
  };

  const handleRemoveEvent = async (id: string) => {
    const updated = routine.filter((ev) => ev.id !== id);
    await updatePlan({ dailyRoutine: updated });
  };

  const handleAddEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newEv: DailyRoutineEvent = {
      id: `ev-${Date.now()}`,
      time: newTime,
      title: newTitle,
      type: newType,
      description: newDescription || 'Scheduled custom routine block.',
    };

    const updated = [...routine, newEv];
    updated.sort((a, b) => a.time.localeCompare(b.time));
    await updatePlan({ dailyRoutine: updated });

    setIsAddEventOpen(false);
    setNewTitle('');
    setNewDescription('');
  };

  const getEventIcon = (type: DailyRoutineEvent['type']) => {
    switch (type) {
      case 'wake':
        return <Sun className="w-4 h-4 text-amber-400" />;
      case 'meal':
        return <Utensils className="w-4 h-4 text-emerald-400" />;
      case 'snack':
        return <Coffee className="w-4 h-4 text-orange-400" />;
      case 'work':
        return <Briefcase className="w-4 h-4 text-blue-400" />;
      case 'workout':
        return <Dumbbell className="w-4 h-4 text-purple-400" />;
      case 'winddown':
      case 'sleep':
        return <Moon className="w-4 h-4 text-indigo-400" />;
      default:
        return <Clock className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex flex-wrap items-center gap-2 font-manrope">
            <span>Daily Integrated Schedule</span>
            <span className="text-xs font-bold px-2 py-0.5 bg-[#a4ff78]/15 text-[#a4ff78] border border-[#a4ff78]/30 rounded-md font-mono">
              {routine.length} Scheduled Events
            </span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-light">
            Combines your personalised meals, scheduled workout, work blocks, hydration, and sleep into a seamless 24-hour timeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile && (
            <button
              onClick={async () => {
                setIsSyncingRoutine(true);
                try {
                  await regenerateAllPlans(profile);
                } finally {
                  setIsSyncingRoutine(false);
                }
              }}
              disabled={isSyncingRoutine}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold text-xs rounded-xl transition active:scale-95 font-manrope"
            >
              <RotateCcw className={`w-3.5 h-3.5 text-[#a4ff78] ${isSyncingRoutine ? 'animate-spin' : ''}`} />
              <span>{isSyncingRoutine ? 'Syncing...' : 'Sync with Profile'}</span>
            </button>
          )}
          <button
            onClick={() => setIsAddEventOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#a4ff78] hover:bg-[#8def5c] text-[#07100d] font-extrabold text-xs rounded-xl shadow-md shadow-[#a4ff78]/25 transition active:scale-95 font-manrope"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Event</span>
          </button>
        </div>
      </div>

      {/* Profile Schedule Strip */}
      {profile && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0a1511]/90 p-4 rounded-2xl border border-white/10 text-xs">
          <div>
            <span className="text-[10px] text-zinc-500 block font-mono uppercase">Wake / Sleep</span>
            <strong className="text-white tabular-nums">{profile.wakeTime} – {profile.sleepTime}</strong>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block font-mono uppercase">Workout Window</span>
            <strong className="text-[#a4ff78] capitalize tabular-nums">{profile.preferredWorkoutTime} ({profile.workoutDurationMinutes}m)</strong>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block font-mono uppercase">Fitness Goal</span>
            <strong className="text-white capitalize">{profile.goal.replace('_', ' ')}</strong>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block font-mono uppercase">Completed Today</span>
            <strong className="text-[#a4ff78] tabular-nums">{completedEvents.length} / {routine.length}</strong>
          </div>
        </div>
      )}

      {/* Routine Timeline */}
      <div className="bg-[#0a1511]/90 rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl space-y-6">
        <div className="relative pl-6 sm:pl-8 border-l-2 border-white/10 space-y-6">
          {routine.map((event) => {
            const isDone = completedEvents.includes(event.id);
            return (
              <div key={event.id} className="relative group">
                <div
                  onClick={() => toggleEventComplete(event.id)}
                  className={`absolute -left-[35px] sm:-left-[43px] top-1.5 w-7 h-7 rounded-xl flex items-center justify-center cursor-pointer transition border ${
                    isDone
                      ? 'bg-[#a4ff78] border-[#a4ff78] text-[#07100d] shadow-md shadow-[#a4ff78]/25 font-bold'
                      : 'bg-zinc-950 border-white/10 hover:border-[#a4ff78]/60 text-zinc-400'
                  }`}
                  title={isDone ? 'Completed' : 'Click to mark completed'}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : getEventIcon(event.type)}
                </div>

                {/* Event Card */}
                <div
                  className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isDone
                      ? 'bg-[#091410] border-[#a4ff78]/25 text-white'
                      : 'bg-black/50 border-white/10 hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 bg-[#a4ff78]/10 text-[#a4ff78] font-mono font-bold text-xs rounded-full border border-[#a4ff78]/20 tabular-nums">
                        {event.time}
                      </span>
                      <h4 className={`font-extrabold text-sm font-manrope ${isDone ? 'text-zinc-400 line-through' : 'text-white'}`}>
                        {event.title}
                      </h4>
                    </div>
                    <p className="text-xs text-zinc-400 pl-0.5 font-light">{event.description}</p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => setEditingEvent(event)}
                      className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition"
                      title="Edit event time or details"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleRemoveEvent(event.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 rounded-lg hover:bg-rose-950/40 transition"
                      title="Remove event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in text-white">
          <div className="w-full max-w-sm bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4 text-xs">
            <h3 className="font-extrabold text-base text-white font-manrope">Edit Schedule Event</h3>
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Time</label>
              <input
                type="time"
                value={editingEvent.time}
                onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
              />
            </div>
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Title</label>
              <input
                type="text"
                value={editingEvent.title}
                onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
              />
            </div>
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Description</label>
              <input
                type="text"
                value={editingEvent.description}
                onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 font-semibold text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-extrabold rounded-xl transition"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Event Modal */}
      {isAddEventOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in text-white">
          <div className="w-full max-w-sm bg-zinc-950 rounded-3xl p-6 shadow-2xl border border-white/10 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-white font-manrope">Add Routine Event</h3>
              <button onClick={() => setIsAddEventOpen(false)} className="p-1 text-zinc-400 hover:text-white">
                ✕
              </button>
            </div>
            <form onSubmit={handleAddEventSubmit} className="space-y-3">
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Event Time</label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Evening Walk / Electrolytes"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Category</label>
                <select
                  value={newType}
                  onChange={(e: any) => setNewType(e.target.value)}
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                >
                  <option value="meal">Meal</option>
                  <option value="snack">Snack / Hydration</option>
                  <option value="workout">Workout / Activity</option>
                  <option value="work">Work / Study Block</option>
                  <option value="winddown">Wind Down / Recovery</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Description (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 15 minute post-dinner walk"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#a4ff78]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddEventOpen(false)}
                  className="px-4 py-2 font-semibold text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] font-extrabold rounded-xl transition"
                >
                  Add Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
