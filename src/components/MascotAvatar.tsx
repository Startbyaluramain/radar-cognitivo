import React from 'react';
import { getMascotById } from '../data/mascots';

interface MascotAvatarProps {
  mascotId?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MascotAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 p-0.5',
  sm: 'w-9 h-9 p-0.5',
  md: 'w-12 h-12 p-1',
  lg: 'w-16 h-16 p-1',
  xl: 'w-20 h-20 sm:w-24 sm:h-24 p-1.5'
};

export const MascotAvatar: React.FC<MascotAvatarProps> = ({
  mascotId,
  size = 'sm',
  className = ''
}) => {
  const mascot = getMascotById(mascotId);

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shrink-0 overflow-hidden select-none ${mascot.tintBg} ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={mascot.imageUrl}
        alt="Mascote do estudante"
        className="w-full h-full object-contain block"
        referrerPolicy="no-referrer"
      />
    </div>
  );
};
