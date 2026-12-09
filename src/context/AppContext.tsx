import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserProfile, UserPlan, DailyLog, NotificationSettings } from '../../server/db';
import { INITIAL_FOOD_DATABASE, FoodItem } from '../data/foodDatabase';
import { calculatePersonalizedPlan } from '../utils/calculations';
import { generatePersonalizedDiet } from '../utils/dietGenerator';
import { generatePersonalizedWorkout } from '../utils/workoutGenerator';
import { generateDailyRoutine } from '../utils/routineGenerator';
import { checkScheduledReminders, sendNotification, InAppNotification } from '../utils/notifications';

interface AppContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  activeTab: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings';
  setActiveTab: (tab: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings') => void;
  // Auth & demo
  loginWithEmail: (email: string) => Promise<void>;
  registerUser: (name: string, email: string) => Promise<void>;
  loadDemoUser: () => Promise<void>;
  logout: () => void;
  // Profile & Plan
  updateProfile: (profile: UserProfile) => Promise<void>;
  updateAccount: (name: string, email?: string) => Promise<void>;
  updatePlan: (plan: Partial<UserPlan>) => Promise<void>;
  regenerateAllPlans: (profile: UserProfile, userName?: string, userEmail?: string) => Promise<void>;
  startNewProfileCreation: () => void;
  welcomeMessage: string | null;
  dismissWelcomeMessage: () => void;
  // Daily Logs & Check-in
  todayLog: DailyLog;
  saveTodayLog: (logUpdate: Partial<DailyLog>) => Promise<void>;
  refreshLogs: () => Promise<void>;
  // Custom Food Prices
  updateFoodPrice: (foodId: string, price: number) => Promise<void>;
  // Notifications
  notifications: InAppNotification[];
  unreadNotifsCount: number;
  markNotifsRead: () => void;
  updateNotificationSettings: (settings: NotificationSettings) => Promise<void>;
  triggerTestNotification: (title: string, body: string) => void;
  // UI Modals
  isCheckInModalOpen: boolean;
  setIsCheckInModalOpen: (open: boolean) => void;
  isDisclaimerModalOpen: boolean;
  setIsDisclaimerModalOpen: (open: boolean) => void;
  isOnboardingOpen: boolean;
  setIsOnboardingOpen: (open: boolean) => void;
  isAnalyzeFoodModalOpen: boolean;
  setIsAnalyzeFoodModalOpen: (open: boolean) => void;
  isSlidesModalOpen: boolean;
  setIsSlidesModalOpen: (open: boolean) => void;
  currency: string;
  initialBudget: { amount: number; frequency: 'daily' | 'weekly' | 'monthly' };
  setInitialBudget: (budget: { amount: number; frequency: 'daily' | 'weekly' | 'monthly' }) => void;
  startNewPlanWithBudget: (amount: number, frequency: 'daily' | 'weekly' | 'monthly') => void;
  // Workout-Diet Integration
  setTodayWorkoutActivity: (
    status: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' | boolean,
    workoutType?: string,
    workoutDuration?: number,
    shouldRegenerateDiet?: boolean
  ) => Promise<void>;
  regenerateDietOnly: (
    status: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' | boolean,
    workoutType?: string,
    workoutDuration?: number
  ) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const TOKEN_KEY = 'fitbudget_token';

async function safeParseJson<T = any>(res: Response): Promise<T | null> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();
  if (!rawText || !rawText.trim()) return null;
  if (
    contentType.includes('text/html') ||
    rawText.trim().startsWith('<') ||
    rawText.toLowerCase().includes('<!doctype')
  ) {
    throw new Error('Server returned an unexpected HTML response.');
  }
  return JSON.parse(rawText) as T;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTabState, setActiveTabState] = useState<'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings'>('home');
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [alreadyTriggeredReminders] = useState<Set<string>>(new Set());
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(null);

  const setActiveTab = (tab: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings') => {
    if (!user || !user.profile) {
      setActiveTabState('home');
      return;
    }
    setActiveTabState(tab);
  };
  const activeTab = !user || !user.profile ? 'home' : activeTabState;
  const dismissWelcomeMessage = () => setWelcomeMessage(null);

  // Modals
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [isDisclaimerModalOpen, setIsDisclaimerModalOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isAnalyzeFoodModalOpen, setIsAnalyzeFoodModalOpen] = useState(false);
  const [isSlidesModalOpen, setIsSlidesModalOpen] = useState(false);
  const [initialBudget, setInitialBudget] = useState<{ amount: number; frequency: 'daily' | 'weekly' | 'monthly' }>({
    amount: 150,
    frequency: 'daily',
  });

  const startNewPlanWithBudget = (amount: number, frequency: 'daily' | 'weekly' | 'monthly') => {
    setInitialBudget({ amount, frequency });
    setIsOnboardingOpen(true);
  };

  const currency = user?.profile?.currency || '₹';

  // Load current user profile from server (never bypass setup with demo user)
  const loadUserData = async (activeId?: string) => {
    const id = activeId || token;
    if (!id) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch('/api/auth/me', {
        headers: { 'x-user-id': id },
      });
      if (res.ok) {
        const data = await safeParseJson<{ user: User }>(res);
        if (data?.user) {
          setUser(data.user);
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      } else {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.warn('Failed to load user from backend:', err);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const didInitRef = React.useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    loadUserData();
  }, []);

  // Periodic notification checker (every 30 seconds)
  useEffect(() => {
    if (!user?.notificationSettings) return;

    const interval = setInterval(() => {
      checkScheduledReminders(
        user.notificationSettings,
        alreadyTriggeredReminders,
        (newNotif) => {
          setNotifications((prev) => [newNotif, ...prev]);
        }
      );
    }, 30000);

    return () => clearInterval(interval);
  }, [user?.notificationSettings]);

  const loginWithEmail = async (email: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await safeParseJson<{ token?: string; user?: User; error?: string }>(res);
    if (!res.ok || !data?.token || !data?.user) {
      throw new Error(data?.error || 'No profile found with that email.');
    }
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setIsOnboardingOpen(false);
    if (data.user.profile) {
      setWelcomeMessage(`Welcome back, ${data.user.name}! Your personalised fitness plan is loaded.`);
      setActiveTabState('home');
    }
  };

  const registerUser = async (name: string, email: string) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      });
      if (res.ok) {
        const data = await safeParseJson<{ token: string; user: User }>(res);
        if (data?.token && data?.user) {
          localStorage.setItem(TOKEN_KEY, data.token);
          setToken(data.token);
          setUser(data.user);
          setIsOnboardingOpen(true);
        }
      }
    } catch (err) {
      console.error('Registration failed:', err);
    }
  };

  const loadDemoUser = async () => {
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      if (res.ok) {
        const data = await safeParseJson<{ token: string; user: User }>(res);
        if (data?.token && data?.user) {
          localStorage.setItem(TOKEN_KEY, data.token);
          setToken(data.token);
          setUser(data.user);
        }
      }
    } catch (e) {
      console.error('Failed to load demo user:', e);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setWelcomeMessage(null);
    setActiveTabState('home');
  };

  const updateAccount = async (name: string, email?: string) => {
    if (!user) return;
    try {
      const res = await fetch('/api/user/account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ name, email }),
      });
      if (res.ok) {
        const data = await safeParseJson<{ user: User }>(res);
        if (data?.user) {
          setUser(data.user);
        }
      }
    } catch (err) {
      console.error('Failed to update account info:', err);
    }
  };

  const startNewProfileCreation = () => {
    setIsOnboardingOpen(true);
  };

  const updateProfile = async (profile: UserProfile, targetUserId?: string) => {
    const id = targetUserId || user?.id;
    if (!id) return;
    const res = await fetch('/api/user/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': id,
      },
      body: JSON.stringify({ profile }),
    });
    if (!res.ok) {
      throw new Error('Failed to save profile');
    }
    setUser((prev) => (prev ? { ...prev, profile } : prev));
  };

  const updatePlan = async (planUpdate: Partial<UserPlan>, targetUserId?: string) => {
    const id = targetUserId || user?.id;
    if (!id) return;
    const mergedPlan: UserPlan = {
      ...(user?.plan || { meals: [], workoutSplit: [], dailyRoutine: [] }),
      ...planUpdate,
      updatedAt: new Date().toISOString(),
    };
    const res = await fetch('/api/user/plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': id,
      },
      body: JSON.stringify(mergedPlan),
    });
    if (!res.ok) {
      throw new Error('Failed to save plan');
    }
    setUser((prev) => (prev ? { ...prev, plan: mergedPlan } : prev));
  };

  const regenerateAllPlans = async (profile: UserProfile, userName?: string, userEmail?: string) => {
    const wasProfileConfigured = Boolean(user?.profile);
    let activeUser = user;
    let activeId = activeUser?.id;

    // If user has no account yet or is creating a fresh profile, register them!
    if (!activeUser || !activeId) {
      const chosenName = userName?.trim() || 'My Profile';
      const chosenEmail = userEmail?.trim() || `athlete_${Date.now()}@fitbudget.app`;
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: chosenName, email: chosenEmail }),
      });
      if (regRes.ok) {
        const regData = await safeParseJson<{ token: string; user: User }>(regRes);
        if (regData?.token && regData?.user) {
          localStorage.setItem(TOKEN_KEY, regData.token);
          setToken(regData.token);
          activeUser = regData.user;
          activeId = regData.token;
          setUser(regData.user);
        }
      } else {
        // If exists, login with email
        const logRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: chosenEmail }),
        });
        if (logRes.ok) {
          const logData = await safeParseJson<{ token: string; user: User }>(logRes);
          if (logData?.token && logData?.user) {
            localStorage.setItem(TOKEN_KEY, logData.token);
            setToken(logData.token);
            activeUser = logData.user;
            activeId = logData.token;
            setUser(logData.user);
          }
        }
      }
    } else if (
      (userName && userName.trim() && activeUser.name !== userName.trim()) ||
      (userEmail && userEmail.trim() && activeUser.email !== userEmail.trim())
    ) {
      await updateAccount(userName?.trim() || activeUser.name, userEmail?.trim());
      activeUser = {
        ...activeUser,
        name: userName?.trim() || activeUser.name,
        email: userEmail?.trim() || activeUser.email,
      };
    }

    if (!activeId || !activeUser) {
      throw new Error('Could not initialize user profile session.');
    }

    const calc = calculatePersonalizedPlan({
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      gender: profile.gender,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
      budgetFrequency: profile.budgetFrequency,
      budgetAmount: profile.budgetAmount,
      healthInfo: profile.healthInfo,
    });

    const enrichedProfile: UserProfile = {
      ...profile,
      calculatedMetrics: {
        bmi: calc.bmi,
        bmiCategory: calc.bmiCategory,
        bmr: calc.bmr,
        tdee: calc.tdee,
        targetCalories: calc.targetCalories,
        targetProteinGrams: calc.targetProteinGrams,
        targetCarbsGrams: calc.targetCarbsGrams,
        targetFatGrams: calc.targetFatGrams,
        targetDailyBudget: calc.dailyBudget,
        medicalSafetyNotice: calc.medicalSafetyNotice,
      },
    };

    const newMeals = generatePersonalizedDiet({
      targetCalories: calc.targetCalories,
      targetProtein: calc.targetProteinGrams,
      foodPreference: profile.foodPreference,
      allergies: profile.allergies,
      healthInfo: profile.healthInfo,
      dailyBudget: calc.dailyBudget,
      customPrices: activeUser?.customPrices,
      goal: profile.goal,
    });

    const newWorkoutSplit = generatePersonalizedWorkout({
      goal: profile.goal,
      activityLevel: profile.activityLevel,
      experience: profile.experience,
      equipment: profile.equipment,
      workoutDaysPerWeek: profile.workoutDaysPerWeek,
      availableMinutes: profile.workoutDurationMinutes,
    });

    const newDailyRoutine = generateDailyRoutine({
      wakeTime: profile.wakeTime,
      sleepTime: profile.sleepTime,
      workStartTime: profile.workStartTime,
      workEndTime: profile.workEndTime,
      preferredWorkoutTime: profile.preferredWorkoutTime,
      workoutDurationMinutes: profile.workoutDurationMinutes,
      goal: profile.goal,
      activityLevel: profile.activityLevel,
      meals: newMeals,
      workoutSplit: newWorkoutSplit,
    });

    const newPlan: UserPlan = {
      meals: newMeals,
      workoutSplit: newWorkoutSplit,
      dailyRoutine: newDailyRoutine,
      updatedAt: new Date().toISOString(),
      isCustomized: false,
    };

    // Save profile and plan to backend
    await updateProfile(enrichedProfile, activeId);
    await updatePlan(newPlan, activeId);

    const finalName = userName?.trim() || activeUser.name;
    // Refresh state atomically
    setUser((prev) => {
      const base = prev || activeUser!;
      return {
        ...base,
        name: finalName,
        email: userEmail?.trim() || base.email,
        profile: enrichedProfile,
        plan: newPlan,
      };
    });

    if (!wasProfileConfigured) {
      const msg = `Welcome, ${finalName}! Your personalised plan is ready (${calc.targetCalories} kcal/day · ${calc.targetProteinGrams}g protein · within ${profile.currency || '₹'}${calc.dailyBudget}/day).`;
      setWelcomeMessage(msg);
      const welcomeNotif = sendNotification('Personalised Plan Created!', msg, '🎉');
      setNotifications((prev) => [welcomeNotif, ...prev]);
      setActiveTabState('home');
    }
  };

  const regenerateDietOnly = async (
    status: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' | boolean,
    workoutType?: string,
    workoutDuration?: number
  ) => {
    if (!user || !user.profile) return;
    const profile = user.profile;

    const normalizedStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' =
      typeof status === 'string'
        ? status
        : status
        ? 'workout_day'
        : 'rest_day';

    const isWorkoutDay = normalizedStatus === 'workout_day';

    const calc = calculatePersonalizedPlan({
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      gender: profile.gender,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
      budgetFrequency: profile.budgetFrequency,
      budgetAmount: profile.budgetAmount,
      workoutStatus: normalizedStatus,
      isWorkoutDay,
      workoutDurationMinutes: workoutDuration ?? profile.workoutDurationMinutes,
      workoutType,
      healthInfo: profile.healthInfo,
    });

    const enrichedProfile: UserProfile = {
      ...profile,
      calculatedMetrics: {
        bmi: calc.bmi,
        bmiCategory: calc.bmiCategory,
        bmr: calc.bmr,
        tdee: calc.tdee,
        targetCalories: calc.targetCalories,
        targetProteinGrams: calc.targetProteinGrams,
        targetCarbsGrams: calc.targetCarbsGrams,
        targetFatGrams: calc.targetFatGrams,
        targetDailyBudget: calc.dailyBudget,
        medicalSafetyNotice: calc.medicalSafetyNotice,
      },
    };

    const newMeals = generatePersonalizedDiet({
      targetCalories: calc.targetCalories,
      targetProtein: calc.targetProteinGrams,
      foodPreference: profile.foodPreference,
      allergies: profile.allergies,
      healthInfo: profile.healthInfo,
      dailyBudget: calc.dailyBudget,
      customPrices: user.customPrices,
      workoutStatus: normalizedStatus,
      isWorkoutDay,
      workoutType,
      workoutDuration,
      goal: profile.goal,
    });

    const updatedPlan: UserPlan = {
      ...(user.plan || { workoutSplit: [], dailyRoutine: [] }),
      meals: newMeals,
      updatedAt: new Date().toISOString(),
      isCustomized: false,
    };

    await updateProfile(enrichedProfile);
    await updatePlan(updatedPlan);
  };

  const setTodayWorkoutActivity = async (
    status: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' | boolean,
    workoutType?: string,
    workoutDuration?: number,
    shouldRegenerateDiet: boolean = false
  ) => {
    if (!user) return;

    const normalizedStatus: 'workout_day' | 'rest_day' | 'light_activity' | 'unsure' | 'missed_workout' =
      typeof status === 'string'
        ? status
        : status
        ? 'workout_day'
        : 'rest_day';

    const isWorkoutDay = normalizedStatus === 'workout_day';

    await saveTodayLog({
      workoutStatus: normalizedStatus,
      isWorkoutDay,
      workoutType:
        workoutType ||
        (isWorkoutDay
          ? 'Scheduled Workout'
          : normalizedStatus === 'light_activity'
          ? 'Light Activity Session'
          : normalizedStatus === 'unsure'
          ? 'Unsure / Flexible Day'
          : normalizedStatus === 'missed_workout'
          ? 'Missed Workout'
          : 'Rest & Recovery'),
      workoutDuration:
        workoutDuration ??
        (isWorkoutDay
          ? user.profile?.workoutDurationMinutes || 45
          : normalizedStatus === 'light_activity'
          ? 20
          : 0),
    });

    if (shouldRegenerateDiet) {
      await regenerateDietOnly(normalizedStatus, workoutType, workoutDuration);
    } else if (user.profile) {
      const calc = calculatePersonalizedPlan({
        age: user.profile.age,
        heightCm: user.profile.heightCm,
        weightKg: user.profile.weightKg,
        gender: user.profile.gender,
        activityLevel: user.profile.activityLevel,
        goal: user.profile.goal,
        budgetFrequency: user.profile.budgetFrequency,
        budgetAmount: user.profile.budgetAmount,
        workoutStatus: normalizedStatus,
        isWorkoutDay,
        workoutDurationMinutes: workoutDuration ?? user.profile.workoutDurationMinutes,
        workoutType,
        healthInfo: user.profile.healthInfo,
      });

      const enrichedProfile: UserProfile = {
        ...user.profile,
        calculatedMetrics: {
          ...user.profile.calculatedMetrics!,
          bmi: calc.bmi,
          bmiCategory: calc.bmiCategory,
          bmr: calc.bmr,
          tdee: calc.tdee,
          targetCalories: calc.targetCalories,
          targetProteinGrams: calc.targetProteinGrams,
          targetCarbsGrams: calc.targetCarbsGrams,
          targetFatGrams: calc.targetFatGrams,
          targetDailyBudget: calc.dailyBudget,
          medicalSafetyNotice: calc.medicalSafetyNotice,
        },
      };
      await updateProfile(enrichedProfile);
    }
  };

  // Helper for today's date 'YYYY-MM-DD'
  const todayStr = new Date().toISOString().split('T')[0];

  const todayLog: DailyLog = user?.logs?.find((l) => l.date === todayStr) || {
    date: todayStr,
    weightKg: user?.profile?.weightKg || 65,
    energyLevel: 4,
    mealsCompleted: [],
    workoutCompleted: false,
    waterIntakeMl: 0,
    sleepHours: 7.5,
    caloriesConsumed: 0,
    proteinConsumed: 0,
    foodSpent: 0,
    notes: '',
  };

  const saveTodayLog = async (logUpdate: Partial<DailyLog>) => {
    if (!user) return;
    const merged: DailyLog = {
      ...todayLog,
      ...logUpdate,
      date: todayStr,
    };

    const res = await fetch('/api/user/logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': user.id,
      },
      body: JSON.stringify({ log: merged }),
    });

    if (res.ok) {
      const data = await safeParseJson<{ logs: DailyLog[] }>(res);
      if (data?.logs) {
        setUser((prev) => (prev ? { ...prev, logs: data.logs } : prev));
      }
    }
  };

  const refreshLogs = async () => {
    if (!user) return;
    const res = await fetch('/api/user/logs', {
      headers: { 'x-user-id': user.id },
    });
    if (res.ok) {
      const data = await safeParseJson<{ logs: DailyLog[] }>(res);
      if (data?.logs) {
        setUser((prev) => (prev ? { ...prev, logs: data.logs } : prev));
      }
    }
  };

  const updateFoodPrice = async (foodId: string, price: number) => {
    if (!user) return;
    const res = await fetch('/api/user/custom-prices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': user.id,
      },
      body: JSON.stringify({ foodId, price }),
    });
    if (res.ok) {
      const data = await safeParseJson<{ customPrices: Record<string, number> }>(res);
      const updatedCustomPrices = data?.customPrices || user.customPrices || {};

      // Synchronize with existing meal plan if the food is present
      if (user.plan?.meals) {
        let hasFood = false;
        const updatedMeals = user.plan.meals.map((meal) => {
          let mealChanged = false;
          const updatedItems = meal.items.map((item) => {
            if (item.foodId === foodId) {
              mealChanged = true;
              hasFood = true;
              return {
                ...item,
                cost: Math.round(price * item.quantity),
              };
            }
            return item;
          });

          if (!mealChanged) return meal;
          return {
            ...meal,
            items: updatedItems,
            totalCost: updatedItems.reduce((acc, i) => acc + i.cost, 0),
          };
        });

        if (hasFood) {
          const updatedPlan: UserPlan = {
            ...user.plan,
            meals: updatedMeals,
            updatedAt: new Date().toISOString(),
          };
          await fetch('/api/user/plan', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-id': user.id,
            },
            body: JSON.stringify(updatedPlan),
          });
          setUser((prev) =>
            prev
              ? {
                  ...prev,
                  customPrices: updatedCustomPrices,
                  plan: updatedPlan,
                }
              : prev
          );
          return;
        }
      }

      setUser((prev) => (prev ? { ...prev, customPrices: updatedCustomPrices } : prev));
    }
  };

  const updateNotificationSettings = async (settings: NotificationSettings) => {
    if (!user) return;
    const res = await fetch('/api/user/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': user.id,
      },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) {
      setUser((prev) => (prev ? { ...prev, notificationSettings: settings } : prev));
    }
  };

  const triggerTestNotification = (title: string, body: string) => {
    const notif = sendNotification(title, body, '🔔');
    setNotifications((prev) => [notif, ...prev]);
  };

  const markNotifsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        isLoading,
        activeTab,
        setActiveTab,
        loginWithEmail,
        registerUser,
        loadDemoUser,
        logout,
        updateProfile,
        updatePlan,
        regenerateAllPlans,
        todayLog,
        saveTodayLog,
        refreshLogs,
        updateFoodPrice,
        notifications,
        unreadNotifsCount,
        markNotifsRead,
        updateNotificationSettings,
        triggerTestNotification,
        isCheckInModalOpen,
        setIsCheckInModalOpen,
        isDisclaimerModalOpen,
        setIsDisclaimerModalOpen,
        isOnboardingOpen,
        setIsOnboardingOpen,
        isAnalyzeFoodModalOpen,
        setIsAnalyzeFoodModalOpen,
        isSlidesModalOpen,
        setIsSlidesModalOpen,
        currency,
        initialBudget,
        setInitialBudget,
        startNewPlanWithBudget,
        updateAccount,
        startNewProfileCreation,
        welcomeMessage,
        dismissWelcomeMessage,
        setTodayWorkoutActivity,
        regenerateDietOnly,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
