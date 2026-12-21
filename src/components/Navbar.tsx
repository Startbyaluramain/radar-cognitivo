/**
 * Radar Cognitivo - Barra de Navegação Superior com Identidade Alura Start
 * Inclui menu de engrenagem para Modo Claro/Escuro, Tamanho de Texto e Alto Contraste.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Users, Shield, Settings, Sun, Moon, Contrast, RotateCcw, Plus, Minus, Check
} from 'lucide-react';
import { StartLogo } from './StartLogo';
import { AccessibilitySettings, FONT_SIZE_LABELS, ThemeMode } from '../hooks/useAccessibility';

export type ActiveTab = 'home' | 'student' | 'teacher';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  accessibility: AccessibilitySettings;
  onSetTheme: (theme: ThemeMode) => void;
  onIncreaseFont: () => void;
  onDecreaseFont: () => void;
  onResetFont: () => void;
  onToggleHighContrast: () => void;
  onResetAccessibility: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  accessibility,
  onSetTheme,
  onIncreaseFont,
  onDecreaseFont,
  onResetFont,
  onToggleHighContrast,
  onResetAccessibility
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSettingsOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSettingsOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setIsSettingsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSettingsOpen]);

  return (
    <header className="sticky top-0 z-40 bg-[#f4f4f4]/95 dark:bg-[#141313]/95 backdrop-blur-md border-b border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 transition-colors">
      {/* Faixa Superior Oficial Start EM 2.0 */}
      <div className="h-1 w-full start-em-strip" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 sm:gap-6 h-16">
          {/* Zone 1: Marca do Radar Cognitivo com Logo Start */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] rounded-lg py-1 px-1 cursor-pointer"
          >
            <div className="px-2 py-1 rounded-md bg-white text-[#1e1d1d] flex items-center justify-center shrink-0 border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/20">
              <StartLogo size="sm" />
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#1e1d1d] dark:text-[#f4f4f4] whitespace-nowrap leading-none">
              Radar Cognitivo
            </span>
          </button>

          {/* Zone 2: Links de navegação em uma única linha */}
          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80" aria-label="Navegação Principal">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className={`hover:text-[#1e1d1d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                activeTab === 'home' ? 'text-[#1e1d1d] dark:text-white font-bold border-b-2 border-[#31b1ff]' : ''
              }`}
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('student')}
              className={`hover:text-[#1e1d1d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'student' ? 'text-[#2076aa] dark:text-[#31b1ff] font-bold border-b-2 border-[#31b1ff]' : ''
              }`}
            >
              <Users className="w-4 h-4 text-[#2076aa] dark:text-[#31b1ff]" aria-hidden="true" />
              <span>Entrar como Aluno</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('teacher')}
              className={`hover:text-[#1e1d1d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'teacher' ? 'text-[#9a4cbf] dark:text-[#ce66ff] font-bold border-b-2 border-[#ce66ff]' : ''
              }`}
            >
              <Shield className="w-4 h-4 text-[#9a4cbf] dark:text-[#ce66ff]" aria-hidden="true" />
              <span>Área do Professor</span>
            </button>
          </nav>

          {/* Zone 3: Botão de Engrenagem (Aparência e Acessibilidade) */}
          <div ref={menuContainerRef} className="relative flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSettingsOpen((prev) => !prev)}
              aria-expanded={isSettingsOpen}
              aria-haspopup="dialog"
              aria-label="Configurações de tema e acessibilidade"
              title="Tema e Acessibilidade"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] cursor-pointer ${
                isSettingsOpen
                  ? 'bg-[#1e1d1d] text-[#c8ff00] border-[#1e1d1d] dark:bg-[#31b1ff] dark:text-[#1e1d1d] dark:border-[#31b1ff]'
                  : 'bg-white text-[#1e1d1d] border-[#1e1d1d]/15 hover:border-[#31b1ff] hover:bg-[#f4f4f4] dark:bg-[#242323] dark:text-[#f4f4f4] dark:border-[#f4f4f4]/20 dark:hover:border-[#31b1ff]'
              }`}
            >
              <Settings className={`w-5 h-5 transition-transform duration-200 ${isSettingsOpen ? 'rotate-45' : ''}`} aria-hidden="true" />
            </button>

            {/* Painel de Aparência e Acessibilidade */}
            {isSettingsOpen && (
              <div
                role="dialog"
                aria-label="Opções de tema e acessibilidade"
                className="absolute right-0 top-full mt-2.5 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#1e1d1d] text-[#1e1d1d] dark:text-[#f4f4f4] rounded-2xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-2xl overflow-hidden z-50"
              >
                <div className="h-1 w-full start-em-strip" aria-hidden="true" />
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                    <span className="font-display text-sm font-bold tracking-tight">
                      Aparência e Acessibilidade
                    </span>
                    <button
                      type="button"
                      onClick={onResetAccessibility}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2076aa] dark:text-[#31b1ff] hover:underline cursor-pointer"
                      title="Restaurar configurações padrão"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Padrão</span>
                    </button>
                  </div>

                  {/* 1. Modo Claro / Modo Escuro */}
                  <div className="space-y-2">
                    <span className="block font-display text-xs font-bold uppercase tracking-wider text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">
                      Tema da Interface
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onSetTheme('light')}
                        aria-pressed={accessibility.theme === 'light'}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          accessibility.theme === 'light'
                            ? 'bg-[#31b1ff] text-[#1e1d1d] border-[#1e1d1d] shadow-xs'
                            : 'bg-[#f4f4f4] text-[#1e1d1d]/80 border-[#1e1d1d]/15 hover:border-[#31b1ff] dark:bg-[#2a2929] dark:text-[#f4f4f4]/80 dark:border-[#f4f4f4]/15'
                        }`}
                      >
                        <Sun className="w-4 h-4" aria-hidden="true" />
                        <span>Claro</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSetTheme('dark')}
                        aria-pressed={accessibility.theme === 'dark'}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          accessibility.theme === 'dark'
                            ? 'bg-[#1e1d1d] text-[#c8ff00] border-[#c8ff00] shadow-xs'
                            : 'bg-[#f4f4f4] text-[#1e1d1d]/80 border-[#1e1d1d]/15 hover:border-[#31b1ff] dark:bg-[#2a2929] dark:text-[#f4f4f4]/80 dark:border-[#f4f4f4]/15'
                        }`}
                      >
                        <Moon className="w-4 h-4" aria-hidden="true" />
                        <span>Escuro</span>
                      </button>
                    </div>
                  </div>

                  {/* 2. Tamanho do Texto */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold uppercase tracking-wider text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">
                        Tamanho do Texto
                      </span>
                      <span className="font-display text-xs font-bold text-[#2076aa] dark:text-[#31b1ff] tabular-nums">
                        {FONT_SIZE_LABELS[accessibility.fontSizeLevel]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onDecreaseFont}
                        disabled={accessibility.fontSizeLevel === 0}
                        aria-label="Diminuir tamanho do texto"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 bg-[#f4f4f4] dark:bg-[#2a2929] hover:border-[#31b1ff] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>A-</span>
                      </button>

                      <button
                        type="button"
                        onClick={onResetFont}
                        aria-label="Tamanho padrão do texto"
                        className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          accessibility.fontSizeLevel === 1
                            ? 'bg-[#1e1d1d] text-[#f4f4f4] border-[#1e1d1d] dark:bg-[#31b1ff] dark:text-[#1e1d1d] dark:border-[#31b1ff]'
                            : 'bg-[#f4f4f4] text-[#1e1d1d]/80 border-[#1e1d1d]/15 dark:bg-[#2a2929] dark:text-[#f4f4f4]/80 dark:border-[#f4f4f4]/20 hover:border-[#31b1ff]'
                        }`}
                      >
                        Normal
                      </button>

                      <button
                        type="button"
                        onClick={onIncreaseFont}
                        disabled={accessibility.fontSizeLevel === 3}
                        aria-label="Aumentar tamanho do texto"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 bg-[#f4f4f4] dark:bg-[#2a2929] hover:border-[#31b1ff] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>A+</span>
                      </button>
                    </div>
                  </div>

                  {/* 3. Modo de Alto Contraste */}
                  <div className="pt-1 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                    <button
                      type="button"
                      onClick={onToggleHighContrast}
                      aria-pressed={accessibility.highContrast}
                      className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                        accessibility.highContrast
                          ? 'bg-[#1e1d1d] text-[#c8ff00] border-[#c8ff00] dark:bg-[#ffcd40] dark:text-[#1e1d1d] dark:border-[#ffcd40]'
                          : 'bg-[#f4f4f4] text-[#1e1d1d] border-[#1e1d1d]/15 hover:border-[#31b1ff] dark:bg-[#2a2929] dark:text-[#f4f4f4] dark:border-[#f4f4f4]/20'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-left">
                        <Contrast className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="block font-display text-xs font-bold">
                            Alto Contraste
                          </span>
                          <span className={`block text-[11px] ${
                            accessibility.highContrast
                              ? 'opacity-90'
                              : 'text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70'
                          }`}>
                            Bordas nítidas e legibilidade máxima
                          </span>
                        </span>
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-display font-bold shrink-0 ${
                        accessibility.highContrast
                          ? 'bg-[#c8ff00] text-[#1e1d1d] dark:bg-[#1e1d1d] dark:text-[#ffcd40]'
                          : 'bg-white text-[#1e1d1d]/70 border border-[#1e1d1d]/15 dark:bg-[#1e1d1d] dark:text-[#f4f4f4]/80 dark:border-[#f4f4f4]/20'
                      }`}>
                        {accessibility.highContrast && <Check className="w-3 h-3" aria-hidden="true" />}
                        <span>{accessibility.highContrast ? 'Ativo' : 'Off'}</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navegação Compacta em Telas Pequenas (Mobile) */}
        <nav className="flex sm:hidden items-center justify-between gap-2 pb-2.5 pt-1 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/10 text-xs font-bold" aria-label="Navegação Mobile">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-center cursor-pointer transition-colors ${
              activeTab === 'home'
                ? 'bg-[#1e1d1d] text-[#f4f4f4] dark:bg-[#31b1ff] dark:text-[#1e1d1d]'
                : 'text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80'
            }`}
          >
            Início
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('student')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-center cursor-pointer transition-colors ${
              activeTab === 'student'
                ? 'bg-[#31b1ff] text-[#1e1d1d]'
                : 'text-[#2076aa] dark:text-[#31b1ff]'
            }`}
          >
            Aluno
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('teacher')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-center cursor-pointer transition-colors ${
              activeTab === 'teacher'
                ? 'bg-[#1e1d1d] text-[#c8ff00] dark:bg-[#ce66ff] dark:text-[#1e1d1d]'
                : 'text-[#9a4cbf] dark:text-[#ce66ff]'
            }`}
          >
            Professor
          </button>
        </nav>
      </div>
    </header>
  );
};
