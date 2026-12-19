import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Edit2,
  Plus,
  Trash2,
  Sun,
  Coffee,
  Briefcase,
  Utensils,
  Dumbbell,
  Moon,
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
        return <Sun className="w-4 h-4 text-amber-300" />;
      case 'meal':
        return <Utensils className="w-4 h-4 text-[#6EE7B7]" />;
      case 'snack':
        return <Coffee className="w-4 h-4 text-[#5EEAD4]" />;
      case 'work':
        return <Briefcase className="w-4 h-4 text-[#A7D7BE]" />;
      case 'workout':
        return <Dumbbell className="w-4 h-4 text-[#6EE7B7]" />;
      case 'winddown':
      case 'sleep':
        return <Moon className="w-4 h-4 text-[#A7D7BE]" />;
      default:
        return <Clock className="w-4 h-4 text-[#A7D7BE]" />;
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in text-[#E8F5EE]">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#6EE7B7]/20">
        <div className="space-y-2">
          <p className="kicker-label text-[#67E8F9] tabular-nums">
            24-Hour Daily Schedule · <span className="text-[#BEF264]">{routine.length}</span> Scheduled Blocks
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.08]">
            <span className="font-normal text-[#C7E8D5]">Daily </span>
            <span className="font-bold text-gradient-aqua">Integrated</span>
            <span className="font-bold text-white"> Routine</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#E8F5EE]">
            Synchronizes your meals, training window, work blocks, and sleep schedule.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {profile && (
            <button
              type="button"
              onClick={async () => {
                setIsSyncingRoutine(true);
                try {
                  await regenerateAllPlans(profile);
                } finally {
                  setIsSyncingRoutine(false);
                }
              }}
              disabled={isSyncingRoutine}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] border border-[#6EE7B7]/28 font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shadow-[0_2px_10px_rgba(2,18,12,0.25)]"
            >
              <RotateCcw
                className={`w-3.5 h-3.5 text-[#34D399] ${isSyncingRoutine ? 'animate-spin' : ''}`}
              />
              <span>{isSyncingRoutine ? 'Syncing...' : 'Sync with Profile'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsAddEventOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Event</span>
          </button>
        </div>
      </div>

      {/* Unboxed Profile Schedule Strip */}
      {profile && (
        <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18 text-xs">
          <div className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Wake &amp; Sleep</span>
            <strong className="stat-value text-base sm:text-lg font-extrabold text-white block">
              {profile.wakeTime} – {profile.sleepTime}
            </strong>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Workout Window</span>
            <strong className="stat-value text-base sm:text-lg font-extrabold text-[#34D399] capitalize block">
              {profile.preferredWorkoutTime} ({profile.workoutDurationMinutes}m)
            </strong>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Fitness Goal</span>
            <strong className="stat-value text-base sm:text-lg font-extrabold text-[#BEF264] capitalize block">
              {profile.goal.replace('_', ' ')}
            </strong>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-[#C7E8D5] block">Completed Today</span>
            <strong className="stat-value text-base sm:text-lg font-extrabold text-[#67E8F9] block">
              {completedEvents.length} / {routine.length}
            </strong>
          </div>
        </div>
      )}

      {/* Chronological Editorial Timeline Table */}
      <div className="bg-[#052419]/58 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl divide-y divide-[#6EE7B7]/16 overflow-hidden">
        {routine.map((event) => {
          const isDone = completedEvents.includes(event.id);
          return (
            <div
              key={event.id}
              className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                isDone ? 'bg-[#083022]/52' : 'hover:bg-[#083022]/35'
              }`}
            >
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleEventComplete(event.id)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition cursor-pointer ${
                    isDone
                      ? 'bg-[#15803D] border-[#4ADE80]/40 text-white'
                      : 'bg-[#041D15]/55 border-[#6EE7B7]/28 hover:border-[#4ADE80]'
                  }`}
                  title={isDone ? 'Completed' : 'Mark completed'}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : getEventIcon(event.type)}
                </button>

                <span className="stat-value font-extrabold text-xs sm:text-sm text-[#67E8F9] w-14 shrink-0">
                  {event.time}
                </span>

                <div className="min-w-0">
                  <h4
                    className={`font-display font-semibold text-sm ${
                      isDone ? 'text-[#C7E8D5] line-through' : 'text-white'
                    }`}
                  >
                    {event.title}
                  </h4>
                  <p className="text-xs text-[#C7E8D5]">{event.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingEvent(event)}
                  className="p-1.5 text-[#C7E8D5] hover:text-white rounded-lg hover:bg-[#083022]/65 transition cursor-pointer"
                  title="Edit event"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveEvent(event.id)}
                  className="p-1.5 text-[#C7E8D5] hover:text-rose-300 rounded-lg hover:bg-rose-950/60 transition cursor-pointer"
                  title="Remove event"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4 text-xs">
            <h3 className="font-display font-bold text-base text-white">Edit Schedule Event</h3>
            <div>
              <label className="block font-semibold text-[#A7F3D0] mb-1">Time</label>
              <input
                type="time"
                value={editingEvent.time}
                onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold text-white tabular-nums focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#A7F3D0] mb-1">Title</label>
              <input
                type="text"
                value={editingEvent.title}
                onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold text-white focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#A7F3D0] mb-1">Description</label>
              <input
                type="text"
                value={editingEvent.description}
                onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#E8F5EE] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#6EE7B7]/18">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 font-semibold text-[#C7E8D5] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold rounded-lg transition cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Event Modal */}
      {isAddEventOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-[#052218]/88 backdrop-blur-xl rounded-2xl p-6 shadow-[0_20px_50px_rgba(2,12,8,0.45)] border border-[#6EE7B7]/25 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#6EE7B7]/18">
              <h3 className="font-display font-bold text-base text-white">Add Routine Event</h3>
              <button
                type="button"
                onClick={() => setIsAddEventOpen(false)}
                className="p-1 text-[#C7E8D5] hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddEventSubmit} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1">Event Time</label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold text-white tabular-nums focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Evening Walk / Electrolytes"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg font-semibold text-white placeholder-[#C7E8D5]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1">Category</label>
                <select
                  value={newType}
                  onChange={(e: any) => setNewType(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#E8F5EE] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                >
                  <option value="meal">Meal</option>
                  <option value="snack">Snack / Hydration</option>
                  <option value="workout">Workout / Activity</option>
                  <option value="work">Work / Study Block</option>
                  <option value="winddown">Wind Down / Recovery</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#A7F3D0] mb-1">
                  Description (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 15 minute post-dinner walk"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-[#E8F5EE] placeholder-[#C7E8D5]/65 focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#6EE7B7]/18">
                <button
                  type="button"
                  onClick={() => setIsAddEventOpen(false)}
                  className="px-4 py-2 font-semibold text-[#C7E8D5] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold rounded-lg transition cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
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
