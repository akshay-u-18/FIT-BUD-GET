import React from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Dumbbell,
  Clock,
  LineChart,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface NavItem {
  key: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings';
  label: string;
  icon: React.ElementType;
}

export const BottomNavBox: React.FC = () => {
  const { user, activeTab, setActiveTab } = useApp();

  if (!user || !user.profile) return null;

  const handleTabClick = (
    key: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings'
  ) => {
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
      aria-label="Mobile Navigation Bar"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-[#052218]/78 backdrop-blur-xl border-t border-[#6EE7B7]/22 shadow-[0_-6px_24px_rgba(2,14,10,0.35)]"
    >
      <div className="grid grid-cols-7 h-14 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleTabClick(item.key)}
              className={`flex flex-col items-center justify-center gap-0.5 transition ${
                isActive
                  ? 'text-[#34D399] font-semibold'
                  : 'text-[#C7E8D5] hover:text-white font-medium'
              }`}
              title={`Go to ${item.label}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[11px] leading-tight truncate max-w-full px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
