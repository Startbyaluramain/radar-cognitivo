/**
 * Radar Cognitivo - Tutorial da Dinâmica em Sala de Aula (3 Passos)
 */

import React, { useState } from 'react';
import { X, Brain, Users, BarChart3, ArrowRight, Check } from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(1);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1e1d1d]/70 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20">
        <div className="h-1 w-full start-em-strip" aria-hidden="true" />
        <div className="p-6 sm:p-8">
          {/* Cabeçalho */}
          <div className="flex items-center justify-between pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-[#2076aa] dark:text-[#31b1ff]">
              <span>Passo {currentStep} de 3</span>
              <span aria-hidden="true" className="text-[#1e1d1d]/30 dark:text-[#f4f4f4]/30">/</span>
              <span className="text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">Dinâmica da Turma</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#1e1d1d]/60 dark:text-[#f4f4f4]/60 hover:text-[#1e1d1d] dark:hover:text-white hover:bg-[#f4f4f4] dark:hover:bg-[#2a2929] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] cursor-pointer"
              aria-label="Fechar tutorial"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Conteúdo dos 3 Passos */}
          <div className="py-6 min-h-[240px]">
            {currentStep === 1 && (
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#1e1d1d] dark:bg-[#2a2929] text-[#c8ff00] flex items-center justify-center mb-4 border dark:border-[#c8ff00]/40">
                  <Brain className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 id="tutorial-title" className="font-display text-xl sm:text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                  1. Quem raciocina, verifica e decide?
                </h2>
                <p className="text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 text-sm sm:text-base leading-relaxed mb-4">
                  O uso de tecnologia ou inteligência artificial não é automaticamente ruim nem bom.
                  O foco da análise é a ação descrita: <strong className="text-[#1e1d1d] dark:text-white">quem liderou o esforço intelectual?</strong>
                </p>
                <div className="space-y-2.5 text-sm text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                  <div className="flex items-start gap-2 bg-[#31b1ff]/15 dark:bg-[#31b1ff]/20 p-3 rounded-xl border border-[#31b1ff]/40">
                    <span className="font-bold text-[#2076aa] dark:text-[#31b1ff] whitespace-nowrap">Esforço cognitivo:</span>
                    <span>O estudante mantém a autoria, elabora as hipóteses, checa os fatos e decide ativamente.</span>
                  </div>
                  <div className="flex items-start gap-2 bg-[#ffcd40]/25 dark:bg-[#ffcd40]/15 p-3 rounded-xl border border-[#ffcd40]/60">
                    <span className="font-bold text-[#1e1d1d] dark:text-[#ffcd40] whitespace-nowrap">Dependência cognitiva:</span>
                    <span>O estudante transfere a elaboração ou o julgamento para a ferramenta sem crivo crítico.</span>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#31b1ff] text-[#1e1d1d] flex items-center justify-center mb-4">
                  <Users className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 id="tutorial-title" className="font-display text-xl sm:text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                  2. Entrada Rápida e Sem Cadastro
                </h2>
                <p className="text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 text-sm sm:text-base leading-relaxed mb-4">
                  Em sala de aula, a interação é direta e acolhedora:
                </p>
                <ol className="space-y-3 text-sm text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                  <li className="flex items-start gap-2.5">
                    <span className="font-display font-bold text-[#2076aa] dark:text-[#31b1ff]">1.</span>
                    <span><strong className="text-[#1e1d1d] dark:text-white">Código de Sala:</strong> O professor projeta o código de 6 caracteres na lousa (ex: RAD742).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-display font-bold text-[#2076aa] dark:text-[#31b1ff]">2.</span>
                    <span><strong className="text-[#1e1d1d] dark:text-white">Nome do Estudante:</strong> Cada aluno informa seu nome para participar, sem necessidade de e-mail ou senha pessoal.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-display font-bold text-[#2076aa] dark:text-[#31b1ff]">3.</span>
                    <span><strong className="text-[#1e1d1d] dark:text-white">Sincronização ao Vivo:</strong> A tela avança automaticamente conforme o professor comanda a rodada.</span>
                  </li>
                </ol>
              </div>
            )}

            {currentStep === 3 && (
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#ce66ff] text-[#1e1d1d] flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 id="tutorial-title" className="font-display text-xl sm:text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                  3. Revelação Agregada e Debate Formativo
                </h2>
                <p className="text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 text-sm sm:text-base leading-relaxed mb-4">
                  Priorizamos a reflexão coletiva sobre rankings ou notas individuais:
                </p>
                <div className="space-y-2.5 text-sm text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                  <div className="p-3 bg-[#f4f4f4] dark:bg-[#161515] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
                    <strong className="text-[#1e1d1d] dark:text-white">Sem Exposição:</strong> As respostas individuais nunca são exibidas publicamente na turma.
                  </div>
                  <div className="p-3 bg-[#f4f4f4] dark:bg-[#161515] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
                    <strong className="text-[#1e1d1d] dark:text-white">Gráficos Agregados:</strong> O projetor mostra a porcentagem e contagem de votos da sala inteira.
                  </div>
                  <div className="p-3 bg-[#f4f4f4] dark:bg-[#161515] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
                    <strong className="text-[#1e1d1d] dark:text-white">Meta Coletiva:</strong> A turma trabalha junta para atingir a meta formativa estabelecida pelo professor.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Rodapé com botões */}
          <div className="flex items-center justify-between pt-4 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-semibold text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 hover:text-[#1e1d1d] dark:hover:text-white transition-colors py-2 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] cursor-pointer"
            >
              Pular Tutorial
            </button>
            <div className="flex items-center gap-2">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(s => s - 1)}
                  className="px-3.5 py-2 text-sm font-semibold text-[#1e1d1d] dark:text-[#f4f4f4] hover:bg-[#f4f4f4] dark:hover:bg-[#2a2929] rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] cursor-pointer"
                >
                  Voltar
                </button>
              )}
              {currentStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(s => s + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-[#1e1d1d] bg-[#31b1ff] hover:bg-[#50deff] rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e1d1d] cursor-pointer"
                >
                  <span>Próximo</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-[#f4f4f4] bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 dark:bg-[#31b1ff] dark:text-[#1e1d1d] rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] cursor-pointer"
                >
                  <Check className="w-4 h-4 text-[#c8ff00] dark:text-[#1e1d1d]" aria-hidden="true" />
                  <span>Entendi</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
