/**
 * Radar Cognitivo - Tela Inicial com Identidade Visual Start by Alura EM 2.0
 * Focada nas duas experiências centrais: Aluno na Sala ao Vivo e Área do Professor.
 */

import React, { useState } from 'react';
import { Users, Shield, ArrowRight, HelpCircle } from 'lucide-react';
import { ActiveTab } from './Navbar';
import mascotesStartImg from '../assets/images/mascotes_start_em.png';

interface HomeScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenTutorial: () => void;
  onQuickJoinRoom: (code: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  onOpenTutorial,
  onQuickJoinRoom
}) => {
  const [quickCode, setQuickCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickCode.trim()) {
      onQuickJoinRoom(quickCode.trim().toUpperCase());
    }
  };

  return (
    <div className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Hero Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-16">
        <div className="lg:col-span-7 space-y-6">
          <div className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#2076aa] dark:text-[#31b1ff]">
            IA NA ESCOLA: CRIANDO NOSSA POLÍTICA DE USO
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#1e1d1d] dark:text-[#f4f4f4] tracking-tight leading-[1.18] text-balance">
            Quem{' '}
            <span className="relative inline-block px-2 py-0.5 border border-[#31b1ff] bg-white/85 dark:bg-[#242323] text-[#1e1d1d] dark:text-[#f4f4f4]">
              <span className="absolute -top-1 -left-1 w-2 h-2 bg-[#1e1d1d] dark:bg-[#c8ff00] border border-[#31b1ff]" aria-hidden="true" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#1e1d1d] dark:bg-[#c8ff00] border border-[#31b1ff]" aria-hidden="true" />
              <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#1e1d1d] dark:bg-[#c8ff00] border border-[#31b1ff]" aria-hidden="true" />
              <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#1e1d1d] dark:bg-[#c8ff00] border border-[#31b1ff]" aria-hidden="true" />
              raciocina, verifica e decide
            </span>{' '}
            quando usamos tecnologia?
          </h1>

          <p className="text-base sm:text-lg text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85 leading-relaxed max-w-2xl">
            O <strong className="text-[#1e1d1d] dark:text-white font-semibold">Radar Cognitivo</strong> é uma ferramenta pedagógica interativa para salas de aula.
            Estudantes e professores analisam cenários reais do uso de inteligência artificial e tecnologia,
            distinguindo entre <strong className="text-[#2076aa] dark:text-[#31b1ff] font-semibold">esforço cognitivo</strong> e{' '}
            <strong className="text-[#e20000] dark:text-[#ff7676] font-semibold">dependência cognitiva</strong> em tempo real,
            com justificativas reflexivas e foco na aprendizagem coletiva.
          </p>

          {/* Duas Portas de Entrada */}
          <div className="pt-2 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('student')}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#1e1d1d] bg-[#31b1ff] hover:bg-[#50deff] rounded-xl transition-all shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e1d1d] dark:focus-visible:ring-[#f4f4f4] focus-visible:ring-offset-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#1e1d1d]" aria-hidden="true" />
              <span>Entrar como Aluno</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('teacher')}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#f4f4f4] bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 dark:bg-[#242323] dark:border dark:border-[#c8ff00]/60 dark:hover:bg-[#2e2d2d] rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] focus-visible:ring-offset-2 cursor-pointer"
            >
              <Shield className="w-4 h-4 text-[#c8ff00]" aria-hidden="true" />
              <span>Área do Professor</span>
            </button>

            <button
              type="button"
              onClick={onOpenTutorial}
              className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 hover:text-[#1e1d1d] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] rounded-xl cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#2076aa] dark:text-[#31b1ff]" aria-hidden="true" />
              <span>Como Funciona a Dinâmica</span>
            </button>
          </div>

          {/* Entrada Direta por Código de Sala */}
          <form onSubmit={handleJoinSubmit} className="pt-4 max-w-md">
            <label htmlFor="quick-code-input" className="block font-display text-sm font-semibold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
              Já tem o código da sala de aula?
            </label>
            <div className="flex items-center gap-2">
              <input
                id="quick-code-input"
                type="text"
                placeholder="Ex: RAD742"
                maxLength={8}
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                className="flex-1 px-4 py-2.5 text-base font-mono tracking-widest uppercase bg-white dark:bg-[#1e1d1d] border border-[#1e1d1d]/20 dark:border-[#f4f4f4]/25 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] font-bold text-[#1e1d1d] dark:text-[#f4f4f4] placeholder:text-[#1e1d1d]/35 dark:placeholder:text-[#f4f4f4]/35"
              />
              <button
                type="submit"
                disabled={!quickCode.trim()}
                className="px-5 py-2.5 text-sm font-bold text-[#f4f4f4] bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 dark:bg-[#31b1ff] dark:text-[#1e1d1d] dark:hover:bg-[#50deff] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] cursor-pointer"
              >
                Entrar na Sala
              </button>
            </div>
            <span className="text-xs sm:text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 mt-2 block">
              Alunos não precisam de cadastro ou e-mail. Apenas o código da sala e o nome do estudante.
            </span>
          </form>
        </div>

        {/* Hero Visual: Arte Original dos Mascotes Start EM 2.0 (Link, Trix e Node) */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden bg-[#1e1d1d] rounded-2xl border-2 border-[#1e1d1d] dark:border-[#f4f4f4]/20 shadow-xl hud-grid-dark">
            <img
              src={mascotesStartImg}
              alt="Mascotes Start by Alura: Link, Trix e Node"
              className="w-full aspect-4/3 object-cover block"
              referrerPolicy="no-referrer"
            />

            <div className="px-4 py-3 bg-[#1e1d1d] border-t border-[#f4f4f4]/15 flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold uppercase tracking-wider text-[#f4f4f4]">
                Link · Trix · Node
              </span>
              <span className="font-display text-sm font-bold uppercase tracking-wider text-[#c8ff00]">
                Start By Alura
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid com as duas experiências */}
      <div className="pt-8 border-t border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Box Aluno */}
          <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 shadow-xs flex flex-col justify-between hover:border-[#31b1ff] transition-all hover:shadow-md">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#31b1ff] text-[#1e1d1d] flex items-center justify-center mb-4">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                Versão do Estudante
              </h2>
              <p className="text-sm sm:text-base text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 leading-relaxed mb-4">
                Participe das rodadas da sua turma diretamente no celular ou computador:
              </p>
              <ul className="space-y-2.5 text-sm text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 mb-6">
                <li className="flex items-start gap-2">
                  <span className="text-[#2076aa] dark:text-[#31b1ff] font-bold">/</span>
                  <span><strong className="text-[#1e1d1d] dark:text-white">Acesso Rápido:</strong> Digite o nome do estudante e entre com o código da sala sem necessidade de senha ou cadastro.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#2076aa] dark:text-[#31b1ff] font-bold">/</span>
                  <span><strong className="text-[#1e1d1d] dark:text-white">Votação em Duas Etapas:</strong> Primeiro classifique entre esforço ou dependência; em seguida, escolha a justificativa fundamentada.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#2076aa] dark:text-[#31b1ff] font-bold">/</span>
                  <span><strong className="text-[#1e1d1d] dark:text-white">Reflexão Coletiva:</strong> Acompanhe a distribuição da turma em gráficos formativos sem exposição de erros individuais.</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('student')}
              className="inline-flex items-center justify-between text-sm font-bold text-[#2076aa] dark:text-[#31b1ff] hover:text-[#1e1d1d] dark:hover:text-white pt-4 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 cursor-pointer transition-colors"
            >
              <span>Acessar Entrada do Aluno</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Box Professor */}
          <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 shadow-xs flex flex-col justify-between hover:border-[#ce66ff] transition-all hover:shadow-md">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#1e1d1d] dark:bg-[#2a2929] border dark:border-[#c8ff00]/40 text-[#c8ff00] flex items-center justify-center mb-4">
                <Shield className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                Área do Professor
              </h2>
              <p className="text-sm sm:text-base text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 leading-relaxed mb-4">
                Configure salas customizadas e conduza a reflexão em tempo real:
              </p>
              <ul className="space-y-2.5 text-sm text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 mb-6">
                <li className="flex items-start gap-2">
                  <span className="text-[#9a4cbf] dark:text-[#ce66ff] font-bold">/</span>
                  <span><strong className="text-[#1e1d1d] dark:text-white">Customização Completa:</strong> Escolha quantidade de cenários, tempo de cronômetro, foco pedagógico e reviravoltas.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#9a4cbf] dark:text-[#ce66ff] font-bold">/</span>
                  <span><strong className="text-[#1e1d1d] dark:text-white">Condução da Dinâmica:</strong> Avance etapas com segurança, pause quando necessário e gerencie os participantes ao vivo.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#9a4cbf] dark:text-[#ce66ff] font-bold">/</span>
                  <span><strong className="text-[#1e1d1d] dark:text-white">Relatório e Gráficos:</strong> Veja o ranking da turma e analise os gráficos de distribuição por cenário após o encerramento.</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('teacher')}
              className="inline-flex items-center justify-between text-sm font-bold text-[#9a4cbf] dark:text-[#ce66ff] hover:text-[#1e1d1d] dark:hover:text-white pt-4 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 cursor-pointer transition-colors"
            >
              <span>Acessar Painel do Educador</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
