import React from 'react';
import { ASSETS } from '../assets/images';

export interface RevealLayerProps {
  x: number;
  y: number;
  r?: number;
  imageSrc?: string;
}

export const RevealLayer: React.FC<RevealLayerProps> = ({
  x,
  y,
  r = 200,
  imageSrc = ASSETS.diet3D,
}) => {
  return (
    <div
      className="absolute inset-0 z-30 pointer-events-none bg-center bg-cover bg-no-repeat select-none transition-[opacity] duration-200"
      style={{
        backgroundImage: `url(${imageSrc})`,
        WebkitMaskImage: `radial-gradient(circle ${r}px at ${x}px ${y}px, black 0%, black 65%, transparent 100%)`,
        maskImage: `radial-gradient(circle ${r}px at ${x}px ${y}px, black 0%, black 65%, transparent 100%)`,
      }}
    >
      <div
        className="absolute rounded-full border border-[#a4ff78]/35 pointer-events-none -translate-x-1/2 -translate-y-1/2 shadow-[0_0_28px_rgba(164,255,120,0.18)]"
        style={{
          left: `${x}px`,
          top: `${y}px`,
          width: `${r * 2}px`,
          height: `${r * 2}px`,
        }}
      />
    </div>
  );
};
