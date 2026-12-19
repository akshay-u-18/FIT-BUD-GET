import React, { useState } from 'react';
import {
  Bell,
  Shield,
  Download,
  Trash2,
  CheckCircle2,
  Send,
  HelpCircle,
  Edit2,
  X,
  PlusCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { requestNotificationPermission } from '../utils/notifications';
import { NotificationSettings, UserProfile } from '../../server/db';
import { EditBudgetModal } from '../components/EditBudgetModal';
import { HealthInformationSection } from '../components/HealthInformationSection';

export const SettingsView: React.FC = () => {
  const {
    user,
    updateNotificationSettings,
    triggerTestNotification,
    setIsDisclaimerModalOpen,
    regenerateAllPlans,
    startNewProfileCreation,
    logout,
    currency,
  } = useApp();

  const [isEditBudgetOpen, setIsEditBudgetOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Profile Edit Form State
  const profile = user?.profile;
  const [editName, setEditName] = useState(user?.name || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editAge, setEditAge] = useState(profile?.age || 22);
  const [editHeightCm, setEditHeightCm] = useState(profile?.heightCm || 172);
  const [editWeightKg, setEditWeightKg] = useState(profile?.weightKg || 68);
  const [editGender, setEditGender] = useState(profile?.gender || 'male');
  const [editActivity, setEditActivity] = useState(profile?.activityLevel || 'moderately_active');
  const [editGoal, setEditGoal] = useState(profile?.goal || 'maintain_weight');
  const [editFoodPref, setEditFoodPref] = useState(profile?.foodPreference || 'vegetarian');
  const [editBudget, setEditBudget] = useState(profile?.budgetAmount || 150);
  const [editAllergies, setEditAllergies] = useState((profile?.allergies || []).join(', '));
  const [editEquipment, setEditEquipment] = useState(profile?.equipment || 'home_no_equipment');
  const [editExperience, setEditExperience] = useState(profile?.experience || 'beginner');
  const [editWorkoutDays, setEditWorkoutDays] = useState(profile?.workoutDaysPerWeek || 4);
  const [editPreferredWorkoutTime, setEditPreferredWorkoutTime] = useState(profile?.preferredWorkoutTime || 'evening');
  const [editWakeTime, setEditWakeTime] = useState(profile?.wakeTime || '07:00');
  const [editSleepTime, setEditSleepTime] = useState(profile?.sleepTime || '22:30');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');

  React.useEffect(() => {
    if (!user || !profile) return;
    setEditName(user.name || '');
    setEditEmail(user.email || '');
    setEditAge(profile.age || 22);
    setEditHeightCm(profile.heightCm || 172);
    setEditWeightKg(profile.weightKg || 68);
    setEditGender(profile.gender || 'prefer_not_to_say');
    setEditActivity(profile.activityLevel || 'moderately_active');
    setEditGoal(profile.goal || 'maintain_weight');
    setEditFoodPref(profile.foodPreference || 'vegetarian');
    setEditBudget(profile.budgetAmount || 150);
    setEditAllergies((profile.allergies || []).join(', '));
    setEditEquipment(profile.equipment || 'home_no_equipment');
    setEditExperience(profile.experience || 'beginner');
    setEditWorkoutDays(profile.workoutDaysPerWeek || 4);
    setEditPreferredWorkoutTime(profile.preferredWorkoutTime || 'evening');
    setEditWakeTime(profile.wakeTime || '07:00');
    setEditSleepTime(profile.sleepTime || '22:30');
  }, [user, profile]);

  const initialNotifs: NotificationSettings = user?.notificationSettings || {
    enabled: true,
    breakfastReminder: true,
    breakfastTime: '07:15',
    lunchReminder: true,
    lunchTime: '12:45',
    dinnerReminder: true,
    dinnerTime: '20:00',
    snackReminder: true,
    workoutReminder: true,
    workoutTime: '17:45',
    waterReminder: true,
    checkInReminder: true,
    checkInTime: '21:30',
    sleepReminder: true,
    sleepTime: '22:15',
    weeklyProgress: true,
  };

  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(initialNotifs);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied'
  );
  const [isExporting, setIsExporting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [dataStatusMsg, setDataStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleRequestPermission = async () => {
    const perm = await requestNotificationPermission();
    setBrowserPermission(perm);
    if (perm === 'granted') {
      triggerTestNotification('Notifications Enabled', 'You will receive reminders for meals, workouts & hydration.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsSavingProfile(true);
    try {
      const allergiesArr = editAllergies
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const updatedProfile: UserProfile = {
        ...profile,
        age: Math.max(10, Math.min(100, Number(editAge) || profile.age)),
        heightCm: Math.max(100, Math.min(240, Number(editHeightCm) || profile.heightCm)),
        weightKg: Math.max(25, Math.min(250, Number(editWeightKg) || profile.weightKg)),
        gender: editGender as any,
        activityLevel: editActivity as any,
        goal: editGoal as any,
        foodPreference: editFoodPref as any,
        budgetFrequency: 'daily',
        budgetAmount: Math.max(30, Number(editBudget) || profile.budgetAmount),
        allergies: allergiesArr,
        equipment: editEquipment as any,
        experience: editExperience as any,
        workoutDaysPerWeek: Math.max(2, Math.min(6, Number(editWorkoutDays) || 4)),
        preferredWorkoutTime: editPreferredWorkoutTime as any,
        wakeTime: editWakeTime || profile.wakeTime,
        sleepTime: editSleepTime || profile.sleepTime,
      };
      await regenerateAllPlans(updatedProfile, editName.trim(), editEmail.trim());
      setProfileSuccessMsg('Profile updated! Dashboard, Diet, Workout, Routine & Food recommendations have been recalculated.');
      setTimeout(() => {
        setProfileSuccessMsg('');
        setIsEditingProfile(false);
      }, 1400);
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveNotifications = async () => {
    await updateNotificationSettings(notifSettings);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleExportData = async () => {
    setIsExporting(true);
    setDataStatusMsg(null);
    try {
      const res = await fetch('/api/user/export', {
        method: 'POST',
        headers: { 'x-user-id': user?.id || 'demo-user-123' },
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();
      if (!res.ok || contentType.includes('text/html') || rawText.trim().startsWith('<')) {
        throw new Error('Could not export your data right now. Please try again.');
      }
      const data = JSON.parse(rawText);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FitBudget-Export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setDataStatusMsg({ type: 'success', text: 'Personal data JSON exported successfully.' });
    } catch (e: any) {
      console.error('Export failed:', e);
      setDataStatusMsg({ type: 'error', text: e?.message || 'Failed to export personal data.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmResetData = async () => {
    setIsResetting(true);
    setDataStatusMsg(null);
    try {
      if (user?.id) {
        const res = await fetch('/api/user/delete', {
          method: 'DELETE',
          headers: { 'x-user-id': user.id },
        });
        if (!res.ok) {
          throw new Error('Failed to reset account data. Please try again.');
        }
      }
      logout();
      setIsConfirmingReset(false);
    } catch (e: any) {
      console.error('Reset failed:', e);
      setDataStatusMsg({ type: 'error', text: e?.message || 'Failed to reset account data.' });
    } finally {
      setIsResetting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-medium text-white placeholder-[#C7E8D5]/65 focus:border-[#52E09C] focus:bg-[#041D15]/88 focus:outline-none transition';

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-12 text-[#E8F5EE]">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#6EE7B7]/20">
        <div className="space-y-1.5">
          <p className="kicker-label text-[#67E8F9]">
            Account &amp; Preferences
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] mt-1 leading-[1.08]">
            <span className="font-normal text-[#C7E8D5]">Profile &amp; </span>
            <span className="font-bold text-gradient-mint">Account Settings</span>
          </h1>
          <p className="text-sm text-[#E8F5EE] mt-1">
            Personalize your identity, body metrics, nutrition targets, reminders, and data controls.
          </p>
        </div>

        <button
          onClick={startNewProfileCreation}
          className="self-start sm:self-end px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Make New Profile</span>
        </button>
      </header>

      {/* Demo Profile Notice Banner */}
      {user?.isDemo && (
        <div className="p-5 bg-[#083022]/55 backdrop-blur-md border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="font-display text-sm font-bold text-[#A7F3D0]">
              Viewing the Sample Demo Profile
            </h4>
            <p className="text-xs text-[#C7E8D5]">
              Create your own personal profile with your exact age, weight, height, and custom food budget.
            </p>
          </div>
          <button
            onClick={startNewProfileCreation}
            className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create My Profile
          </button>
        </div>
      )}

      {/* Section 1: User Profile & Calculated Targets */}
      <section className="bg-[#052419]/58 backdrop-blur-md rounded-xl border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#6EE7B7]/18">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#15803D] border border-[#4ADE80]/30 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-bold text-white text-xl sm:text-2xl">
                  {user?.name || 'Athlete'}
                </h2>
                <span className="kicker-label text-[#67E8F9]">
                  · {user?.isDemo ? 'Demo Mode' : 'Personal Profile'}
                </span>
              </div>
              <p className="text-xs text-[#C7E8D5]">{user?.email || 'No email attached'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isEditingProfile ? (
              <button
                onClick={() => {
                  setEditName(user?.name || '');
                  setEditEmail(user?.email || '');
                  setEditAge(profile?.age || 22);
                  setEditHeightCm(profile?.heightCm || 172);
                  setEditWeightKg(profile?.weightKg || 68);
                  setEditGender(profile?.gender || 'prefer_not_to_say');
                  setEditActivity(profile?.activityLevel || 'moderately_active');
                  setEditGoal(profile?.goal || 'maintain_weight');
                  setEditFoodPref(profile?.foodPreference || 'vegetarian');
                  setEditBudget(profile?.budgetAmount || 150);
                  setEditAllergies((profile?.allergies || []).join(', '));
                  setEditEquipment(profile?.equipment || 'home_no_equipment');
                  setEditExperience(profile?.experience || 'beginner');
                  setEditWorkoutDays(profile?.workoutDaysPerWeek || 4);
                  setEditPreferredWorkoutTime(profile?.preferredWorkoutTime || 'evening');
                  setEditWakeTime(profile?.wakeTime || '07:00');
                  setEditSleepTime(profile?.sleepTime || '22:30');
                  setIsEditingProfile(true);
                }}
                className="px-3.5 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#ECFAF2] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                onClick={() => setIsEditingProfile(false)}
                className="px-3.5 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#A7D7BE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}

            <button
              onClick={startNewProfileCreation}
              className="px-3.5 py-2 bg-[#083022]/60 hover:bg-[#0C4430]/75 text-[#6EE7B7] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition whitespace-nowrap cursor-pointer"
            >
              Re-run Setup Wizard
            </button>
          </div>
        </div>

        {/* Inline Profile Editing Form */}
        {isEditingProfile ? (
          <form onSubmit={handleSaveProfile} className="space-y-5 bg-[#083022]/52 p-5 rounded-xl border border-[#6EE7B7]/22">
            <span className="text-xs font-semibold text-[#6EE7B7] block">
              Edit Your Profile Information
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Your Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Email Address</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Age (yrs)</label>
                  <input
                    type="number"
                    min="14"
                    max="100"
                    value={editAge}
                    onChange={(e) => setEditAge(parseInt(e.target.value, 10) || 20)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Gender</label>
                  <select
                    value={editGender}
                    onChange={(e: any) => setEditGender(e.target.value)}
                    className={inputClass}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Height (cm)</label>
                  <input
                    type="number"
                    min="100"
                    max="240"
                    value={editHeightCm}
                    onChange={(e) => setEditHeightCm(parseInt(e.target.value, 10) || 170)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="35"
                    max="250"
                    value={editWeightKg}
                    onChange={(e) => setEditWeightKg(parseFloat(e.target.value) || 65)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Daily Activity Level</label>
                <select
                  value={editActivity}
                  onChange={(e: any) => setEditActivity(e.target.value)}
                  className={inputClass}
                >
                  <option value="lightly_active">Low Activity (Desk work / light walks)</option>
                  <option value="moderately_active">Moderate Activity (3–5 workouts/wk)</option>
                  <option value="very_active">High Activity (6–7 intense workouts/wk)</option>
                  <option value="sedentary">Sedentary (Minimal exercise)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Primary Fitness Goal</label>
                <select
                  value={editGoal}
                  onChange={(e: any) => setEditGoal(e.target.value)}
                  className={inputClass}
                >
                  <option value="lose_weight">Weight Loss (Safe Calorie Deficit)</option>
                  <option value="maintain_weight">Maintain Weight</option>
                  <option value="gain_weight">Weight Gain / Muscle (Clean Surplus)</option>
                  <option value="improve_general_fitness">Improve General Fitness &amp; Energy</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Food Preference</label>
                <select
                  value={editFoodPref}
                  onChange={(e: any) => setEditFoodPref(e.target.value)}
                  className={inputClass}
                >
                  <option value="vegetarian">Vegetarian</option>
                  <option value="eggetarian">Eggetarian (Veg + Eggs)</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                  <option value="vegan">100% Vegan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">
                  Daily Food Budget ({currency}/day)
                </label>
                <input
                  type="number"
                  min="30"
                  max="10000"
                  value={editBudget}
                  onChange={(e) => setEditBudget(parseInt(e.target.value, 10) || 100)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">
                  Food Allergies &amp; Excluded Foods (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Milk, Peanuts, Gluten"
                  value={editAllergies}
                  onChange={(e) => setEditAllergies(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Workout Equipment</label>
                <select
                  value={editEquipment}
                  onChange={(e: any) => setEditEquipment(e.target.value)}
                  className={inputClass}
                >
                  <option value="home_no_equipment">Home / No Equipment</option>
                  <option value="dumbbells">Dumbbells</option>
                  <option value="resistance_bands">Resistance Bands</option>
                  <option value="full_gym">Full Commercial Gym</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Experience</label>
                  <select
                    value={editExperience}
                    onChange={(e: any) => setEditExperience(e.target.value)}
                    className={inputClass}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Workout Days/Wk</label>
                  <input
                    type="number"
                    min="2"
                    max="6"
                    value={editWorkoutDays}
                    onChange={(e) => setEditWorkoutDays(parseInt(e.target.value, 10) || 4)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Preferred Workout Time</label>
                <select
                  value={editPreferredWorkoutTime}
                  onChange={(e: any) => setEditPreferredWorkoutTime(e.target.value)}
                  className={inputClass}
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="night">Night</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Wake Time</label>
                  <input
                    type="time"
                    value={editWakeTime}
                    onChange={(e) => setEditWakeTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F2FBF6] mb-1">Sleep Time</label>
                  <input
                    type="time"
                    value={editSleepTime}
                    onChange={(e) => setEditSleepTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {profileSuccessMsg && (
              <div className="p-3 bg-[#0D4A35]/65 border border-[#4ADE80]/35 text-[#F2FBF6] rounded-lg text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#4ADE80]" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#A7D7BE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition disabled:opacity-60 cursor-pointer"
              >
                {isSavingProfile ? 'Saving...' : 'Save Profile & Recalculate All Plans'}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#6EE7B7]/18">
            <div className="pt-2 sm:pt-0 sm:pr-4">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Body Metrics</span>
              <span className="stat-value text-sm font-bold text-white mt-0.5 block">
                {profile?.age} yrs · {profile?.heightCm} cm · {profile?.weightKg} kg
              </span>
            </div>
            <div className="pt-2 sm:pt-0 sm:px-4">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Current Goal</span>
              <span className="font-display text-sm font-bold text-[#A7F3D0] mt-0.5 block capitalize">
                {profile?.goal?.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="pt-2 sm:pt-0 sm:px-4">
              <span className="text-[11px] font-medium text-[#C7E8D5] block">Diet Preference</span>
              <span className="font-display text-sm font-bold text-[#5EEAD4] mt-0.5 block capitalize">
                {profile?.foodPreference?.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="pt-2 sm:pt-0 sm:pl-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-medium text-[#C7E8D5] block">Daily Food Budget</span>
                <span className="stat-value text-base font-extrabold text-[#34D399] mt-0.5 block">
                  {currency}{profile?.budgetAmount}/day
                </span>
              </div>
              <button
                onClick={() => setIsEditBudgetOpen(true)}
                className="text-xs font-semibold text-[#5EEAD4] hover:underline underline-offset-2 text-left mt-1 cursor-pointer"
              >
                Change Budget
              </button>
            </div>
          </div>
        )}

        {/* Calculated Scientific Targets Strip */}
        <div className="pt-4 border-t border-[#6EE7B7]/18 space-y-3">
          <span className="kicker-label text-[#67E8F9] block">
            Current Estimated Scientific Targets
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#083022]/52 rounded-lg border border-[#6EE7B7]/20 p-4">
            <div>
              <span className="text-[11px] text-[#C7E8D5] block">BMI (Informational)</span>
              <span className="stat-value text-2xl sm:text-3xl font-extrabold text-white">
                {profile?.calculatedMetrics?.bmi || 22.5}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#C7E8D5] block">Resting BMR</span>
              <span className="stat-value text-2xl sm:text-3xl font-extrabold text-[#67E8F9]">
                {profile?.calculatedMetrics?.bmr || 1650} <span className="text-xs font-semibold">kcal</span>
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#C7E8D5] block">Daily Calorie Target</span>
              <span className="stat-value text-2xl sm:text-3xl font-extrabold text-[#BEF264]">
                {profile?.calculatedMetrics?.targetCalories || 2100} <span className="text-xs font-semibold text-[#C7E8D5]">kcal</span>
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#C7E8D5] block">Target Protein</span>
              <span className="stat-value text-2xl sm:text-3xl font-extrabold text-[#34D399]">
                {profile?.calculatedMetrics?.targetProteinGrams || 95}g <span className="text-xs font-semibold text-[#A7F3D0]">/day</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Health Information & Dietary Restrictions */}
      <HealthInformationSection isDemo={user?.isDemo} />

      {/* Section 3: Notifications & Daily Reminders */}
      <section className="bg-[#052419]/58 backdrop-blur-md rounded-xl border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#6EE7B7]/18">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#34D399]" />
              <h2 className="font-display font-bold text-white text-base">
                Notifications &amp; <span className="text-[#A7F3D0]">Daily Reminders</span>
              </h2>
            </div>
            <p className="text-xs text-[#C7E8D5] mt-0.5">
              Choose your alert times for meals, workouts, water, and evening check-ins.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {browserPermission !== 'granted' && (
              <button
                onClick={handleRequestPermission}
                className="px-3.5 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition whitespace-nowrap cursor-pointer"
              >
                Enable Browser Alerts
              </button>
            )}
            <button
              onClick={() => triggerTestNotification('Test Alert', 'This is a test notification from FitBudget.')}
              className="px-3 py-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#E8F5EE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span>Test Ping</span>
            </button>
          </div>
        </div>

        {/* Master Toggle */}
        <div className="flex items-center justify-between p-4 bg-[#083022]/52 rounded-lg border border-[#6EE7B7]/20">
          <div>
            <span className="font-display font-semibold text-white text-xs block">
              Enable Scheduled In-App &amp; Browser Reminders
            </span>
            <p className="text-[11px] text-[#C7E8D5] mt-0.5">Mutes all alarms when turned off.</p>
          </div>
          <input
            type="checkbox"
            checked={notifSettings.enabled}
            onChange={(e) => setNotifSettings({ ...notifSettings, enabled: e.target.checked })}
            className="w-4 h-4 accent-[#34D399] cursor-pointer"
          />
        </div>

        {/* Individual Reminder Controls */}
        <div className="divide-y divide-[#6EE7B7]/16 border border-[#6EE7B7]/20 rounded-lg overflow-hidden text-xs">
          {[
            { key: 'breakfastReminder', timeKey: 'breakfastTime', label: 'Breakfast Reminder', defaultTime: '07:15' },
            { key: 'lunchReminder', timeKey: 'lunchTime', label: 'Lunch Reminder', defaultTime: '12:45' },
            { key: 'dinnerReminder', timeKey: 'dinnerTime', label: 'Dinner Reminder', defaultTime: '20:00' },
            { key: 'workoutReminder', timeKey: 'workoutTime', label: 'Workout Session Reminder', defaultTime: '17:45' },
            { key: 'checkInReminder', timeKey: 'checkInTime', label: 'Daily Check-in Reminder', defaultTime: '21:30' },
            { key: 'sleepReminder', timeKey: 'sleepTime', label: 'Sleep & Wind-Down Reminder', defaultTime: '22:15' },
          ].map((item) => (
            <div
              key={item.key}
              className="px-4 py-3 bg-[#041D15]/48 hover:bg-[#083022]/55 flex items-center justify-between gap-4 transition"
            >
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(notifSettings as any)[item.key]}
                  onChange={(e) =>
                    setNotifSettings({ ...notifSettings, [item.key]: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#34D399] cursor-pointer"
                />
                <span className="font-semibold text-[#E8F5EE]">{item.label}</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#C7E8D5] hidden sm:inline">Scheduled Time:</span>
                <input
                  type="time"
                  value={(notifSettings as any)[item.timeKey] || item.defaultTime}
                  onChange={(e) =>
                    setNotifSettings({ ...notifSettings, [item.timeKey]: e.target.value })
                  }
                  className="px-2.5 py-1 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-semibold tabular-nums text-[#A7F3D0] focus:outline-none focus:border-[#52E09C]"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={handleSaveNotifications}
            className="px-5 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white shadow-[0_4px_14px_rgba(2,18,12,0.3)] font-semibold text-xs rounded-lg transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saveSuccess ? 'Saved Successfully!' : 'Save Notification Preferences'}</span>
          </button>
        </div>
      </section>

      {/* Section 4: Privacy, Export & Data Control */}
      <section className="bg-[#052419]/58 backdrop-blur-md rounded-xl border border-[#6EE7B7]/22 shadow-[0_12px_32px_rgba(2,14,10,0.34)] p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 font-display text-white font-bold text-base">
          <Shield className="w-4 h-4 text-[#5EEAD4]" />
          <span>Privacy &amp; <span className="text-[#A7F3D0]">Personal Data Controls</span></span>
        </div>
        <p className="text-xs text-[#C7E8D5] leading-relaxed">
          FitBudget gives you complete control over your wellness data. Download all logged check-ins, custom prices, and meal plans in JSON format anytime, or permanently clear your account data.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            onClick={handleExportData}
            disabled={isExporting}
            className="px-4 py-2.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#E8F5EE] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#5EEAD4]" />
            <span>{isExporting ? 'Preparing Export...' : 'Export My Personal Data (JSON)'}</span>
          </button>

          <button
            onClick={() => setIsDisclaimerModalOpen(true)}
            className="px-4 py-2.5 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#34D399] font-semibold text-xs rounded-lg border border-[#6EE7B7]/28 transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#5EEAD4]" />
            <span>View Medical &amp; Wellness Disclaimer</span>
          </button>

          {!isConfirmingReset ? (
            <button
              onClick={() => {
                setDataStatusMsg(null);
                setIsConfirmingReset(true);
              }}
              className="px-4 py-2.5 bg-rose-950/60 hover:bg-rose-950/80 text-rose-200 font-semibold text-xs rounded-lg border border-rose-400/35 transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-rose-300" />
              <span>Reset &amp; Start New Profile</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 bg-rose-950/65 border border-rose-400/35 rounded-lg">
              <span className="text-xs font-semibold text-rose-200">Erase profile &amp; restart setup?</span>
              <button
                onClick={handleConfirmResetData}
                disabled={isResetting}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold text-xs rounded-md transition cursor-pointer"
              >
                {isResetting ? 'Resetting...' : 'Confirm Reset'}
              </button>
              <button
                onClick={() => setIsConfirmingReset(false)}
                disabled={isResetting}
                className="px-3 py-1 bg-[#083324]/60 hover:bg-[#0C4430]/75 text-[#DCF2E7] font-semibold text-xs rounded-md border border-[#6EE7B7]/25 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {dataStatusMsg && (
          <div
            className={`p-3 rounded-lg text-xs font-medium border ${
              dataStatusMsg.type === 'success'
                ? 'bg-[#0D4A35]/65 border-[#4ADE80]/35 text-[#F2FBF6]'
                : 'bg-rose-950/60 border-rose-400/35 text-rose-200'
            }`}
          >
            {dataStatusMsg.text}
          </div>
        )}
      </section>

      {/* Edit Budget Modal */}
      <EditBudgetModal isOpen={isEditBudgetOpen} onClose={() => setIsEditBudgetOpen(false)} />
    </div>
  );
};
