import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { BottomNavBox } from './components/BottomNavBox';
import { DisclaimerModal } from './components/DisclaimerModal';
import { DailyCheckInModal } from './components/DailyCheckInModal';
import { AnalyzeFoodModal } from './components/AnalyzeFoodModal';
import { OnboardingModal } from './components/OnboardingModal';
import { PresentationSlidesModal } from './components/PresentationSlidesModal';
import { ProfileSetupView } from './components/ProfileSetupView';

// Views
import { HomePage } from './views/HomePage';
import { DietView } from './views/DietView';
import { WorkoutView } from './views/WorkoutView';
import { RoutineView } from './views/RoutineView';
import { ProgressView } from './views/ProgressView';
import { FoodsView } from './views/FoodsView';
import { SettingsView } from './views/SettingsView';

const MainLayout: React.FC = () => {
  const { user, activeTab, isLoading } = useApp();

  const bgBackdrop = (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-20 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/assets/aistudio/wallpaper2you_555617_de110a9e.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#031912]/28"
      />
    </>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-transparent relative flex items-center justify-center">
        {bgBackdrop}
        <div className="flex flex-col items-center gap-3 px-6 py-5 rounded-2xl bg-[#052419]/75 backdrop-blur-md border border-[#6EE7B7]/25 shadow-[0_12px_32px_rgba(2,14,10,0.34)]">
          <div className="w-9 h-9 border-[3px] border-[#34D399] border-t-transparent rounded-full animate-spin" />
          <p className="font-display text-xs font-semibold tracking-wide text-[#A7F3D0]">Loading FitBudget...</p>
        </div>
      </div>
    );
  }

  const hasCompletedProfile = Boolean(user && user.profile);

  return (
    <div className={`min-h-screen bg-transparent text-[#E8F5EE] font-sans relative overflow-x-hidden flex flex-col justify-between ${hasCompletedProfile ? 'pb-20 md:pb-10' : 'pb-10'}`}>
      {bgBackdrop}
      {/* Primary Editorial Navigation Bar */}
      <Navbar />

      {/* Main Content Area */}
      <main className={`relative z-10 w-full flex-1 ${!hasCompletedProfile || activeTab === 'home' ? '' : 'max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-6'}`}>
        {!hasCompletedProfile ? (
          <ProfileSetupView />
        ) : (
          <>
            {activeTab === 'home' && <HomePage />}
            {activeTab === 'diet' && <DietView />}
            {activeTab === 'workout' && <WorkoutView />}
            {activeTab === 'routine' && <RoutineView />}
            {activeTab === 'progress' && <ProgressView />}
            {activeTab === 'foods' && <FoodsView />}
            {activeTab === 'settings' && <SettingsView />}
          </>
        )}
      </main>

      {/* Mobile-Only Bottom Navigation Bar (eliminates desktop double navigation) */}
      {hasCompletedProfile && <BottomNavBox />}

      {/* Global Interactive Modals */}
      {hasCompletedProfile && (
        <>
          <DailyCheckInModal />
          <AnalyzeFoodModal />
          <OnboardingModal />
          <PresentationSlidesModal />
        </>
      )}
      <DisclaimerModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
