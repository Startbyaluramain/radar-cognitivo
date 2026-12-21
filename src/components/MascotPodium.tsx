import React from 'react';
import { Crown, Award, Medal } from 'lucide-react';
import { P2PRankingEntry } from '../engine/p2pTypes';
import { MascotAvatar } from './MascotAvatar';

interface MascotPodiumProps {
  ranking: P2PRankingEntry[];
  variant?: 'teacher' | 'student';
}

interface PodiumStepConfig {
  rank: 1 | 2 | 3;
  title: string;
  orderClass: string;
  pedestalHeightClass: string;
  containerClass: string;
  pedestalClass: string;
  badgeClass: string;
  icon: React.ReactNode;
}

const STEP_CONFIGS: PodiumStepConfig[] = [
  {
    rank: 2,
    title: '2º Lugar',
    orderClass: 'order-2 sm:order-1',
    pedestalHeightClass: 'sm:min-h-[112px]',
    containerClass:
      'bg-[#f4f4f4] dark:bg-[#141313] border-[#31b1ff]/60 dark:border-[#31b1ff]/50',
    pedestalClass:
      'bg-[#31b1ff] text-[#1e1d1d]',
    badgeClass:
      'bg-[#31b1ff]/20 text-[#2076aa] dark:text-[#31b1ff]',
    icon: <Award className="w-5 h-5" aria-hidden="true" />
  },
  {
    rank: 1,
    title: '1º Lugar',
    orderClass: 'order-1 sm:order-2',
    pedestalHeightClass: 'sm:min-h-[144px]',
    containerClass:
      'bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] border-[#ffcd40] shadow-lg',
    pedestalClass:
      'bg-[#ffcd40] text-[#1e1d1d]',
    badgeClass:
      'bg-[#c8ff00] text-[#1e1d1d]',
    icon: <Crown className="w-5 h-5" aria-hidden="true" />
  },
  {
    rank: 3,
    title: '3º Lugar',
    orderClass: 'order-3 sm:order-3',
    pedestalHeightClass: 'sm:min-h-[92px]',
    containerClass:
      'bg-[#f4f4f4] dark:bg-[#141313] border-[#ce66ff]/60 dark:border-[#ce66ff]/50',
    pedestalClass:
      'bg-[#ce66ff] text-[#1e1d1d]',
    badgeClass:
      'bg-[#ce66ff]/20 text-[#9a4cbf] dark:text-[#ce66ff]',
    icon: <Medal className="w-5 h-5" aria-hidden="true" />
  }
];

export const MascotPodium: React.FC<MascotPodiumProps> = ({
  ranking,
  variant = 'student'
}) => {
  if (!ranking || ranking.length === 0) return null;

  const populatedSteps = STEP_CONFIGS.map(step => ({
    step,
    entries: ranking.filter(entry => entry.rank === step.rank)
  })).filter(group => group.entries.length > 0);

  if (populatedSteps.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <div className="font-display text-xs uppercase tracking-widest font-bold text-[#9a4cbf] dark:text-[#ce66ff]">
          PÓDIO - TOP 3
        </div>
        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
          {variant === 'teacher'
            ? 'Destaques da Turma no Radar Cognitivo'
            : 'Pódio Final da Atividade'}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-2">
        {populatedSteps.map(({ step, entries }) => {
          const isFirst = step.rank === 1;
          const hasTie = entries.length > 1;
          const stepScore = entries[0]?.totalScore ?? 0;

          return (
            <div
              key={step.rank}
              className={`${step.orderClass} flex flex-col rounded-2xl border-2 overflow-hidden transition-transform duration-300 motion-safe:hover:-translate-y-1 ${step.containerClass}`}
            >
              {/* Área dos estudantes no degrau (empates lado a lado) */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-end items-center gap-3">
                <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                  {entries.map((student, idx) => (
                      <div
                        key={`${student.nickname}-${idx}`}
                        className={`flex flex-col items-center text-center gap-1.5 min-w-[96px] max-w-[145px] p-2 rounded-xl transition-colors ${
                          student.isCurrentUser
                            ? isFirst
                              ? 'bg-[#f4f4f4]/10 ring-2 ring-[#c8ff00]'
                              : 'bg-[#31b1ff]/15 ring-2 ring-[#31b1ff]'
                            : ''
                        }`}
                      >
                        <MascotAvatar
                          mascotId={student.mascotId}
                          size={isFirst && !hasTie ? 'xl' : 'lg'}
                          className={
                            isFirst
                              ? 'border-[#ffcd40] shadow-md bg-[#f4f4f4]/95 dark:bg-[#2a2929]'
                              : 'shadow-xs'
                          }
                        />
                        <div className="w-full space-y-0.5">
                          <div
                            className={`font-display text-sm font-bold truncate ${
                              isFirst
                                ? 'text-[#f4f4f4]'
                                : 'text-[#1e1d1d] dark:text-[#f4f4f4]'
                            }`}
                            title={student.nickname}
                          >
                            {student.nickname}
                          </div>
                          {student.isCurrentUser && (
                            <span className="inline-block font-display text-[11px] font-bold px-2 py-0.5 rounded bg-[#c8ff00] text-[#1e1d1d]">
                              Você
                            </span>
                          )}
                        </div>
                      </div>
                  ))}
                </div>
              </div>

              {/* Base do Degrau com Posição e Pontuação */}
              <div
                className={`px-4 py-3 flex flex-col items-center justify-center text-center gap-1 ${step.pedestalHeightClass} ${step.pedestalClass}`}
              >
                <div className="flex items-center gap-1.5 font-display text-base sm:text-lg font-bold">
                  {step.icon}
                  <span>{step.title}</span>
                </div>
                {hasTie && (
                  <div className="text-xs font-bold uppercase tracking-wider opacity-85">
                    Empate ({entries.length} participantes)
                  </div>
                )}
                <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
                  {stepScore} pts
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
