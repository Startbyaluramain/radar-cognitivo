/**
 * Radar Cognitivo - Painel do Educador e Condução de Sala ao Vivo
 * 
 * Permite criação de salas customizadas (quantidade de cenários, cronômetro e meta coletiva).
 * Conduz rodadas em tempo real com máquina de estados autoritativa, gráficos de distribuição
 * acessíveis com percentuais e, ao finalizar, exibição do ranking geral e consulta detalhada
 * do desempenho dos estudantes por cenário com gráficos.
 * 
 * Sem alertas nativos (alert/confirm) para total compatibilidade com iframes.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Users, RotateCcw, CheckCircle2, Trophy, BarChart3,
  X, ArrowRight, Check, Clock, Sliders, Target, AlertTriangle, Monitor, FileText
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { P2PRoomHost } from '../engine/p2pHost';
import { P2PLiveRoomState } from '../engine/p2pTypes';
import { MascotAvatar } from './MascotAvatar';
import { MascotPodium } from './MascotPodium';
import { generateRoundReportPdf } from '../utils/pdfReport';

interface TeacherDashboardProps {
  onBack: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onBack }) => {
  // Customizações da Criação de Sala
  const [roomCardCount, setRoomCardCount] = useState<number>(8);
  const [roomTimer, setRoomTimer] = useState<number>(0);
  const [roomGoal, setRoomGoal] = useState<number>(80);
  const [createErrorMsg, setCreateErrorMsg] = useState<string>('');

  // Estado da Sala Ativa
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [liveState, setLiveState] = useState<P2PLiveRoomState | null>(null);
  const [, setP2pStatus] = useState<'idle' | 'connecting' | 'ready' | 'error'>('idle');

  // Modal de confirmação para encerrar sala (evita window.confirm no iframe)
  const [showCloseModal, setShowCloseModal] = useState<boolean>(false);
  const [isClosingRoom, setIsClosingRoom] = useState<boolean>(false);

  // Cronômetro do Professor
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Aba da tela de encerramento: ranking ou cenários com gráficos
  const [finishedViewTab, setFinishedViewTab] = useState<'ranking' | 'scenarios'>('ranking');
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState<number>(0);

  // Modal de emissão do Relatório em PDF (exige Escola e Turma obrigatórios)
  const [showPdfModal, setShowPdfModal] = useState<boolean>(false);
  const [pdfSchoolName, setPdfSchoolName] = useState<string>('');
  const [pdfClassName, setPdfClassName] = useState<string>('');
  const [pdfFormError, setPdfFormError] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  const hostRef = useRef<P2PRoomHost | null>(null);

  // Contagem regressiva sincronizada com o prazo da rodada
  useEffect(() => {
    if ((liveState?.phase === 'classifying' || liveState?.phase === 'justifying') && liveState?.phaseDeadline) {
      const update = () => {
        const remaining = Math.max(0, Math.ceil((liveState.phaseDeadline! - Date.now()) / 1000));
        setCountdown(remaining);
      };
      update();
      const interval = setInterval(update, 500);
      return () => clearInterval(interval);
    } else {
      setCountdown(null);
    }
  }, [liveState?.phase, liveState?.phaseDeadline]);

  // Cronômetro decorrido quando a sala não possui limite de tempo fixo
  useEffect(() => {
    if (liveState?.phase === 'classifying' || liveState?.phase === 'justifying') {
      setElapsedSeconds(0);
      const interval = setInterval(() => {
        setElapsedSeconds(s => s + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [liveState?.currentRoundIndex, liveState?.phase]);

  const formatElapsed = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCreateRoom = () => {
    setCreateErrorMsg('');
    try {
      if (hostRef.current) {
        hostRef.current.destroy();
      }

      const host = new P2PRoomHost(
        {
          cardCount: roomCardCount,
          timerDuration: roomTimer,
          goal: roomGoal,
          mode: 'classification',
          scenarioFocus: 'balanced'
        },
        (state) => {
          setLiveState(state);
        },
        (status, errorMsg) => {
          setP2pStatus(status);
          if (errorMsg) {
            setCreateErrorMsg(errorMsg);
          }
        }
      );

      hostRef.current = host;
      setActiveRoomCode(host.roomCode);
      setSelectedScenarioIndex(0);
      setFinishedViewTab('ranking');
      setShowCloseModal(false);
    } catch (e: any) {
      setCreateErrorMsg(e?.message || 'Erro ao inicializar sala P2P.');
    }
  };

  const handleAdvancePhase = (targetPhase?: any) => {
    if (!hostRef.current) return;
    hostRef.current.advancePhase(targetPhase);
  };

  const handleTogglePause = () => {
    if (!hostRef.current) return;
    hostRef.current.togglePause();
  };

  const handleReopenCurrentRound = () => {
    if (!hostRef.current) return;
    hostRef.current.reopenCurrentRound();
  };

  const handleKickParticipant = (nick: string) => {
    if (!hostRef.current) return;
    hostRef.current.kickParticipant(nick);
  };

  // Encerramento da sala confirmado pelo professor no modal (funciona sem window.confirm)
  const handleConfirmCloseRoom = () => {
    if (!hostRef.current) return;
    setIsClosingRoom(true);
    hostRef.current.finishRoom();
    setIsClosingRoom(false);
    setShowCloseModal(false);
  };

  // Iniciar nova sala / Abrir outra sala: reseta o estado imediatamente
  const handleStartNewRoom = () => {
    if (hostRef.current) {
      hostRef.current.destroy();
      hostRef.current = null;
    }
    setActiveRoomCode(null);
    setLiveState(null);
    setSelectedScenarioIndex(0);
    setFinishedViewTab('ranking');
    setShowCloseModal(false);
    setShowPdfModal(false);
    setPdfFormError('');
    setCreateErrorMsg('');
  };

  const handleOpenPdfModal = () => {
    setPdfFormError('');
    setShowPdfModal(true);
  };

  const handleEmitPdfReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveState) return;

    const cleanSchool = pdfSchoolName.trim();
    const cleanClass = pdfClassName.trim();
    if (!cleanSchool || !cleanClass) {
      setPdfFormError('Preencha os campos obrigatórios Nome da Escola e Turma para emitir o relatório.');
      return;
    }

    setPdfFormError('');
    setIsGeneratingPdf(true);
    try {
      await generateRoundReportPdf(liveState, {
        schoolName: cleanSchool,
        className: cleanClass
      });
      setShowPdfModal(false);
    } catch (err: any) {
      setPdfFormError(err?.message || 'Não foi possível gerar o relatório em PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Gera a URL dinâmica da sala para o QR Code (compatível automaticamente com GitHub Pages, subpastas ou domínio próprio)
  const getJoinUrl = () => {
    if (typeof window === 'undefined' || !activeRoomCode) return '';
    const origin = window.location.origin;
    const cleanPath = window.location.pathname.replace(/\/index\.html$/i, '/');
    return `${origin}${cleanPath}?room=${activeRoomCode}`;
  };

  useEffect(() => {
    return () => {
      if (hostRef.current) {
        hostRef.current.destroy();
      }
    };
  }, []);

  // Lista de cenários com desempenho detalhado retornados pelo servidor
  const scenariosData = liveState?.scenariosSummary || [];

  const renderScenarioChartsContent = () => {
    if (!scenariosData || scenariosData.length === 0) {
      return (
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-8 border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 text-center text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
          Nenhum dado detalhado por cenário disponível para esta sala ainda.
        </div>
      );
    }

    const sc = scenariosData[selectedScenarioIndex] || scenariosData[0];
    if (!sc) return null;

    const totalAnswers = sc.totalAnswers || 0;
    const esforcoVotes = sc.categoryDistribution?.esforco || 0;
    const dependenciaVotes = sc.categoryDistribution?.dependencia || 0;
    const esforcoPercent = totalAnswers > 0 ? Math.round((esforcoVotes / totalAnswers) * 100) : 0;
    const dependenciaPercent = totalAnswers > 0 ? Math.round((dependenciaVotes / totalAnswers) * 100) : 0;
    const justifications = sc.justifications || [];

    return (
      <div className="space-y-6">
        {/* Seletor de Cenários */}
        <div className="flex flex-wrap gap-2 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
          {scenariosData.map((sItem: any, idx: number) => {
            const hasVotes = (sItem.totalAnswers || 0) > 0;
            return (
              <button
                key={sItem.cardId || idx}
                type="button"
                onClick={() => setSelectedScenarioIndex(idx)}
                className={`px-3.5 py-2 rounded-lg text-sm font-display font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedScenarioIndex === idx
                    ? 'bg-[#1e1d1d] text-[#c8ff00] shadow-xs dark:bg-[#31b1ff] dark:text-[#1e1d1d]'
                    : 'bg-[#f4f4f4] dark:bg-[#141313] text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/20 hover:border-[#1e1d1d]/30 dark:hover:border-[#31b1ff]'
                }`}
              >
                <span>Cenário {idx + 1}</span>
                {hasVotes && (
                  <span className={`w-1.5 h-1.5 rounded-xs ${selectedScenarioIndex === idx ? 'bg-[#31b1ff] dark:bg-[#1e1d1d]' : 'bg-[#2076aa] dark:bg-[#31b1ff]'}`} />
                )}
              </button>
            );
          })}
        </div>

        {/* Exibição do Cenário Selecionado */}
        <div className="space-y-6 pt-2">
          {/* Card do Cenário */}
          <div className="p-5 bg-[#f4f4f4] dark:bg-[#141313] rounded-2xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <span className="font-display text-sm font-bold text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 uppercase tracking-wider tabular-nums">
                Cenário {selectedScenarioIndex + 1} de {scenariosData.length}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {sc.accuracyPercent !== undefined && (
                  <span
                    className={`font-display text-xs sm:text-sm font-bold px-2.5 py-1 rounded-lg border tabular-nums ${
                      sc.goalMet
                        ? 'bg-[#1e1d1d] text-[#c8ff00] border-[#1e1d1d] dark:border-[#c8ff00]/50'
                        : 'bg-[#ffcd40]/35 dark:bg-[#ffcd40]/20 text-[#1e1d1d] dark:text-[#ffcd40] border-[#ffcd40]'
                    }`}
                  >
                    {sc.goalMet ? '✓ Meta Atingida' : 'Abaixo da Meta'} ({sc.accuracyPercent}%)
                  </span>
                )}
                <span
                  className={`text-xs sm:text-sm font-bold px-2.5 py-1 rounded-lg border ${
                    sc.expectedCategory === 'esforco'
                      ? 'bg-[#31b1ff]/20 text-[#1e1d1d] dark:text-[#f4f4f4] border-[#31b1ff]'
                      : 'bg-[#ffcd40]/35 dark:bg-[#ffcd40]/20 text-[#1e1d1d] dark:text-[#ffcd40] border-[#ffcd40]'
                  }`}
                >
                  Gabarito: {sc.expectedCategory === 'esforco' ? 'Esforço Cognitivo' : 'Dependência Cognitiva'}
                </span>
              </div>
            </div>
            <p className="text-base sm:text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
              "{sc.text || sc.scenarioText}"
            </p>
          </div>

          {/* GRÁFICO 1: DISTRIBUIÇÃO DAS RESPOSTAS DE CLASSIFICAÇÃO */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] uppercase tracking-wider">
              Gráfico 1: Votos de Classificação da Turma ({totalAnswers} respostas)
            </h4>

            {/* Barra Esforço */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs sm:text-sm font-semibold text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#31b1ff] border border-[#1e1d1d]/20" />
                  <span>Esforço Cognitivo</span>
                  {sc.expectedCategory === 'esforco' && (
                    <span className="font-display text-xs font-bold text-[#2076aa] dark:text-[#31b1ff]">
                      · Gabarito
                    </span>
                  )}
                </span>
                <span className="tabular-nums font-bold">
                  {esforcoVotes} votos ({esforcoPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-4 rounded-lg overflow-hidden">
                <div
                  className="bg-[#31b1ff] h-full transition-all duration-500"
                  style={{ width: `${esforcoPercent}%` }}
                />
              </div>
            </div>

            {/* Barra Dependência */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs sm:text-sm font-semibold text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#ffcd40] border border-[#1e1d1d]/20" />
                  <span>Dependência Cognitiva</span>
                  {sc.expectedCategory === 'dependencia' && (
                    <span className="font-display text-xs font-bold text-[#9a4cbf] dark:text-[#ce66ff]">
                      · Gabarito
                    </span>
                  )}
                </span>
                <span className="tabular-nums font-bold">
                  {dependenciaVotes} votos ({dependenciaPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-4 rounded-lg overflow-hidden">
                <div
                  className="bg-[#ffcd40] h-full transition-all duration-500"
                  style={{ width: `${dependenciaPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* GRÁFICO 2: DISTRIBUIÇÃO DAS RESPOSTAS DE JUSTIFICATIVAS */}
          <div className="space-y-4 pt-4 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <h4 className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] uppercase tracking-wider">
              {sc.hasJustification === false
                ? 'Etapa de Justificativa'
                : 'Gráfico 2: Desempenho e Escolha das Alternativas de Justificativa'}
            </h4>

            {sc.hasJustification === false ? (
              <div className="p-4 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 text-xs sm:text-sm text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80">
                <span className="font-bold text-[#1e1d1d] dark:text-white">Alternância Pedagógica: </span>
                Esta rodada não possuiu etapa de justificativa. A pontuação máxima da classificação foi de 100 pontos para os estudantes.
              </div>
            ) : (
              <div className="space-y-3">
                {justifications.map((just: any, jIdx: number) => {
                  const votes = just.votes || 0;
                  const percent = just.percent || 0;
                  return (
                    <div
                      key={just.id || jIdx}
                      className={`p-4 rounded-xl border text-xs sm:text-sm space-y-2 transition-all ${
                        just.isExpected
                          ? 'border-[#31b1ff] bg-[#31b1ff]/10 dark:bg-[#31b1ff]/15'
                          : 'border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 bg-white dark:bg-[#242323]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <span className="w-6 h-6 rounded bg-[#1e1d1d] text-[#f4f4f4] font-display font-bold flex items-center justify-center shrink-0 text-xs">
                            {String.fromCharCode(65 + jIdx)}
                          </span>
                          <span className="font-semibold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
                            {just.text}
                          </span>
                        </div>
                        <div className="shrink-0 text-right">
                          {just.isExpected ? (
                            <span className="inline-flex items-center gap-1 font-display text-xs font-bold px-2 py-0.5 rounded bg-[#1e1d1d] text-[#c8ff00]">
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Esperada</span>
                            </span>
                          ) : (
                            <span className="font-display text-xs font-semibold text-[#1e1d1d]/60 dark:text-[#f4f4f4]/70 bg-[#f4f4f4] dark:bg-[#141313] px-2 py-0.5 rounded">
                              Distrator
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Barra de Votos para esta Justificativa */}
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-xs text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                          <span>Votos da Turma:</span>
                          <span className="font-bold tabular-nums">
                            {votes} votos ({percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-3 rounded-lg overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${
                              just.isExpected ? 'bg-[#31b1ff]' : 'bg-[#1e1d1d]/30 dark:bg-[#f4f4f4]/30'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                      {/* Explicação Pedagógica da Alternativa */}
                      {just.explanation && (
                        <div className="text-xs text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 pt-1 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                          <strong className="text-[#1e1d1d] dark:text-white">Motivo Pedagógico:</strong> {just.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Caixa de Feedback Síntese Pedagógica */}
          {sc.shortExplanation && (
            <div className="p-4 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 text-xs sm:text-sm text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85 space-y-1">
              <div className="font-display font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                Síntese Didática do Cenário:
              </div>
              <p>{sc.shortExplanation}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Modal In-App para Confirmação de Encerramento de Sala */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 bg-[#1e1d1d]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20">
            <div className="h-1 w-full start-em-strip" aria-hidden="true" />
            <div className="p-6 sm:p-7 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#f80000] text-[#f4f4f4] flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="text-center">
                <h3 className="font-display text-xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                  Encerrar Sala ao Vivo?
                </h3>
                <p className="text-xs sm:text-sm text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 mt-1 leading-relaxed">
                  A atividade será concluída agora e o relatório com o ranking final dos estudantes e desempenho por cenário será disponibilizado imediatamente.
                </p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  disabled={isClosingRoom}
                  className="flex-1 py-3 text-xs sm:text-sm font-semibold text-[#1e1d1d] dark:text-[#f4f4f4] bg-[#f4f4f4] dark:bg-[#2a2929] hover:bg-[#1e1d1d]/10 dark:hover:bg-[#3a3939] rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCloseRoom}
                  disabled={isClosingRoom}
                  className="flex-1 py-3 text-xs sm:text-sm font-bold text-[#f4f4f4] bg-[#f80000] hover:bg-[#e20000] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {isClosingRoom ? 'Encerrando...' : 'Sim, Encerrar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal In-App para Emissão do Relatório Pedagógico em PDF */}
      {showPdfModal && (
        <div className="fixed inset-0 z-50 bg-[#1e1d1d]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20">
            <div className="h-1 w-full start-em-strip" aria-hidden="true" />
            <form onSubmit={handleEmitPdfReport} className="p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#1e1d1d] text-[#c8ff00] dark:bg-[#31b1ff] dark:text-[#1e1d1d] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                      Emitir Relatório em PDF
                    </h3>
                    <p className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
                      Sala {activeRoomCode} · {liveState?.participantsCount || 0} estudantes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  className="p-1.5 rounded-lg text-[#1e1d1d]/55 dark:text-[#f4f4f4]/60 hover:bg-[#f4f4f4] dark:hover:bg-[#2a2929] cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 leading-relaxed">
                Informe a escola e a turma para gerar o documento oficial com pódio, classificação final e os votos individuais por cenário (exibidos apenas no PDF).
              </p>

              {pdfFormError && (
                <div className="p-3 bg-[#f80000]/10 dark:bg-[#f80000]/20 border border-[#f80000]/35 text-[#e20000] dark:text-[#ff7b7b] text-xs rounded-xl font-semibold">
                  {pdfFormError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label htmlFor="pdf-school-input" className="block font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-1.5">
                    Nome da Escola <span className="text-[#e20000] dark:text-[#ff7b7b]">*</span>
                  </label>
                  <input
                    id="pdf-school-input"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Ex: E.E. Prof. Carlos Drummond"
                    value={pdfSchoolName}
                    onChange={(e) => setPdfSchoolName(e.target.value)}
                    className="w-full p-3 text-sm bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/20 dark:border-[#f4f4f4]/25 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] text-[#1e1d1d] dark:text-[#f4f4f4]"
                  />
                </div>

                <div>
                  <label htmlFor="pdf-class-input" className="block font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-1.5">
                    Turma <span className="text-[#e20000] dark:text-[#ff7b7b]">*</span>
                  </label>
                  <input
                    id="pdf-class-input"
                    type="text"
                    required
                    maxLength={40}
                    placeholder="Ex: 2º Ano B - Manhã"
                    value={pdfClassName}
                    onChange={(e) => setPdfClassName(e.target.value)}
                    className="w-full p-3 text-sm bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/20 dark:border-[#f4f4f4]/25 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] text-[#1e1d1d] dark:text-[#f4f4f4]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  disabled={isGeneratingPdf}
                  className="flex-1 py-3 text-xs sm:text-sm font-semibold text-[#1e1d1d] dark:text-[#f4f4f4] bg-[#f4f4f4] dark:bg-[#2a2929] hover:bg-[#1e1d1d]/10 dark:hover:bg-[#3a3939] rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingPdf}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold text-[#1e1d1d] bg-[#c8ff00] hover:bg-[#d8ff4d] disabled:opacity-60 rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>{isGeneratingPdf ? 'Gerando PDF...' : 'Baixar PDF'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Topo do Painel */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 mb-8">
        <div>
          <div className="font-display text-sm font-bold uppercase tracking-widest mb-1 text-[#9a4cbf] dark:text-[#ce66ff]">
            Ambiente Pedagógico do Educador
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] tracking-tight">
            Painel de Condução e Análise Coletiva
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {activeRoomCode && (
            <>
              {liveState?.phase !== 'finished' ? (
                <button
                  type="button"
                  onClick={() => setShowCloseModal(true)}
                  className="px-4 py-2 text-xs sm:text-sm font-bold text-[#e20000] dark:text-[#ff7b7b] bg-[#f80000]/10 hover:bg-[#f80000]/15 border border-[#f80000]/30 rounded-xl transition-colors cursor-pointer"
                >
                  Encerrar Sala
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartNewRoom}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-[#1e1d1d] bg-[#31b1ff] hover:bg-[#50deff] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Iniciar Nova Sala</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1e1d1d]/80 dark:text-[#f4f4f4]/85 hover:text-[#1e1d1d] dark:hover:text-white bg-white dark:bg-[#1e1d1d] border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl transition-colors cursor-pointer"
          >
            Voltar ao Início
          </button>
        </div>
      </div>

      {/* ÁREA PRINCIPAL DO PROFESSOR */}
      <div>
        {!activeRoomCode ? (
          /* ========================================================================= */
          /* FORMULÁRIO DE CRIAÇÃO DE NOVA SALA                                        */
          /* ========================================================================= */
          <div className="max-w-xl mx-auto bg-white dark:bg-[#1e1d1d] rounded-2xl overflow-hidden border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm">
            <div className="h-1 w-full start-em-strip" aria-hidden="true" />
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                <div className="w-10 h-10 rounded-xl bg-[#1e1d1d] dark:bg-[#2a2929] border dark:border-[#c8ff00]/40 flex items-center justify-center text-[#c8ff00]">
                  <Sliders className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                    Configurar e Abrir Nova Sala
                  </h2>
                  <p className="text-xs sm:text-sm text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">
                    Configure a dinâmica e gere um código seguro para a sua turma participar.
                  </p>
                </div>
              </div>

              {createErrorMsg && (
                <div className="p-3 bg-[#f80000]/10 dark:bg-[#f80000]/20 border border-[#f80000]/30 text-[#e20000] dark:text-[#ff7b7b] text-xs sm:text-sm rounded-xl font-semibold">
                  {createErrorMsg}
                </div>
              )}

              <div className="space-y-6">
                {/* 1. Quantidade de Cenários */}
                <div>
                  <label className="block font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                    1. Quantidade de Cenários na Rodada:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { count: 4, label: '4 Cenários', sub: 'Aquecimento rápido' },
                      { count: 8, label: '8 Cenários', sub: 'Padrão recomendado' },
                      { count: 12, label: '12 Cenários', sub: 'Dinâmica aprofundada' },
                      { count: 16, label: '16 Cenários', sub: 'Banco completo' }
                    ].map(opt => (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => setRoomCardCount(opt.count)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          roomCardCount === opt.count
                            ? 'border-[#1e1d1d] dark:border-[#31b1ff] bg-[#31b1ff]/20 font-bold text-[#1e1d1d] dark:text-[#f4f4f4] ring-2 ring-[#31b1ff] shadow-xs'
                            : 'border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 bg-white dark:bg-[#242323] text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 hover:border-[#31b1ff]'
                        }`}
                      >
                        <div className="font-display text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/65 mt-0.5">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Cronômetro por Etapa */}
                <div>
                  <label className="block font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-2">
                    2. Cronômetro por Etapa (Classificação & Justificativa):
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { sec: 0, label: 'Livre', sub: 'Sem limite' },
                      { sec: 15, label: '15s', sub: 'Dinâmico' },
                      { sec: 30, label: '30s', sub: 'Equilibrado' },
                      { sec: 45, label: '45s', sub: 'Reflexivo' },
                      { sec: 60, label: '60s', sub: 'Aprofundado' }
                    ].map(t => (
                      <button
                        key={t.sec}
                        type="button"
                        onClick={() => setRoomTimer(t.sec)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          roomTimer === t.sec
                            ? 'border-[#1e1d1d] dark:border-[#ffcd40] bg-[#ffcd40]/35 dark:bg-[#ffcd40]/20 font-bold text-[#1e1d1d] dark:text-[#ffcd40] ring-2 ring-[#ffcd40] shadow-xs'
                            : 'border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 bg-white dark:bg-[#242323] text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80 hover:border-[#ffcd40]'
                        }`}
                      >
                        <div className="font-display text-sm font-bold">{t.label}</div>
                        <div className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/65">{t.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Meta Coletiva da Turma */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-[#2076aa] dark:text-[#31b1ff]" aria-hidden="true" />
                      <span>3. Meta Formativa Coletiva da Sala:</span>
                    </label>
                    <span className="font-display text-sm font-bold text-[#2076aa] dark:text-[#31b1ff] tabular-nums">
                      {roomGoal}% de acerto
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    step={5}
                    value={roomGoal}
                    onChange={(e) => setRoomGoal(Number(e.target.value))}
                    className="w-full accent-[#31b1ff]"
                  />
                  <div className="flex justify-between text-xs text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 mt-1">
                    <span>50% (Iniciante)</span>
                    <span>75% (Equilibrado)</span>
                    <span>100% (Excelência Crítica)</span>
                  </div>
                </div>

                {/* Botão de Criação */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    className="w-full py-4 bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 dark:bg-[#31b1ff] dark:hover:bg-[#50deff] text-[#f4f4f4] dark:text-[#1e1d1d] text-sm font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Monitor className="w-4 h-4 text-[#c8ff00] dark:text-[#1e1d1d]" aria-hidden="true" />
                    <span>Criar Sala</span>
                    <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : liveState?.phase === 'lobby' ? (
          /* ========================================================================= */
          /* SALA CRIADA: EXIBIÇÃO DO CÓDIGO DE ACESSO PARA OS ALUNOS                  */
          /* ========================================================================= */
          <div className="space-y-8 max-w-4xl mx-auto">
            {/* Bloco Projetor Principal */}
            <div className="bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] rounded-2xl overflow-hidden text-center shadow-2xl border-2 border-[#1e1d1d] dark:border-[#f4f4f4]/20 relative">
              <div className="h-1.5 w-full start-em-strip" aria-hidden="true" />
              <div className="p-6 sm:p-10">
                <div className="space-y-2 mb-6">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#f4f4f4]">
                    Conecte-se pelo QR Code ou Digite o Código
                  </h2>
                  <p className="text-[#f4f4f4]/80 text-sm max-w-lg mx-auto">
                    Aponte a câmera do celular para o QR Code ou acesse pelo computador com o código da sala:
                  </p>
                </div>

                {/* QR Code e Código de Acesso Lado a Lado */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-4 p-5 bg-black/40 rounded-2xl border border-[#f4f4f4]/15 max-w-2xl mx-auto">
                  {/* QR Code SVG */}
                  <div className="p-3 bg-white rounded-xl shadow-lg shrink-0">
                    <QRCodeSVG
                      value={getJoinUrl()}
                      size={140}
                      level="M"
                      includeMargin={false}
                    />
                    <div className="font-display text-xs text-[#1e1d1d] font-bold mt-1.5 text-center">
                      Escanear p/ Entrar
                    </div>
                  </div>

                  {/* Código Gigante para Projeção no Telão */}
                  <div className="text-center sm:text-left space-y-3">
                    <div className="font-display text-sm uppercase tracking-wider text-[#31b1ff] font-bold">
                      Código PIN da Sala:
                    </div>
                    <div className="bg-[#1e1d1d] border-2 border-[#31b1ff]/70 rounded-xl px-6 py-3 shadow-inner inline-block">
                      <span className="text-5xl sm:text-6xl md:text-7xl font-bold font-mono tracking-widest text-[#c8ff00] select-all">
                        {activeRoomCode}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Passos rápidos de entrada */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 max-w-2xl mx-auto text-left">
                  <div className="p-3.5 rounded-xl bg-black/35 border border-[#f4f4f4]/12">
                    <div className="font-display text-xs sm:text-sm font-bold text-[#31b1ff] uppercase">1. Conectar</div>
                    <div className="text-xs sm:text-sm text-[#f4f4f4]/80 mt-1">Abra o site ou aponte a câmera para o QR Code.</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-black/35 border border-[#f4f4f4]/12">
                    <div className="font-display text-xs sm:text-sm font-bold text-[#ce66ff] uppercase">2. Código / Nome</div>
                    <div className="text-xs sm:text-sm text-[#f4f4f4]/80 mt-1">Confirme o código <strong className="text-[#f4f4f4]">{activeRoomCode}</strong> e digite seu nome.</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-black/35 border border-[#f4f4f4]/12">
                    <div className="font-display text-xs sm:text-sm font-bold text-[#c8ff00] uppercase">3. Interação ao Vivo</div>
                    <div className="text-xs sm:text-sm text-[#f4f4f4]/80 mt-1">Conexão direta em tempo real para a turma.</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Participantes Conectados e Botão de Iniciar Primeira Rodada */}
            <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#31b1ff] text-[#1e1d1d] flex items-center justify-center font-bold">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4] tabular-nums">
                      Estudantes Conectados: {liveState?.participantsCount || 0}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
                      {liveState?.participantsCount && liveState.participantsCount > 0
                        ? 'Estudantes conectados prontos para a atividade.'
                        : 'Aguardando os estudantes digitarem o código de acesso...'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleAdvancePhase('classifying')}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-[#31b1ff] hover:bg-[#50deff] text-[#1e1d1d] text-sm font-bold rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    <span>Iniciar Primeira Rodada</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Lista dos Estudantes */}
              {liveState?.participants && liveState.participants.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {liveState.participants.map((p: any, idx: number) => (
                    <div
                      key={`${p.nickname}-${idx}`}
                      className="flex items-center gap-2 px-3 py-1.5 bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl text-xs sm:text-sm"
                    >
                      <MascotAvatar mascotId={p.mascotId} size="xs" />
                      <span className="font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">{p.nickname}</span>
                      <button
                        type="button"
                        onClick={() => handleKickParticipant(p.nickname)}
                        className="text-[#1e1d1d]/45 dark:text-[#f4f4f4]/50 hover:text-[#e20000] dark:hover:text-[#ff7b7b] p-0.5 cursor-pointer ml-1"
                        title="Remover estudante da sala"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-xs sm:text-sm text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 border-2 border-dashed border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 rounded-xl">
                  Nenhum estudante conectado ainda. Os nomes aparecerão aqui conforme entrarem com o código {activeRoomCode}.
                </div>
              )}
            </div>
          </div>
        ) : liveState?.phase === 'finished' ? (
          /* ========================================================================= */
          /* TELA DE ATIVIDADE FINALIZADA: RANKING E DESEMPENHO POR CENÁRIO COM GRÁFICOS */
          /* ========================================================================= */
          <div className="space-y-6">
            {/* Header de Atividade Finalizada */}
            <div className="bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl border border-[#1e1d1d] dark:border-[#f4f4f4]/20">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-display text-sm uppercase tracking-widest text-[#ffcd40] font-semibold">
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  <span>Atividade Concluída · Sala {activeRoomCode}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4f4f4]">
                  Resultados Finais da Turma
                </h2>
                <p className="text-xs sm:text-sm text-[#f4f4f4]/75">
                  {liveState?.participantsCount || 0} estudantes participaram desta dinâmica ({liveState?.totalRounds || 0} cenários avaliados).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenPdfModal}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#c8ff00] hover:bg-[#d8ff4d] text-[#1e1d1d] text-sm font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Emitir Relatório em PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartNewRoom}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#31b1ff] hover:bg-[#50deff] text-[#1e1d1d] text-sm font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir Outra Sala</span>
                </button>
              </div>
            </div>

            {/* PAINEL DE AVALIAÇÃO DA META FORMATIVA COLETIVA DA SALA */}
            {(() => {
              const targetGoal = liveState?.settings.goal ?? 80;
              const totalScenarios = scenariosData.length;
              let totalVotesCount = 0;
              let totalCorrectVotes = 0;
              let scenariosMeetingGoal = 0;

              scenariosData.forEach((scItem: any) => {
                const votes = scItem.totalAnswers || 0;
                totalVotesCount += votes;
                const correctVotes = scItem.categoryDistribution?.[scItem.expectedCategory] || 0;
                totalCorrectVotes += correctVotes;
                const scAccuracy = votes > 0 ? Math.round((correctVotes / votes) * 100) : 0;
                if (scAccuracy >= targetGoal) {
                  scenariosMeetingGoal++;
                }
              });

              const globalAccuracy = totalVotesCount > 0 ? Math.round((totalCorrectVotes / totalVotesCount) * 100) : 0;
              const isOverallGoalMet = globalAccuracy >= targetGoal;

              return (
                <div
                  className={`p-6 sm:p-7 rounded-2xl border-2 transition-all shadow-sm ${
                    isOverallGoalMet
                      ? 'bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] border-[#c8ff00]/60'
                      : 'bg-white dark:bg-[#1e1d1d] text-[#1e1d1d] dark:text-[#f4f4f4] border-[#ffcd40]'
                  }`}
                >
                  <div className={`flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b ${
                    isOverallGoalMet ? 'border-[#f4f4f4]/15' : 'border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15'
                  }`}>
                    <div className="flex items-start sm:items-center gap-4">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${
                        isOverallGoalMet
                          ? 'bg-[#c8ff00] text-[#1e1d1d]'
                          : 'bg-[#ffcd40] text-[#1e1d1d]'
                      }`}>
                        {isOverallGoalMet ? <CheckCircle2 className="w-8 h-8" aria-hidden="true" /> : <Target className="w-8 h-8" aria-hidden="true" />}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-display text-sm">
                          <span className={`font-bold uppercase tracking-wider ${
                            isOverallGoalMet ? 'text-[#c8ff00]' : 'text-[#9a4cbf] dark:text-[#ce66ff]'
                          }`}>
                            {isOverallGoalMet ? 'Meta Atingida com Sucesso' : 'Oportunidade Formativa'}
                          </span>
                          <span aria-hidden="true" className={isOverallGoalMet ? 'text-[#f4f4f4]/30' : 'text-[#1e1d1d]/30 dark:text-[#f4f4f4]/30'}>/</span>
                          <span className={isOverallGoalMet ? 'text-[#f4f4f4]/75' : 'text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80'}>
                            Meta Fixada: <strong className="tabular-nums">{targetGoal}%</strong>
                          </span>
                        </div>
                        <h3 className={`font-display text-xl sm:text-2xl font-bold leading-tight ${
                          isOverallGoalMet ? 'text-[#f4f4f4]' : 'text-[#1e1d1d] dark:text-[#f4f4f4]'
                        }`}>
                          {isOverallGoalMet
                            ? 'A turma atingiu a Meta Coletiva de Discernimento Crítico!'
                            : 'A turma ficou próxima da meta coletiva estipulada.'}
                        </h3>
                        <p className={`text-xs sm:text-sm max-w-xl leading-relaxed ${
                          isOverallGoalMet ? 'text-[#f4f4f4]/80' : 'text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80'
                        }`}>
                          {isOverallGoalMet
                            ? `Excelente engajamento crítico! A sala atingiu ${globalAccuracy}% de sintonia coletiva na diferenciação entre Esforço Cognitivo e Dependência Cognitiva.`
                            : `A sala alcançou ${globalAccuracy}% de sintonia coletiva contra a meta de ${targetGoal}%. Use os cenários de maior divergência na aba "Desempenho por Cenário" para debater os critérios pedagógicos com a turma.`}
                        </p>
                      </div>
                    </div>

                    {/* Destaque Numérico da Meta */}
                    <div className={`flex items-center gap-4 p-4 rounded-xl border shrink-0 ${
                      isOverallGoalMet
                        ? 'bg-black/40 border-[#f4f4f4]/15'
                        : 'bg-[#f4f4f4] dark:bg-[#141313] border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15'
                    }`}>
                      <div className="text-center px-2">
                        <div className={`font-display text-xs uppercase font-bold tracking-wider ${
                          isOverallGoalMet ? 'text-[#f4f4f4]/65' : 'text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65'
                        }`}>
                          Sintonia da Turma
                        </div>
                        <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                          isOverallGoalMet ? 'text-[#c8ff00]' : 'text-[#e20000] dark:text-[#ff7b7b]'
                        }`}>
                          {globalAccuracy}%
                        </div>
                      </div>
                      <div className={`w-px h-10 ${isOverallGoalMet ? 'bg-[#f4f4f4]/15' : 'bg-[#1e1d1d]/15 dark:bg-[#f4f4f4]/15'}`} />
                      <div className="text-center px-2">
                        <div className={`font-display text-xs uppercase font-bold tracking-wider ${
                          isOverallGoalMet ? 'text-[#f4f4f4]/65' : 'text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65'
                        }`}>
                          Cenários na Meta
                        </div>
                        <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                          isOverallGoalMet ? 'text-[#31b1ff]' : 'text-[#1e1d1d] dark:text-[#f4f4f4]'
                        }`}>
                          {scenariosMeetingGoal}
                          <span className={`text-base font-bold ${isOverallGoalMet ? 'text-[#f4f4f4]/55' : 'text-[#1e1d1d]/50 dark:text-[#f4f4f4]/55'}`}>
                            /{totalScenarios}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Barra Comparativa de Sintonia vs Meta */}
                  <div className="pt-4 space-y-2">
                    <div className={`flex items-center justify-between text-xs sm:text-sm font-semibold ${
                      isOverallGoalMet ? 'text-[#f4f4f4]/85' : 'text-[#1e1d1d]/80 dark:text-[#f4f4f4]/85'
                    }`}>
                      <span>Progresso Coletivo da Sala ({totalCorrectVotes} de {totalVotesCount} votos corretos):</span>
                      <span className="font-mono font-bold tabular-nums">
                        {globalAccuracy}% / {targetGoal}% da meta
                      </span>
                    </div>
                    <div className={`relative w-full h-3.5 rounded-lg overflow-hidden ${
                      isOverallGoalMet ? 'bg-[#f4f4f4]/15' : 'bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15'
                    }`}>
                      <div
                        className={`h-full transition-all duration-700 ${
                          isOverallGoalMet ? 'bg-[#c8ff00]' : 'bg-[#ffcd40]'
                        }`}
                        style={{ width: `${Math.min(globalAccuracy, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Alternância entre Ranking e Desempenho por Cenário com Gráficos */}
            <div className="flex flex-wrap items-center gap-3 border-b border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 pb-3">
              <button
                type="button"
                onClick={() => setFinishedViewTab('ranking')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  finishedViewTab === 'ranking'
                    ? 'bg-[#1e1d1d] text-[#f4f4f4] shadow-xs dark:bg-[#31b1ff] dark:text-[#1e1d1d]'
                    : 'bg-white dark:bg-[#1e1d1d] text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 hover:bg-[#f4f4f4] dark:hover:bg-[#2a2929]'
                }`}
              >
                <Trophy className="w-4 h-4 text-[#ffcd40]" aria-hidden="true" />
                <span>Ranking Geral dos Estudantes</span>
              </button>

              <button
                type="button"
                onClick={() => setFinishedViewTab('scenarios')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  finishedViewTab === 'scenarios'
                    ? 'bg-[#1e1d1d] text-[#f4f4f4] shadow-xs dark:bg-[#31b1ff] dark:text-[#1e1d1d]'
                    : 'bg-white dark:bg-[#1e1d1d] text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 hover:bg-[#f4f4f4] dark:hover:bg-[#2a2929]'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-[#31b1ff] dark:text-[#c8ff00]" aria-hidden="true" />
                <span>Desempenho por Cenário</span>
              </button>
            </div>

            {/* ABA 1: PÓDIO E RANKING DOS ESTUDANTES */}
            {finishedViewTab === 'ranking' && (
              <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-8">
                {liveState?.ranking && liveState.ranking.length > 0 && (
                  <MascotPodium ranking={liveState.ranking} variant="teacher" />
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                      Classificação Final dos Estudantes
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 mt-0.5">
                      Pontuação ponderada acumulada nas rodadas com alternância pedagógica.
                    </p>
                  </div>

                  {liveState?.ranking && liveState.ranking.length > 0 ? (
                    <div className="overflow-x-auto border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse">
                        <thead>
                          <tr className="bg-[#1e1d1d] text-[#f4f4f4] font-display font-bold uppercase tracking-wider text-xs">
                            <th className="py-3 px-3">Pos.</th>
                            <th className="py-3 px-3">Estudante</th>
                            <th className="py-3 px-3 text-center">Classificações</th>
                            <th className="py-3 px-3 text-center">Justificativas</th>
                            <th className="py-3 px-3 text-right">Pontuação Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1e1d1d]/10 dark:divide-[#f4f4f4]/15 font-medium text-[#1e1d1d] dark:text-[#f4f4f4]">
                          {liveState.ranking.map((row: any, idx: number) => (
                            <tr key={`${row.nickname}-${row.rank}-${idx}`} className={row.rank <= 3 ? 'bg-[#ffcd40]/15' : 'hover:bg-[#f4f4f4] dark:hover:bg-[#242323]'}>
                              <td className="py-3.5 px-3 font-mono font-bold">
                                {row.rank === 1 && <span>🥇 1º</span>}
                                {row.rank === 2 && <span>🥈 2º</span>}
                                {row.rank === 3 && <span>🥉 3º</span>}
                                {row.rank > 3 && <span className="text-[#1e1d1d]/65 dark:text-[#f4f4f4]/65">{row.rank}º</span>}
                              </td>
                              <td className="py-3.5 px-3 font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                                <div className="flex items-center gap-2.5">
                                  <MascotAvatar mascotId={row.mascotId} size="xs" />
                                  <span>{row.nickname}</span>
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-center tabular-nums text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80">
                                {row.correctCategoriesCount}/{row.totalClassificationRounds ?? liveState.totalRounds} ({row.categoryPoints} pts)
                              </td>
                              <td className="py-3.5 px-3 text-center tabular-nums text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80">
                                {row.correctJustificationsCount}/{row.totalJustificationRounds ?? liveState.totalJustificationRounds ?? Math.round(liveState.totalRounds / 2)} ({row.justificationPoints} pts)
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono font-bold text-base tabular-nums text-[#2076aa] dark:text-[#31b1ff]">
                                {row.totalScore} pts
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-sm text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65">
                      Nenhum voto computado para gerar ranking.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ABA 2: DESEMPENHO POR CENÁRIO COM GRÁFICOS */}
            {finishedViewTab === 'scenarios' && (
              <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-6">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                    Desempenho da Turma por Cenário Pedagógico
                  </h3>
                  <p className="text-xs sm:text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 mt-0.5">
                    Selecione um cenário para ver a distribuição detalhada de votos e a análise das alternativas com gráficos.
                  </p>
                </div>

                {renderScenarioChartsContent()}
              </div>
            )}
          </div>
        ) : (
          /* ========================================================================= */
          /* CONSOLE ATIVO DO PROFESSOR (RODADAS AO VIVO COM CONTROLE DIRETO)           */
          /* ========================================================================= */
          <div className="space-y-6">
            {/* Faixa Superior com Código Grande e Contadores */}
            <div className="bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl border border-[#1e1d1d] dark:border-[#f4f4f4]/20">
              <div>
                <div className="font-display text-sm uppercase tracking-widest text-[#31b1ff] font-bold mb-1">
                  Código de Acesso para os Alunos Entrarem
                </div>
                <div className="text-5xl sm:text-6xl font-bold font-mono tracking-widest text-[#c8ff00]">
                  {activeRoomCode}
                </div>
                <div className="text-xs sm:text-sm text-[#f4f4f4]/75 mt-2">
                  Acesse o Radar Cognitivo e digite este código na opção "Entrar como Aluno".
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Contador de Tempo do Professor */}
                <div className="bg-black/40 border border-[#f4f4f4]/15 px-4 py-2.5 rounded-xl text-center min-w-[110px]">
                  <div className="font-display text-xs text-[#f4f4f4]/70 uppercase flex items-center justify-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#ffcd40]" aria-hidden="true" />
                    <span>Tempo</span>
                  </div>
                  <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                    countdown !== null && countdown <= 5 ? 'text-[#f80000]' : 'text-[#f4f4f4]'
                  }`}>
                    {countdown !== null
                      ? `${countdown}s`
                      : (liveState?.phase === 'classifying' || liveState?.phase === 'justifying')
                        ? formatElapsed(elapsedSeconds)
                        : '--'}
                  </div>
                </div>

                <div className="bg-black/40 border border-[#f4f4f4]/15 px-4 py-2.5 rounded-xl text-center">
                  <div className="font-display text-xs text-[#f4f4f4]/70 uppercase">Conectados</div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-[#31b1ff] tabular-nums">
                    {liveState?.participantsCount || 0}
                  </div>
                </div>

                <div className="bg-black/40 border border-[#f4f4f4]/15 px-4 py-2.5 rounded-xl text-center">
                  <div className="font-display text-xs text-[#f4f4f4]/70 uppercase">Rodada</div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-[#f4f4f4] tabular-nums">
                    {liveState ? `${liveState.currentRoundIndex + 1}/${liveState.totalRounds}` : '-'}
                  </div>
                </div>
              </div>
            </div>

            {/* Barra de Controle de Fase da Rodada */}
            <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 uppercase">Fase Atual:</span>
                  <span className="font-display text-xs sm:text-sm font-bold px-3 py-1 bg-[#31b1ff]/20 text-[#1e1d1d] dark:text-[#f4f4f4] rounded-lg border border-[#31b1ff]">
                    {liveState?.phase === 'classifying' && (
                      liveState?.hasJustification
                        ? '1. Votação de Classificação'
                        : '1. Votação de Classificação (sem justificativa nesta rodada)'
                    )}
                    {liveState?.phase === 'justifying' && '2. Escolha de Justificativas'}
                    {liveState?.phase === 'revealing' && '3. Revelação de Resultados'}
                  </span>

                  {(liveState?.phase === 'classifying' || liveState?.phase === 'justifying') && (
                    <span className={`text-xs sm:text-sm font-mono font-bold px-3 py-1 rounded-lg border tabular-nums ${
                      countdown !== null && countdown <= 5
                        ? 'bg-[#f80000] text-[#f4f4f4] border-[#f80000]'
                        : 'bg-[#f4f4f4] dark:bg-[#141313] text-[#1e1d1d] dark:text-[#f4f4f4] border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20'
                    }`}>
                      {countdown !== null ? `${countdown}s restantes` : `Tempo: ${formatElapsed(elapsedSeconds)}`}
                    </span>
                  )}

                  {liveState?.isPaused && (
                    <span className="font-display text-xs sm:text-sm font-bold px-2.5 py-1 bg-[#f80000] text-[#f4f4f4] rounded">
                      Pausada
                    </span>
                  )}
                </div>

                {/* Controles de Condução */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#f4f4f4] dark:bg-[#2a2929] hover:bg-[#1e1d1d]/10 dark:hover:bg-[#3a3939] text-[#1e1d1d] dark:text-[#f4f4f4] border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/20 rounded-xl transition-colors cursor-pointer"
                  >
                    {liveState?.isPaused ? 'Despausar' : 'Pausar'}
                  </button>

                  <button
                    type="button"
                    onClick={handleReopenCurrentRound}
                    title="Reabrir votação do cenário atual"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#f4f4f4] dark:bg-[#2a2929] hover:bg-[#1e1d1d]/10 dark:hover:bg-[#3a3939] text-[#1e1d1d] dark:text-[#f4f4f4] border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/20 rounded-xl transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Reabrir</span>
                  </button>

                  {(() => {
                    const isLastRound = (liveState?.currentRoundIndex ?? 0) + 1 >= (liveState?.totalRounds ?? 0);
                    const isFinalAction =
                      (liveState?.phase === 'classifying' && !liveState?.hasJustification && isLastRound) ||
                      (liveState?.phase === 'justifying' && isLastRound) ||
                      (liveState?.phase === 'revealing' && isLastRound);

                    let buttonText = 'Avançar';
                    if (liveState?.phase === 'classifying') {
                      buttonText = liveState?.hasJustification
                        ? 'Avançar para Justificativas'
                        : (isLastRound ? 'Finalizar Rodadas & Ver Resultados' : 'Revelar Resultados');
                    } else if (liveState?.phase === 'justifying') {
                      buttonText = isLastRound
                        ? 'Finalizar Rodadas & Ver Resultados'
                        : 'Revelar Resultados';
                    } else if (liveState?.phase === 'revealing') {
                      buttonText = isLastRound
                        ? 'Finalizar Rodadas & Ver Resultados'
                        : 'Próximo Cenário';
                    }

                    return (
                      <button
                        type="button"
                        onClick={() => handleAdvancePhase()}
                        className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all cursor-pointer ${
                          isFinalAction
                            ? 'bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 text-[#c8ff00] dark:border dark:border-[#c8ff00]/60'
                            : 'bg-[#31b1ff] hover:bg-[#50deff] text-[#1e1d1d]'
                        }`}
                      >
                        {isFinalAction && <Trophy className="w-4 h-4 text-[#ffcd40]" aria-hidden="true" />}
                        <span>{buttonText}</span>
                        {!isFinalAction && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                      </button>
                    );
                  })()}
                </div>
              </div>

              {/* Exibição do Cenário Atual da Rodada (SEM GABARITO NA TELA AO VIVO) */}
              {liveState?.currentCard && (
                <div className="p-6 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
                  <div className="font-display text-sm font-bold text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 uppercase tracking-wider mb-2 tabular-nums">
                    Cenário em Análise ({liveState.currentRoundIndex + 1} de {liveState.totalRounds})
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
                    "{liveState.currentCard.text}"
                  </p>
                </div>
              )}

              {/* Gráficos de Distribuição de Votos durante a Revelação */}
              {liveState?.aggregatedResults && (
                <div className="space-y-4 pt-2">
                  <div className="font-display flex items-center justify-between text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                    <span>Distribuição de Votos da Turma ({liveState.aggregatedResults.submittedCount} respostas recebidas):</span>
                  </div>

                  {/* Barra Esforço */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs sm:text-sm font-semibold text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#31b1ff] border border-[#1e1d1d]/20" />
                        <span>Esforço Cognitivo</span>
                      </span>
                      <span className="tabular-nums font-bold">
                        {liveState.aggregatedResults.categoryDistribution.esforco || 0} votos (
                        {liveState.aggregatedResults.submittedCount > 0
                          ? Math.round(
                              ((liveState.aggregatedResults.categoryDistribution.esforco || 0) /
                                liveState.aggregatedResults.submittedCount) *
                                100
                            )
                          : 0}
                        %)
                      </span>
                    </div>
                    <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-4 rounded-lg overflow-hidden">
                      <div
                        className="bg-[#31b1ff] h-full transition-all duration-300"
                        style={{
                          width: `${
                            liveState.aggregatedResults.submittedCount > 0
                              ? ((liveState.aggregatedResults.categoryDistribution.esforco || 0) /
                                  liveState.aggregatedResults.submittedCount) *
                                100
                              : 0
                          }%`
                        }}
                      />
                    </div>
                  </div>

                  {/* Barra Dependência */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs sm:text-sm font-semibold text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#ffcd40] border border-[#1e1d1d]/20" />
                        <span>Dependência Cognitiva</span>
                      </span>
                      <span className="tabular-nums font-bold">
                        {liveState.aggregatedResults.categoryDistribution.dependencia || 0} votos (
                        {liveState.aggregatedResults.submittedCount > 0
                          ? Math.round(
                              ((liveState.aggregatedResults.categoryDistribution.dependencia || 0) /
                                liveState.aggregatedResults.submittedCount) *
                                100
                            )
                          : 0}
                        %)
                      </span>
                    </div>
                    <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-4 rounded-lg overflow-hidden">
                      <div
                        className="bg-[#ffcd40] h-full transition-all duration-300"
                        style={{
                          width: `${
                            liveState.aggregatedResults.submittedCount > 0
                              ? ((liveState.aggregatedResults.categoryDistribution.dependencia || 0) /
                                  liveState.aggregatedResults.submittedCount) *
                                100
                              : 0
                          }%`
                        }}
                      />
                    </div>
                  </div>

                  {/* Painel de Participação Formativa da Turma */}
                  <div className="p-4 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 flex items-center justify-between text-xs sm:text-sm">
                    <div>
                      <div className="font-display font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">Engajamento da Sala:</div>
                      <div className="text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                        {liveState.aggregatedResults.submittedCount} participantes votaram nesta rodada.
                      </div>
                    </div>
                    <span className="font-display text-xs sm:text-sm font-bold text-[#2076aa] dark:text-[#31b1ff] uppercase tracking-wider">
                      Votos Computados
                    </span>
                  </div>

                  {/* Ranking da Turma ate o Momento para o Professor */}
                  {liveState.ranking && liveState.ranking.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#ffcd40] text-[#1e1d1d] flex items-center justify-center shrink-0">
                            <Trophy className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h4 className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] uppercase tracking-wider">
                              Ranking da Turma até o Momento
                            </h4>
                            <p className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
                              Classificação parcial acumulada até o Cenário {liveState.currentRoundIndex + 1} de {liveState.totalRounds}
                            </p>
                          </div>
                        </div>
                        <span className="font-display text-xs sm:text-sm font-bold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 tabular-nums">
                          {liveState.ranking.length} {liveState.ranking.length === 1 ? 'estudante' : 'estudantes'}
                        </span>
                      </div>

                      <div className="border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl overflow-hidden shadow-xs overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead className="bg-[#1e1d1d] text-[#f4f4f4] font-display uppercase text-xs font-bold">
                            <tr>
                              <th className="p-2.5 w-16">Posição</th>
                              <th className="p-2.5">Nome do Estudante</th>
                              <th className="p-2.5 text-right">Classificações</th>
                              <th className="p-2.5 text-right">Justificativas</th>
                              <th className="p-2.5 text-right">Pontos</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1e1d1d]/10 dark:divide-[#f4f4f4]/15">
                            {liveState.ranking.map((item: any, idx: number) => (
                              <tr key={`${item.nickname}-${item.rank}-${idx}`} className="hover:bg-[#f4f4f4] dark:hover:bg-[#242323] transition-colors">
                                <td className="p-2.5 font-mono font-bold">
                                  {item.rank === 1 ? '🥇 1º' : item.rank === 2 ? '🥈 2º' : item.rank === 3 ? '🥉 3º' : `${item.rank}º`}
                                </td>
                                <td className="p-2.5 font-semibold text-[#1e1d1d] dark:text-[#f4f4f4]">
                                  <div className="flex items-center gap-2">
                                    <MascotAvatar mascotId={item.mascotId} size="xs" />
                                    <span>{item.nickname}</span>
                                  </div>
                                </td>
                                <td className="p-2.5 text-right tabular-nums text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                                  {item.correctCategoriesCount}/{item.totalClassificationRounds ?? (liveState.currentRoundIndex + 1)}
                                </td>
                                <td className="p-2.5 text-right tabular-nums text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                                  {item.correctJustificationsCount}/{item.totalJustificationRounds ?? liveState.justificationRoundsSoFar ?? Math.ceil((liveState.currentRoundIndex + 1) / 2)}
                                </td>
                                <td className="p-2.5 text-right tabular-nums text-[#2076aa] dark:text-[#31b1ff] font-display font-bold text-base">
                                  {item.totalScore} pts
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Lista de Participantes Conectados no Lobby */}
            {liveState?.participants && (
              <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm">
                <h3 className="font-display text-sm font-bold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 uppercase tracking-wider mb-3 tabular-nums">
                  Estudantes Conectados ({liveState.participants.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {liveState.participants.map((p: any, idx: number) => (
                    <div
                      key={`${p.nickname}-${idx}`}
                      className="flex items-center gap-2 px-3 py-1.5 bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl text-xs sm:text-sm"
                    >
                      <MascotAvatar mascotId={p.mascotId} size="xs" />
                      <span className="font-semibold text-[#1e1d1d] dark:text-[#f4f4f4]">{p.nickname}</span>
                      <button
                        type="button"
                        onClick={() => handleKickParticipant(p.nickname)}
                        className="text-[#1e1d1d]/45 dark:text-[#f4f4f4]/50 hover:text-[#e20000] dark:hover:text-[#ff7b7b] p-0.5 cursor-pointer"
                        title="Remover da sala"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
