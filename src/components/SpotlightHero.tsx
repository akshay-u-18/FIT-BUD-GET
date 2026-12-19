import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ArrowRight, Dumbbell, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../assets/images';
import { RevealLayer } from './RevealLayer';

export const SpotlightHero: React.FC = () => {
  const { setIsOnboardingOpen } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const SPOTLIGHT_R = 135;

  const [themeMode, setThemeMode] = useState<'fitness' | 'equilibrium'>('fitness');

  const mouse = useRef<{ x: number; y: number }>({ x: 260, y: 180 });
  const smooth = useRef<{ x: number; y: number }>({ x: 260, y: 180 });
  const rafRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<{ x: number; y: number }>({ x: 260, y: 180 });
  const hasInteractedRef = useRef<boolean>(false);

  useEffect(() => {
    let angle = 0;

    const animate = () => {
      if (!hasInteractedRef.current && containerRef.current) {
        angle += 0.014;
        const rect = containerRef.current.getBoundingClientRect();
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        mouse.current = {
          x: cx + Math.cos(angle) * 55,
          y: cy + Math.sin(angle * 1.2) * 32,
        };
      }

      const dx = mouse.current.x - smooth.current.x;
      const dy = mouse.current.y - smooth.current.y;
      smooth.current.x += dx * 0.14;
      smooth.current.y += dy * 0.14;

      setCoords({
        x: Math.round(smooth.current.x),
        y: Math.round(smooth.current.y),
      });

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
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
    }
  };

  const currentBaseImage = themeMode === 'fitness' ? ASSETS.heroStudio : ASSETS.gym3D;
  const currentRevealImage = ASSETS.diet3D;

  return (
    <section className="border-b border-[#6EE7B7]/20 bg-transparent">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Editorial Copy & Primary Actions */}
          <div className="lg:col-span-6 space-y-6">
            <p className="kicker-label text-[#67E8F9]">
              Personalized Nutrition &amp; Training Platform
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.7rem] tracking-[-0.03em] leading-[1.06] drop-shadow-[0_2px_12px_rgba(2,18,12,0.3)]">
              <span className="font-normal text-[#E8F5EE]">Smart Fitness. </span>
              <span className="font-bold text-gradient-lime">Smarter Budget. </span>
              <span className="font-bold text-white block mt-1">
                Build a <span className="text-gradient-aqua">better you.</span>
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#E8F5EE] leading-relaxed max-w-lg">
              Plan realistic 5-meal diets around local grocery prices, log meals with AI vision, and follow progressive training splits calibrated to your goals.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToExplore}
                className="inline-flex items-center gap-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white text-sm font-semibold px-6 py-3 rounded-lg transition active:scale-[0.985] cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(2,18,12,0.35)]"
              >
                <span>Explore Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsOnboardingOpen(true)}
                className="inline-flex items-center gap-2 bg-[#083324]/60 hover:bg-[#0C4430]/75 backdrop-blur-md text-[#E8F5EE] border border-[#6EE7B7]/28 text-sm font-semibold px-5 py-3 rounded-lg transition active:scale-[0.985] cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_16px_rgba(2,14,10,0.28)]"
              >
                <span>Update My Plan</span>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#C7E8D5]">
              <span className="text-[#A7F3D0] font-semibold">ICMR-NIN Food Composition</span>
              <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
              <span>USDA FoodData Central</span>
              <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
              <span className="text-[#A7F3D0] font-semibold">Mifflin-St Jeor BMR</span>
              <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
              <span>Agmarknet Mandi Rates</span>
            </div>
          </div>

          {/* Interactive Daylight Editorial Photography Frame */}
          <div className="lg:col-span-6">
            <div
              ref={containerRef}
              onMouseMove={handleMouseMove}
              onTouchMove={handleTouchMove}
              onTouchStart={handleTouchMove}
              className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-[#6EE7B7]/30 bg-[#052218]/60 select-none cursor-crosshair shadow-[0_18px_46px_rgba(2,14,10,0.42)]"
            >
              <img
                src={currentBaseImage}
                alt="Daylight fitness training studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-opacity duration-300"
              />

              <RevealLayer
                x={coords.x}
                y={coords.y}
                r={SPOTLIGHT_R}
                imageSrc={currentRevealImage}
              />

              {/* Subtle Bottom Overlay Bar */}
              <div className="absolute inset-x-0 bottom-0 z-30 p-3 sm:p-4 bg-gradient-to-t from-[#031912]/65 via-[#042419]/25 to-transparent flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-[#052218]/78 backdrop-blur-md rounded-lg border border-[#6EE7B7]/30 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setThemeMode('fitness')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      themeMode === 'fitness'
                        ? 'bg-[#15803D] text-white border border-[#4ADE80]/30'
                        : 'text-[#C8E8D7] hover:text-[#F2FBF6]'
                    }`}
                  >
                    <Dumbbell className="w-3 h-3" />
                    <span>Studio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setThemeMode('equilibrium')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      themeMode === 'equilibrium'
                        ? 'bg-[#15803D] text-white border border-[#4ADE80]/30'
                        : 'text-[#C8E8D7] hover:text-[#F2FBF6]'
                    }`}
                  >
                    <UtensilsCrossed className="w-3 h-3" />
                    <span>Training</span>
                  </button>
                </div>

                <span className="text-[11px] font-medium text-white/95 hidden sm:inline">
                  Move cursor to preview daily nutrition
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
