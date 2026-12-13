import React from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Dumbbell,
  Clock,
  LineChart,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const MobileNav: React.FC = () => {
  const { activeTab, setActiveTab } = useApp();

  const items = [
    { key: 'home', label: 'Home', icon: LayoutDashboard },
    { key: 'diet', label: 'Diet', icon: UtensilsCrossed },
    { key: 'workout', label: 'Workout', icon: Dumbbell },
    { key: 'routine', label: 'Routine', icon: Clock },
    { key: 'progress', label: 'Progress', icon: LineChart },
    { key: 'settings', label: 'Settings', icon: Settings },
  ] as const;

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-xl border-t border-white/10 px-2 py-1.5 shadow-[0_-4px_25px_rgba(0,0,0,0.65)]">
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
                isActive
                  ? 'text-[#a4ff78] font-extrabold'
                  : 'text-zinc-400 hover:text-zinc-200 font-medium'
              }`}
            >
              <div
                className={`p-1 rounded-lg transition ${
                  isActive ? 'bg-[#a4ff78]/15 text-[#a4ff78]' : 'text-zinc-400'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
