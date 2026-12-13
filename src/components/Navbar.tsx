import React, { useState } from 'react';
import {
  Dumbbell,
  Bell,
  User,
  Menu,
  X,
  Sparkles,
  Flame,
  UtensilsCrossed,
  Camera,
  Presentation,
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
    setIsSlidesModalOpen,
  } = useApp();

  const hasProfile = Boolean(user && user.profile);
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    setIsMobileMenuOpen(false);
    if (!hasProfile) return;
    if (activeTab !== 'home') {
      setActiveTab('home');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleNavClick = (tab: 'home' | 'diet' | 'workout') => {
    setIsMobileMenuOpen(false);
    if (!hasProfile) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="fixed top-0 left-0 w-full z-50 pt-3 sm:pt-5 px-4 pointer-events-none">
      <nav className="pointer-events-auto max-w-6xl mx-auto flex items-center justify-between bg-black/80 backdrop-blur-xl border border-white/10 rounded-full px-4 sm:px-6 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
        {/* Preserved Original FitBudget Diamond Logo */}
        <div
          className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
          onClick={() => handleNavClick('home')}
        >
          <div className="w-5 h-5 bg-[#a4ff78] rounded-sm rotate-45 flex items-center justify-center shadow-[0_0_12px_rgba(164,255,120,0.45)] group-hover:rotate-90 transition-transform duration-300">
            <span className="w-1.5 h-1.5 bg-[#07100d] rounded-full -rotate-45" />
          </div>
          <span className="text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap">
            fit<span className="font-playfair italic font-normal text-[#a4ff78]">budget</span>
          </span>
        </div>

        {/* Right Actions: Notifications & My Profile (or Setup Required indicator) */}
        {!hasProfile ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#a4ff78]/15 border border-[#a4ff78]/35 text-[#a4ff78] text-[11px] font-bold font-manrope whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Profile Setup Required</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Desktop Quick Links */}
            <div className="hidden md:flex items-center gap-1 mr-1">
              {[
                { key: 'home' as const, label: 'Dashboard' },
                { key: 'diet' as const, label: 'Diet Plan' },
                { key: 'workout' as const, label: 'Workouts' },
              ].map((link) => (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => handleNavClick(link.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                    activeTab === link.key
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </div>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsNotifDropdownOpen(!isNotifDropdownOpen);
                  if (!isNotifDropdownOpen) markNotifsRead();
                }}
                className="relative p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition"
                title="Reminders & Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#a4ff78] ring-2 ring-black" />
                )}
              </button>

              {isNotifDropdownOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-zinc-950/95 border border-white/10 rounded-2xl p-4 shadow-2xl z-50 animate-fade-in backdrop-blur-xl text-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <span className="font-bold font-manrope text-white text-sm">Fitness Reminders</span>
                    <span className="text-[10px] font-mono text-zinc-400 tabular-nums">{notifications.length} alerts</span>
                  </div>
                  <div className="py-2 divide-y divide-white/10 max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-zinc-500">No new alerts. Keep crushing goals!</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="py-2.5 space-y-0.5">
                          <div className="font-semibold text-white flex items-center justify-between gap-2">
                            <span className="truncate">{n.title}</span>
                            <span className="text-[10px] font-mono text-zinc-500 shrink-0">{n.timestamp}</span>
                          </div>
                          <p className="text-zinc-400 text-[11px] leading-snug">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Single Interactive 'My Profile' Button */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('settings');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`group inline-flex items-center justify-center rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 transition active:scale-95 border whitespace-nowrap shrink-0 ${
                activeTab === 'settings'
                  ? 'bg-[#a4ff78] text-[#07100d] border-[#a4ff78] shadow-md shadow-[#a4ff78]/20 font-extrabold'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-200 hover:text-white border-white/10 hover:border-[#a4ff78]/40 font-bold'
              }`}
              title="My Profile & Settings"
            >
              <span className="flex items-center gap-1.5 text-xs font-manrope">
                <User className={`w-3.5 h-3.5 ${activeTab === 'settings' ? 'text-[#07100d]' : 'text-[#a4ff78]'}`} />
                <span>My Profile</span>
              </span>
            </button>

            {/* Mobile Menu Hamburger */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 border border-white/10 transition"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-4 h-4 text-[#a4ff78]" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        )}
      </nav>

      {/* Mobile Drawer */}
      {hasProfile && isMobileMenuOpen && (
        <div className="pointer-events-auto max-w-6xl mx-auto mt-2 bg-zinc-950/95 border border-white/10 rounded-2xl p-4 shadow-2xl backdrop-blur-2xl animate-fade-in">
          <div className="grid grid-cols-2 gap-2 pb-3 border-b border-white/10">
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold bg-black/60 border border-white/10 text-white"
            >
              <Dumbbell className="w-4 h-4 text-[#a4ff78]" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('diet')}
              className="flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold bg-black/60 border border-white/10 text-white"
            >
              <UtensilsCrossed className="w-4 h-4 text-[#a4ff78]" />
              <span>Diet Plan</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('workout')}
              className="flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold bg-black/60 border border-white/10 text-white"
            >
              <Flame className="w-4 h-4 text-[#a4ff78]" />
              <span>Workouts</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsAnalyzeFoodModalOpen(true);
              }}
              className="flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold bg-[#a4ff78]/10 border border-[#a4ff78]/25 text-[#a4ff78]"
            >
              <Camera className="w-4 h-4" />
              <span>Scan Food</span>
            </button>
          </div>

          <div className="pt-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSlidesModalOpen(true);
              }}
              className="text-left text-xs font-medium text-[#a4ff78] hover:text-white py-1.5 flex items-center gap-2"
            >
              <Presentation className="w-3.5 h-3.5 text-[#a4ff78]" />
              <span>Presentation Slides Deck</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                scrollToSection('features');
              }}
              className="text-left text-xs font-medium text-zinc-400 hover:text-white py-1.5"
            >
              Explore Features
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setActiveTab('settings');
              }}
              className="text-left text-xs font-medium text-zinc-400 hover:text-[#a4ff78] py-1.5 flex items-center gap-2"
            >
              <User className="w-3.5 h-3.5" />
              <span>My Profile &amp; Preferences</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
