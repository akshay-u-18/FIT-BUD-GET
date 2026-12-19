import React, { useState } from 'react';
import {
  Dumbbell,
  Bell,
  User,
  Menu,
  X,
  UtensilsCrossed,
  Camera,
  CheckCircle2,
  Presentation,
  Clock,
  LineChart,
  ShoppingBag,
  LayoutDashboard,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const {
    user,
    activeTab,
    setActiveTab,
    unreadNotifsCount,
    markNotifsRead,
    notifications,
    setIsAnalyzeFoodModalOpen,
    setIsCheckInModalOpen,
    setIsSlidesModalOpen,
  } = useApp();

  const hasProfile = Boolean(user && user.profile);
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks: Array<{
    key: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings';
    label: string;
    icon: React.ElementType;
  }> = [
    { key: 'home', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'diet', label: 'Diet Plan', icon: UtensilsCrossed },
    { key: 'workout', label: 'Workouts', icon: Dumbbell },
    { key: 'routine', label: 'Routine', icon: Clock },
    { key: 'progress', label: 'Progress', icon: LineChart },
    { key: 'foods', label: 'Foods', icon: ShoppingBag },
    { key: 'settings', label: 'Profile', icon: User },
  ];

  const handleNavClick = (
    tab: 'home' | 'diet' | 'workout' | 'routine' | 'progress' | 'foods' | 'settings'
  ) => {
    setIsMobileMenuOpen(false);
    setIsNotifDropdownOpen(false);
    if (!hasProfile) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 left-0 w-full z-50 bg-[#052218]/72 backdrop-blur-xl border-b border-[#6EE7B7]/22 shadow-[0_8px_28px_rgba(2,14,10,0.3)]">
      <nav className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 cursor-pointer select-none shrink-0 text-left"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border border-[#6EE7B7]/35 bg-[#020A07] shrink-0 shadow-[0_2px_12px_rgba(2,18,12,0.45)] flex items-center justify-center">
            <img
              src="/assets/aistudio/FitBudget_Logo_Under_1MB.jpg_156396c9.jpeg"
              alt="FitBudget Logo"
              className="w-full h-full object-cover scale-[1.18]"
            />
          </div>
          <span className="font-display text-xl sm:text-[1.35rem] font-bold tracking-[-0.03em] text-white whitespace-nowrap">
            fit<span className="text-gradient-mint">budget</span>
          </span>
        </button>

        {/* Center Primary Navigation (Desktop) */}
        {hasProfile && (
          <div className="hidden md:flex items-center gap-5 lg:gap-6">
            {navLinks.map((link) => {
              const isActive = activeTab === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  className={`py-1 text-[13px] transition whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'border-[#34D399] font-display text-[#A7F3D0] font-bold'
                      : 'border-transparent text-[#C7E8D5] hover:text-white font-medium'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Right Utility Actions */}
        {!hasProfile ? (
          <span className="kicker-label text-[#67E8F9] whitespace-nowrap shrink-0">
            Profile Setup Required
          </span>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Mobile Utility Actions */}
            <button
              type="button"
              onClick={() => setIsAnalyzeFoodModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-sm text-[#E8F5EE] border border-[#6EE7B7]/28 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer shadow-[0_2px_10px_rgba(2,14,10,0.2)]"
              title="Scan food photo with AI"
            >
              <Camera className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span className="hidden sm:inline">Scan Food</span>
              <span className="sm:hidden">Scan</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCheckInModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
              title="Log daily check-in"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Check-in</span>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsNotifDropdownOpen(!isNotifDropdownOpen);
                  if (!isNotifDropdownOpen) markNotifsRead();
                }}
                className="relative p-2 text-[#C7E8D5] hover:text-white hover:bg-[#083324]/70 rounded-lg transition cursor-pointer"
                title="Reminders & Notifications"
                aria-label="Reminders and Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#34D399] ring-2 ring-[#052017]" />
                )}
              </button>

              {isNotifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#052218]/88 backdrop-blur-xl border border-[#6EE7B7]/25 rounded-xl p-4 shadow-[0_18px_44px_rgba(2,14,10,0.45)] z-50 animate-fade-in text-xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#6EE7B7]/18">
                    <span className="font-display font-bold text-white text-sm">
                      Fitness Reminders
                    </span>
                    <span className="font-display text-[11px] font-semibold text-[#5EEAD4] tabular-nums">
                      {notifications.length} alerts
                    </span>
                  </div>
                  <div className="py-1.5 divide-y divide-[#6EE7B7]/16 max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-[#C7E8D5]">
                        No new alerts right now.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="py-2.5 space-y-0.5">
                          <div className="font-semibold text-white flex items-center justify-between gap-2">
                            <span className="truncate">{n.title}</span>
                            <span className="text-[11px] text-[#A7F3D0] shrink-0 tabular-nums">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="text-[#C7E8D5] text-[11px] leading-snug">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Menu Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-[#C7E8D5] hover:text-white hover:bg-[#083324]/70 border border-[#6EE7B7]/25 bg-[#052218]/65 backdrop-blur-sm transition"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-4 h-4 text-[#34D399]" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </nav>

      {/* Mobile Secondary Drawer */}
      {hasProfile && isMobileMenuOpen && (
        <div className="md:hidden border-t border-[#6EE7B7]/22 bg-[#052218]/88 backdrop-blur-xl px-4 py-4 space-y-3 animate-fade-in shadow-[0_14px_36px_rgba(2,14,10,0.42)]">
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = activeTab === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold border transition ${
                    isActive
                      ? 'bg-[#0D4A35]/65 border-[#34D399]/75 text-white'
                      : 'bg-[#041D15]/55 border-[#6EE7B7]/20 text-[#C7E8D5] hover:bg-[#083324]/65'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#6EE7B7]/18 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSlidesModalOpen(true);
              }}
              className="text-xs font-semibold text-[#5EEAD4] hover:underline flex items-center gap-1.5"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Presentation Slides Deck</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
