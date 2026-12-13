import React from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Dumbbell,
  Clock,
  LineChart,
  ShoppingBag,
  Camera,
  CheckCircle2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface NavItem {
  key: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings';
  label: string;
  icon: React.ElementType;
}

export const BottomNavBox: React.FC = () => {
  const {
    user,
    activeTab,
    setActiveTab,
    setIsCheckInModalOpen,
    setIsAnalyzeFoodModalOpen,
  } = useApp();

  if (!user || !user.profile) return null;

  const handleTabClick = (key: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings') => {
    setActiveTab(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: NavItem[] = [
    { key: 'home', label: 'Home', icon: LayoutDashboard },
    { key: 'diet', label: 'Diet', icon: UtensilsCrossed },
    { key: 'workout', label: 'Workout', icon: Dumbbell },
    { key: 'routine', label: 'Routine', icon: Clock },
    { key: 'progress', label: 'Progress', icon: LineChart },
    { key: 'foods', label: 'Foods', icon: ShoppingBag },
    { key: 'settings', label: 'Profile', icon: User },
  ];

  return (
    <aside
      aria-label="Bottom Navigation Dock"
      className="fixed bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 w-[96%] max-w-lg sm:max-w-none sm:w-auto pointer-events-auto"
    >
      {/* Compact Mobile Action Strip */}
      <div className="flex sm:hidden items-center justify-center gap-2 mb-1.5">
        <button
          type="button"
          onClick={() => setIsAnalyzeFoodModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0a1511]/95 text-[#a4ff78] border border-[#a4ff78]/30 text-[11px] font-bold shadow-lg backdrop-blur-md active:scale-95 whitespace-nowrap"
          title="Scan food photo with AI"
        >
          <Camera className="w-3 h-3 text-[#a4ff78]" />
          <span>Scan Food</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCheckInModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#a4ff78] text-[#07100d] text-[11px] font-extrabold shadow-lg active:scale-95 whitespace-nowrap"
          title="Log daily check-in"
        >
          <CheckCircle2 className="w-3 h-3 text-[#07100d]" />
          <span>Check-in</span>
        </button>
      </div>

      {/* Main Navigation Capsule */}
      <div className="bg-zinc-950/90 border border-white/10 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.75)] rounded-2xl sm:rounded-full p-1 sm:p-1.5">
        {/* Mobile 7-Column Dock */}
        <div className="grid grid-cols-7 sm:hidden gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleTabClick(item.key)}
                className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition active:scale-95 ${
                  isActive
                    ? 'bg-[#a4ff78] text-[#07100d] font-extrabold'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
                title={`Go to ${item.label}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#07100d]' : 'text-zinc-400'}`} />
                <span className="text-[9px] mt-0.5 font-bold tracking-tight leading-none truncate w-full text-center">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop Capsule */}
        <div className="hidden sm:flex items-center gap-1">
          <div className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleTabClick(item.key)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition shrink-0 font-manrope whitespace-nowrap ${
                    isActive
                      ? 'bg-[#a4ff78] text-[#07100d] font-extrabold shadow-sm'
                      : 'text-zinc-400 hover:text-white hover:bg-white/10'
                  }`}
                  title={`Open ${item.label}`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#07100d]' : 'text-zinc-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="w-[1px] h-5 bg-white/10 shrink-0 mx-1" />

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAnalyzeFoodModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 hover:bg-white/10 text-white border border-white/10 hover:border-[#a4ff78]/40 text-xs font-bold transition active:scale-95 shrink-0 font-manrope whitespace-nowrap"
              title="Scan or upload food photo to analyze nutrition"
            >
              <Camera className="w-3.5 h-3.5 text-[#a4ff78]" />
              <span>Scan Food</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCheckInModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] text-xs font-extrabold transition active:scale-95 shrink-0 font-manrope whitespace-nowrap"
              title="Log today's weight, meals, water, and workout"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#07100d]" />
              <span>Check-in</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
