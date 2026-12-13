import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronDown, Sparkles, Dumbbell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../assets/images';
import { RevealLayer } from './RevealLayer';

export const SpotlightHero: React.FC = () => {
  const { setIsOnboardingOpen } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const SPOTLIGHT_R = 200;

  const [themeMode, setThemeMode] = useState<'fitness' | 'equilibrium'>('fitness');

  const mouse = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const smooth = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasInteractedRef = useRef<boolean>(false);

  useEffect(() => {
    const initX = typeof window !== 'undefined' ? window.innerWidth / 2 : 600;
    const initY = typeof window !== 'undefined' ? window.innerHeight / 2 : 400;

    mouse.current = { x: initX, y: initY };
    smooth.current = { x: initX, y: initY };
    setCoords({ x: Math.round(initX), y: Math.round(initY) });

    let angle = 0;

    const animate = () => {
      if (!hasInteractedRef.current && containerRef.current) {
        angle += 0.015;
        const rect = containerRef.current.getBoundingClientRect();
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        mouse.current = {
          x: cx + Math.cos(angle) * 75,
          y: cy + Math.sin(angle * 1.3) * 45,
        };
      }

      const dx = mouse.current.x - smooth.current.x;
      const dy = mouse.current.y - smooth.current.y;
      smooth.current.x += dx * 0.15;
      smooth.current.y += dy * 0.15;

      setCoords({
        x: Math.round(smooth.current.x),
        y: Math.round(smooth.current.y),
      });

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    hasInteractedRef.current = true;
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouse.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    hasInteractedRef.current = true;
    if (!containerRef.current || e.touches.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouse.current = {
      x: e.touches[0].clientX - rect.left,
      y: e.touches[0].clientY - rect.top,
    };
  }, []);

  const scrollToExplore = () => {
    const el = document.getElementById('explore-dashboard');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollBy({ top: window.innerHeight * 0.9, behavior: 'smooth' });
    }
  };

  const currentBaseImage = themeMode === 'fitness' ? ASSETS.gym3D : ASSETS.fitBody3D;
  const currentRevealImage = ASSETS.diet3D;

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchStart={handleTouchMove}
      className="relative w-full overflow-hidden h-screen bg-[#050b08] select-none cursor-crosshair"
      style={{ height: '100dvh', minHeight: '620px' }}
    >
      {/* Base Atmospheric Layer */}
      <div
        className="absolute inset-0 z-10 bg-center bg-cover bg-no-repeat transition-[background-image] duration-500"
        style={{ backgroundImage: `url(${currentBaseImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/35 to-[#050b08]/95 pointer-events-none" />
      </div>

      {/* Interactive Cursor Nutrition Reveal */}
      <RevealLayer
        x={coords.x}
        y={coords.y}
        r={SPOTLIGHT_R}
        imageSrc={currentRevealImage}
      />

      {/* Center Display Headline */}
      <div className="absolute top-[19%] sm:top-[18%] left-0 right-0 flex flex-col items-center text-center px-5 sm:px-8 pointer-events-none z-50">
        <span className="mb-4 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0a1511]/85 border border-white/10 backdrop-blur-md text-[11px] font-mono uppercase tracking-[0.18em] text-[#a4ff78]">
          Precision Nutrition &amp; Training
        </span>

        <h1
          className="text-white leading-[0.98] max-w-5xl mx-auto"
          aria-label="Smart Fitness. Smarter Budget. Build a better you."
        >
          <span className="block font-playfair italic font-normal text-4xl sm:text-6xl md:text-7xl tracking-tight drop-shadow-[0_10px_32px_rgba(0,0,0,0.85)]">
            Smart Fitness. Smarter Budget.
          </span>
          <span className="block font-manrope font-extrabold text-4xl sm:text-6xl md:text-7xl mt-2 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#f4f9f6] via-[#d7ffd0] to-[#a4ff78] drop-shadow-[0_10px_32px_rgba(0,0,0,0.85)]">
            Build a better you
          </span>
        </h1>
      </div>

      {/* Bottom-left Editorial Note & Layer Switcher */}
      <div className="hidden sm:block absolute bottom-12 left-8 md:left-14 max-w-[300px] z-50">
        <p className="text-sm text-zinc-200/90 leading-relaxed drop-shadow-md">
          Build healthier habits with smarter food choices, personalized workouts, nutrition tracking, and a budget that works for you.
        </p>

        <div className="mt-3.5 flex items-center gap-1 p-1 bg-black/70 backdrop-blur-md rounded-full border border-white/10 w-fit pointer-events-auto">
          <button
            type="button"
            onClick={() => setThemeMode('fitness')}
            className={`px-3 py-1 rounded-full text-[11px] font-mono transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              themeMode === 'fitness'
                ? 'bg-[#a4ff78] text-[#07100d] font-bold shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Dumbbell className="w-3 h-3" />
            <span>Studio</span>
          </button>
          <button
            type="button"
            onClick={() => setThemeMode('equilibrium')}
            className={`px-3 py-1 rounded-full text-[11px] font-mono transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              themeMode === 'equilibrium'
                ? 'bg-white/15 text-white font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3 h-3 text-[#a4ff78]" />
            <span>Noir</span>
          </button>
        </div>
      </div>

      {/* Bottom-right CTAs */}
      <div className="absolute bottom-14 sm:bottom-14 left-5 right-5 sm:left-auto sm:right-8 md:right-14 max-w-full sm:max-w-[320px] flex flex-col items-start gap-4 z-50">
        <p className="text-xs sm:text-sm text-zinc-200/90 leading-relaxed drop-shadow-md">
          Plan your meals, track your nutrition, manage your food budget, and stay consistent with your fitness goals in one place.
        </p>

        <div className="flex flex-wrap items-center gap-3 w-full pointer-events-auto">
          <button
            type="button"
            onClick={scrollToExplore}
            className="bg-[#a4ff78] hover:bg-[#8ef55c] text-[#07100d] text-sm font-extrabold font-manrope px-6 py-3 rounded-full transition active:scale-95 shadow-lg shadow-[#a4ff78]/20 cursor-pointer whitespace-nowrap"
          >
            Explore Dashboard
          </button>

          <button
            type="button"
            onClick={() => setIsOnboardingOpen(true)}
            className="bg-black/70 hover:bg-white/10 text-white text-xs font-bold font-manrope px-5 py-3 rounded-full transition border border-white/15 cursor-pointer backdrop-blur-md active:scale-95 whitespace-nowrap"
          >
            Update My Plan
          </button>
        </div>
      </div>

      {/* Scroll Hint */}
      <button
        type="button"
        onClick={scrollToExplore}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-zinc-400 hover:text-white transition-colors text-xs font-mono pointer-events-auto z-50 cursor-pointer"
        aria-label="Scroll down to explore dashboard"
      >
        <span className="hidden sm:inline text-[10px] tracking-[0.2em] uppercase">Scroll to explore</span>
        <ChevronDown className="w-4 h-4 text-[#a4ff78]" />
      </button>
    </section>
  );
};
