/**
 * Radar Cognitivo - Tela do Estudante na Sala ao Vivo via P2P WebRTC
 * Entrada com código de 6 caracteres ou QR Code, conexão direta ao vivo com o professor,
 * cronômetro sincronizado com efeitos sonoros e CUSTO ZERO (R$ 0,00).
 */

import React, { useState, useEffect, useRef } from 'react';
import { Users, Brain, Bot, Clock, ArrowRight, CheckCircle2, Trophy, AlertTriangle, Sparkles, Check } from 'lucide-react';
import { Category } from '../types';
import { soundEffects } from '../utils/audio';
import { StartLogo } from './StartLogo';
import { P2PRoomClient } from '../engine/p2pClient';
import { P2PLiveRoomState } from '../engine/p2pTypes';
import { DEFAULT_MASCOT_ID, MASCOT_OPTIONS, MascotCharacter, MascotId, getMascotById } from '../data/mascots';
import { MascotAvatar } from './MascotAvatar';
import { MascotPodium } from './MascotPodium';
import mascotesStartImg from '../assets/images/mascotes_start_em.png';

interface StudentLiveRoomProps {
  initialRoomCode?: string;
  onExit: () => void;
}

export const StudentLiveRoom: React.FC<StudentLiveRoomProps> = ({
  initialRoomCode = '',
  onExit
}) => {
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [nickname, setNickname] = useState('');
  const [selectedMascotId, setSelectedMascotId] = useState<MascotId>(DEFAULT_MASCOT_ID);
  const [activeMascotChar, setActiveMascotChar] = useState<MascotCharacter>('Link');
  const [joined, setJoined] = useState(false);
  const [participantToken, setParticipantToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  // Estado da sala sincronizado via WebRTC direto do professor
  const [roomState, setRoomState] = useState<P2PLiveRoomState | null>(null);
  const [hasVotedCategory, setHasVotedCategory] = useState(false);
  const [hasVotedJustification, setHasVotedJustification] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedJustId, setSelectedJustId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const clientRef = useRef<P2PRoomClient | null>(null);
  const lastTickPlayedRef = useRef<number | null>(null);
  const lastPhaseKeyRef = useRef<string | null>(null);

  // Relógio de contagem regressiva para o aluno nas etapas de classificação e justificativa
  useEffect(() => {
    if ((roomState?.phase === 'classifying' || roomState?.phase === 'justifying') && roomState?.phaseDeadline) {
      const update = () => {
        const remaining = Math.max(0, Math.ceil((roomState.phaseDeadline! - Date.now()) / 1000));
        setCountdown(remaining);
      };
      update();
      const interval = setInterval(update, 250);
      return () => clearInterval(interval);
    } else {
      setCountdown(null);
    }
  }, [roomState?.phase, roomState?.phaseDeadline]);

  // Efeito sonoro nos últimos 5 segundos e quando o tempo zera
  useEffect(() => {
    if (countdown !== null) {
      if (countdown <= 5 && countdown > 0 && lastTickPlayedRef.current !== countdown) {
        lastTickPlayedRef.current = countdown;
        soundEffects.playCountdownTick(countdown);
      } else if (countdown === 0 && lastTickPlayedRef.current !== 0) {
        lastTickPlayedRef.current = 0;
        soundEffects.playTimeUpAlert();
      }
    } else {
      lastTickPlayedRef.current = null;
    }
  }, [countdown]);

  // Cronômetro decorrido se a sala for sem tempo limite
  useEffect(() => {
    if (roomState?.phase === 'classifying' || roomState?.phase === 'justifying') {
      setElapsedSeconds(0);
      const interval = setInterval(() => {
        setElapsedSeconds(s => s + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [roomState?.currentRoundIndex, roomState?.phase]);

  const formatElapsed = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Verifica se já existia token de reconexão salvo para essa sala
  useEffect(() => {
    if (initialRoomCode) {
      const normalized = initialRoomCode.toUpperCase();
      setRoomCode(normalized);
      const savedToken = sessionStorage.getItem(`radar_live_token_${normalized}`);
      const savedNick = sessionStorage.getItem(`radar_live_nick_${normalized}`);
      const savedMascot = sessionStorage.getItem(`radar_live_mascot_${normalized}`) as MascotId | null;
      if (savedMascot) {
        const m = getMascotById(savedMascot);
        setSelectedMascotId(m.id);
        setActiveMascotChar(m.character);
      }
      if (savedToken && savedNick) {
        setNickname(savedNick);
        attemptJoin(normalized, savedNick, savedToken, savedMascot || DEFAULT_MASCOT_ID);
      }
    }
  }, [initialRoomCode]);

  useEffect(() => {
    return () => {
      if (clientRef.current) {
        clientRef.current.destroy();
        clientRef.current = null;
      }
    };
  }, []);

  const attemptJoin = (code: string, nick: string, existingToken?: string, mascotId?: MascotId) => {
    setErrorMsg('');
    setIsConnecting(true);
    const chosenMascot = mascotId || selectedMascotId || DEFAULT_MASCOT_ID;
    lastPhaseKeyRef.current = null;

    if (clientRef.current) {
      clientRef.current.destroy();
      clientRef.current = null;
    }

    const client = new P2PRoomClient(code, {
      onStatusChange: (status, message) => {
        if (status === 'connecting') {
          setIsConnecting(true);
        } else if (status === 'connected') {
          setIsConnecting(false);
          setErrorMsg('');
        } else if (status === 'error') {
          setIsConnecting(false);
          setErrorMsg(message || 'Erro ao conectar à sala.');
        } else if (status === 'disconnected') {
          setIsConnecting(false);
        }
      },
      onJoined: (info) => {
        setIsConnecting(false);
        setParticipantToken(info.participantToken);
        const finalMascot = getMascotById(info.mascotId || chosenMascot).id;
        setSelectedMascotId(finalMascot);
        setJoined(true);
        sessionStorage.setItem(`radar_live_token_${code}`, info.participantToken);
        sessionStorage.setItem(`radar_live_nick_${code}`, nick);
        sessionStorage.setItem(`radar_live_mascot_${code}`, finalMascot);
      },
      onStateUpdate: (state) => {
        setRoomState(state);

        const phaseKey = `${state.currentRoundIndex}:${state.phase}`;
        const isPhaseTransition = lastPhaseKeyRef.current !== phaseKey;
        lastPhaseKeyRef.current = phaseKey;

        // Sincroniza estado de resposta do estudante sem resetar seleção local em atualizações intermediárias
        if (state.userAnswer) {
          if (state.userAnswer.categoryChoice) setHasVotedCategory(true);
          if (state.userAnswer.justificationChoiceId) setHasVotedJustification(true);
          if (isPhaseTransition && state.phase === 'justifying' && !state.userAnswer.justificationChoiceId) {
            setHasVotedJustification(false);
            setSelectedJustId(null);
          }
        } else if (isPhaseTransition && (state.phase === 'classifying' || state.phase === 'justifying')) {
          setHasVotedCategory(false);
          setHasVotedJustification(false);
          setSelectedCategory(null);
          setSelectedJustId(null);
        }
      },
      onKicked: (reason) => {
        setErrorMsg(reason || 'Você foi desconectado da sala pelo professor.');
        setJoined(false);
      }
    });

    clientRef.current = client;
    client.join(nick, existingToken, chosenMascot);
  };

  const handleJoinForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim() || !nickname.trim()) {
      setErrorMsg('Informe o código da sala e seu nome.');
      return;
    }
    attemptJoin(roomCode.trim().toUpperCase(), nickname.trim(), undefined, selectedMascotId);
  };

  const handleSubmitClassification = () => {
    if (!selectedCategory || !clientRef.current) return;
    soundEffects.playTap();
    clientRef.current.submitCategory(selectedCategory, false);
    setHasVotedCategory(true);
  };

  const handleSubmitJustification = () => {
    if (!selectedJustId || !clientRef.current) return;
    soundEffects.playTap();
    clientRef.current.submitJustification(selectedJustId);
    setHasVotedJustification(true);
  };

  // Se ainda não entrou na sala
  if (!joined) {
    const activeMascot = getMascotById(selectedMascotId);
    const charExpressions = MASCOT_OPTIONS.filter(m => m.character === activeMascotChar);

    return (
      <div className="max-w-xl mx-auto py-8 sm:py-10 px-4">
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl overflow-hidden border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-lg">
          <div className="h-1 w-full start-em-strip" aria-hidden="true" />
          <div className="p-6 sm:p-8 text-[#1e1d1d] dark:text-[#f4f4f4]">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center mb-3 text-[#1e1d1d] dark:text-[#f4f4f4]">
                <StartLogo size="lg" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] tracking-tight">
                Entrar em Sala de Aula
              </h1>
              <p className="text-sm text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 mt-1">
                Informe o código da sala, seu nome e escolha a expressão do seu mascote.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 mb-4 bg-[#f80000]/10 dark:bg-[#f80000]/20 border border-[#f80000]/30 text-[#e20000] dark:text-[#ff7b7b] text-xs rounded-xl font-semibold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleJoinForm} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="room-code-input" className="block font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-1.5">
                    Código da Sala:
                  </label>
                  <input
                    id="room-code-input"
                    type="text"
                    placeholder="Ex: RAD742"
                    maxLength={8}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    className="w-full p-3.5 text-lg font-mono tracking-widest uppercase bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/20 dark:border-[#f4f4f4]/25 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] font-bold text-[#1e1d1d] dark:text-[#f4f4f4] placeholder:text-[#1e1d1d]/35 dark:placeholder:text-[#f4f4f4]/35"
                  />
                </div>

                <div>
                  <label htmlFor="room-nick-input" className="block font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] mb-1.5">
                    Seu Nome:
                  </label>
                  <input
                    id="room-nick-input"
                    type="text"
                    maxLength={24}
                    placeholder="Ex: Ana Silva"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full p-3.5 text-sm bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/20 dark:border-[#f4f4f4]/25 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] font-medium text-[#1e1d1d] dark:text-[#f4f4f4] placeholder:text-[#1e1d1d]/35 dark:placeholder:text-[#f4f4f4]/35"
                  />
                </div>
              </div>

              {/* Seleção Livre de Mascote e Expressão */}
              <div className="p-4 rounded-xl bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                      Escolha seu Mascote:
                    </div>
                    <div className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
                      Selecionado: <strong className="text-[#2076aa] dark:text-[#31b1ff]">{activeMascot.fullLabel}</strong>
                    </div>
                  </div>
                  <MascotAvatar mascotId={selectedMascotId} size="md" />
                </div>

                {/* Abas por Personagem (Link · Trix · Node) */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white dark:bg-[#1e1d1d] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15" role="tablist" aria-label="Personagens">
                  {(['Link', 'Trix', 'Node'] as MascotCharacter[]).map(charName => {
                    const isCharTab = activeMascotChar === charName;
                    return (
                      <button
                        key={charName}
                        type="button"
                        role="tab"
                        aria-selected={isCharTab}
                        onClick={() => setActiveMascotChar(charName)}
                        className={`py-2 px-3 rounded-lg font-display text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                          isCharTab
                            ? 'bg-[#1e1d1d] text-[#c8ff00] dark:bg-[#31b1ff] dark:text-[#1e1d1d]'
                            : 'text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 hover:bg-[#f4f4f4] dark:hover:bg-[#2a2929]'
                        }`}
                      >
                        {charName}
                      </button>
                    );
                  })}
                </div>

                {/* Grade das 4 expressões do personagem ativo */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {charExpressions.map(opt => {
                    const isSelected = selectedMascotId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundEffects.playTap();
                          setSelectedMascotId(opt.id);
                        }}
                        aria-pressed={isSelected}
                        className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all cursor-pointer min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#31b1ff] ${
                          isSelected
                            ? 'bg-white dark:bg-[#1e1d1d] border-[#31b1ff] ring-2 ring-[#31b1ff]/40 shadow-sm'
                            : 'bg-white/75 dark:bg-[#1e1d1d]/80 border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 hover:border-[#31b1ff]/60'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#31b1ff] text-[#1e1d1d] flex items-center justify-center" aria-hidden="true">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                        <img
                          src={opt.imageUrl}
                          alt={opt.fullLabel}
                          className="w-14 h-14 object-contain block"
                          referrerPolicy="no-referrer"
                        />
                        <span className="font-display text-xs font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                          {opt.expressionLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={onExit}
                  className="text-sm font-semibold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 hover:text-[#1e1d1d] dark:hover:text-white cursor-pointer py-2"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#1e1d1d] bg-[#31b1ff] hover:bg-[#50deff] disabled:opacity-60 rounded-xl transition-all shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e1d1d]"
                >
                  <span>{isConnecting ? 'Conectando...' : 'Conectar à Sala'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Componente de Apelo Visual Alto para o Cronômetro do Estudante
  const renderStudentTimer = () => {
    if (countdown !== null) {
      const isUrgent = countdown <= 5;
      const isWarning = countdown > 5 && countdown <= 10;

      return (
        <div
          className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all duration-200 ${
            isUrgent
              ? 'bg-[#f80000] text-[#f4f4f4] border-[#f80000] scale-105'
              : isWarning
              ? 'bg-[#ffcd40] text-[#1e1d1d] border-[#1e1d1d]/25'
              : 'bg-[#1e1d1d] text-[#31b1ff] border-[#1e1d1d] dark:border-[#31b1ff]/50'
          }`}
        >
          {isUrgent ? (
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
          ) : (
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <div className="flex flex-col text-left">
            <span className="font-display text-xs uppercase font-bold tracking-wider opacity-90 leading-none">
              {isUrgent ? 'Atenção!' : 'Tempo'}
            </span>
            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums leading-tight">
              {countdown}s
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-mono text-[#1e1d1d] dark:text-[#f4f4f4] bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20">
        <Clock className="w-4 h-4 text-[#2076aa] dark:text-[#31b1ff] shrink-0" aria-hidden="true" />
        <span className="tabular-nums font-semibold">{formatElapsed(elapsedSeconds)}</span>
      </div>
    );
  };

  // Se já está conectado à sala
  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10 px-4">
      {/* Topo da Sala */}
      <div className="flex items-center justify-between bg-white dark:bg-[#1e1d1d] rounded-xl p-4 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-xs mb-6">
        <div className="flex items-center gap-3">
          <MascotAvatar mascotId={selectedMascotId} size="md" />
          <div>
            <div className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
              Sala {roomCode}
            </div>
            <div className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
              Participando como: <strong className="text-[#1e1d1d] dark:text-white">{nickname}</strong>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-display text-xs font-bold uppercase tracking-wider text-[#2076aa] dark:text-[#31b1ff]">
            Conectado
          </span>
          <button
            type="button"
            onClick={onExit}
            className="text-sm font-semibold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 hover:text-[#1e1d1d] dark:hover:text-white py-1 cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>

      {/* Fase 1: Lobby de Espera */}
      {roomState?.phase === 'lobby' && (
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm text-center space-y-4">
          <div className="flex justify-center">
            <MascotAvatar mascotId={selectedMascotId} size="xl" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
            Você está no lobby da sala!
          </h2>
          <p className="text-sm text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 max-w-sm mx-auto leading-relaxed">
            Aguarde o professor iniciar a atividade na tela principal da sala.
            A tela mudará automaticamente quando a primeira rodada começar.
          </p>
          <div className="font-display text-xs sm:text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 pt-4 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 tabular-nums">
            {roomState.participantsCount} participante(s) conectados no momento.
          </div>
        </div>
      )}

      {/* Fase 2: Classificando */}
      {roomState?.phase === 'classifying' && roomState.currentCard && (
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <div>
              <span className="font-display text-sm font-bold uppercase tracking-wider text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 block mb-0.5 tabular-nums">
                Cenário {roomState.currentRoundIndex + 1} de {roomState.totalRounds}
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#2076aa] dark:text-[#31b1ff]">
                Etapa: Classificação da Ação
                {roomState.hasJustification === false && (
                  <span className="ml-2 font-semibold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 text-xs">
                    · Sem justificativa nesta rodada
                  </span>
                )}
              </span>
            </div>

            {renderStudentTimer()}
          </div>

          <div className="p-5 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
            <p className="text-lg sm:text-xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
              "{roomState.currentCard.text}"
            </p>
          </div>

          {!hasVotedCategory ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('esforco')}
                  className={`p-5 rounded-xl border text-center transition-all cursor-pointer ${
                    selectedCategory === 'esforco'
                      ? 'bg-[#31b1ff] text-[#1e1d1d] font-bold ring-2 ring-[#1e1d1d] dark:ring-white shadow-md border-[#1e1d1d] scale-[1.01]'
                      : 'bg-white dark:bg-[#242323] border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 text-[#1e1d1d] dark:text-[#f4f4f4] hover:border-[#31b1ff] hover:bg-[#31b1ff]/10'
                  }`}
                >
                  <Brain className={`w-7 h-7 mx-auto mb-2 ${selectedCategory === 'esforco' ? 'text-[#1e1d1d]' : 'text-[#2076aa] dark:text-[#31b1ff]'}`} aria-hidden="true" />
                  <div className="font-display text-base font-bold">Esforço Cognitivo</div>
                  <div className={`text-xs mt-1 ${selectedCategory === 'esforco' ? 'text-[#1e1d1d]/85 font-semibold' : 'text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70'}`}>
                    O aluno pensa e decide
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCategory('dependencia')}
                  className={`p-5 rounded-xl border text-center transition-all cursor-pointer ${
                    selectedCategory === 'dependencia'
                      ? 'bg-[#ffcd40] text-[#1e1d1d] font-bold ring-2 ring-[#1e1d1d] dark:ring-white shadow-md border-[#1e1d1d] scale-[1.01]'
                      : 'bg-white dark:bg-[#242323] border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 text-[#1e1d1d] dark:text-[#f4f4f4] hover:border-[#ffcd40] hover:bg-[#ffcd40]/15'
                  }`}
                >
                  <Bot className={`w-7 h-7 mx-auto mb-2 ${selectedCategory === 'dependencia' ? 'text-[#1e1d1d]' : 'text-[#e20000] dark:text-[#ffcd40]'}`} aria-hidden="true" />
                  <div className="font-display text-base font-bold">Dependência Cognitiva</div>
                  <div className={`text-xs mt-1 ${selectedCategory === 'dependencia' ? 'text-[#1e1d1d]/85 font-semibold' : 'text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70'}`}>
                    Terceiriza para a máquina
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSubmitClassification}
                disabled={!selectedCategory}
                className="w-full py-4 bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 dark:bg-[#31b1ff] dark:hover:bg-[#50deff] text-[#f4f4f4] dark:text-[#1e1d1d] text-sm font-bold rounded-xl disabled:opacity-30 transition-all shadow-xs cursor-pointer"
              >
                Confirmar Voto
              </button>
            </div>
          ) : (
            <div className="text-center py-8 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#2076aa] dark:text-[#31b1ff] mx-auto" aria-hidden="true" />
              <div className="font-display text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">Voto Confirmado!</div>
              <p className="text-xs sm:text-sm text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 max-w-sm mx-auto">
                {roomState?.hasJustification !== false
                  ? 'Aguarde o professor avançar para a etapa de justificativas na sala.'
                  : (roomState && roomState.currentRoundIndex + 1 >= roomState.totalRounds
                      ? 'Último cenário respondido! Aguarde o professor finalizar as rodadas para ver o resultado final.'
                      : 'Aguarde o professor avançar para a revelação dos resultados.')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Fase 3: Justificativa */}
      {roomState?.phase === 'justifying' && roomState.currentCard?.justifications && (
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <div>
              <span className="font-display text-sm font-bold uppercase tracking-wider text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 block mb-0.5 tabular-nums">
                Cenário {roomState.currentRoundIndex + 1} de {roomState.totalRounds}
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#2076aa] dark:text-[#31b1ff]">
                Etapa: Justificativa da Ação
              </span>
            </div>

            {renderStudentTimer()}
          </div>

          {roomState.currentCard?.text && (
            <div className="p-4 sm:p-5 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 block mb-1">
                Cenário em Análise
              </span>
              <p className="text-base sm:text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
                "{roomState.currentCard.text}"
              </p>
            </div>
          )}

          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
              Qual das opções abaixo melhor justifica essa atitude?
            </h3>
            <p className="text-xs sm:text-sm text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 mt-1">
              Escolha a alternativa pedagógica que explica por que a ação descrita no cenário acima representa esforço ou dependência cognitiva:
            </p>
          </div>

          {!hasVotedJustification ? (
            <div className="space-y-3">
              {roomState.currentCard.justifications.map((just: any, idx: number) => (
                <button
                  type="button"
                  key={just.id}
                  onClick={() => setSelectedJustId(just.id)}
                  className={`w-full p-4 rounded-xl border text-left text-sm transition-all flex items-start gap-3 cursor-pointer ${
                    selectedJustId === just.id
                      ? 'border-[#1e1d1d] dark:border-[#31b1ff] bg-[#31b1ff]/20 font-semibold ring-2 ring-[#31b1ff] shadow-xs text-[#1e1d1d] dark:text-[#f4f4f4]'
                      : 'border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 bg-white dark:bg-[#242323] text-[#1e1d1d] dark:text-[#f4f4f4] hover:border-[#31b1ff] hover:bg-[#f4f4f4] dark:hover:bg-[#2c2b2b]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-md font-display font-bold flex items-center justify-center shrink-0 text-sm ${
                      selectedJustId === just.id
                        ? 'bg-[#1e1d1d] text-[#c8ff00]'
                        : 'bg-[#f4f4f4] dark:bg-[#141313] text-[#1e1d1d] dark:text-[#f4f4f4] border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="leading-snug">{just.text}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={handleSubmitJustification}
                disabled={!selectedJustId}
                className="w-full py-4 bg-[#1e1d1d] hover:bg-[#1e1d1d]/90 dark:bg-[#31b1ff] dark:hover:bg-[#50deff] text-[#f4f4f4] dark:text-[#1e1d1d] text-sm font-bold rounded-xl disabled:opacity-30 transition-all shadow-xs mt-2 cursor-pointer"
              >
                Enviar Justificativa
              </button>
            </div>
          ) : (
            <div className="text-center py-8 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#2076aa] dark:text-[#31b1ff] mx-auto" aria-hidden="true" />
              <div className="font-display text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">Justificativa Enviada!</div>
              <p className="text-xs sm:text-sm text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75 max-w-sm mx-auto">
                {roomState && roomState.currentRoundIndex + 1 >= roomState.totalRounds
                  ? 'Último cenário respondido! Aguarde o professor finalizar as rodadas para ver o resultado final da turma.'
                  : 'Aguarde o professor avançar a rodada para revelar a distribuição da turma na sala.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Fase 4: Revelando Resultados */}
      {roomState?.phase === 'revealing' && (
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-6">
          {/* Cabeçalho da Rodada e Gabarito Oficial */}
          <div className="space-y-3 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 uppercase tracking-wider tabular-nums">
                Cenário {roomState.currentRoundIndex + 1} de {roomState.totalRounds}
              </span>
              {roomState.aggregatedResults?.expectedCategory && (
                <span
                  className={`text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${
                    roomState.aggregatedResults.expectedCategory === 'esforco'
                      ? 'bg-[#31b1ff]/20 text-[#1e1d1d] dark:text-[#f4f4f4] border-[#31b1ff]'
                      : 'bg-[#ffcd40]/35 dark:bg-[#ffcd40]/20 text-[#1e1d1d] dark:text-[#ffcd40] border-[#ffcd40]'
                  }`}
                >
                  <span className="font-semibold opacity-80">Gabarito Oficial:</span>
                  <span className="font-bold">
                    {roomState.aggregatedResults.expectedCategory === 'esforco'
                      ? 'Esforço Cognitivo'
                      : 'Dependência Cognitiva'}
                  </span>
                </span>
              )}
            </div>

            {roomState.currentCard?.text && (
              <div className="p-4 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
                <p className="text-base sm:text-lg font-bold text-[#1e1d1d] dark:text-[#f4f4f4] leading-snug">
                  "{roomState.currentCard.text}"
                </p>
              </div>
            )}
          </div>

          {/* Destaque da colocação e pontuação atual */}
          {(() => {
            const myRank = roomState.ranking?.find((r: any) => r.isCurrentUser);
            if (!myRank) return null;
            return (
              <div className="p-4 sm:p-5 rounded-xl bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] shadow-sm flex items-center justify-between gap-4 border border-[#1e1d1d] dark:border-[#f4f4f4]/20">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#f4f4f4]/10 border border-[#f4f4f4]/20 flex items-center justify-center text-2xl shrink-0">
                    {myRank.rank === 1 ? '🥇' : myRank.rank === 2 ? '🥈' : myRank.rank === 3 ? '🥉' : '🎖️'}
                  </div>
                  <div>
                    <div className="font-display text-xs uppercase tracking-wider text-[#31b1ff] font-bold">
                      Sua Colocação Atual
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-[#f4f4f4] tabular-nums">
                      {myRank.rank}º Lugar
                      <span className="font-sans text-xs sm:text-sm font-normal text-[#f4f4f4]/75 ml-2">
                        (de {roomState.ranking?.length || 1} {(roomState.ranking?.length || 1) === 1 ? 'estudante' : 'estudantes'})
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-xs uppercase tracking-wider text-[#31b1ff] font-bold">
                    Pontuação Acumulada
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#c8ff00] tabular-nums">
                    {myRank.totalScore} <span className="text-sm font-bold text-[#f4f4f4]">pts</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Feedback do voto */}
          <div className="p-4 sm:p-5 rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 bg-[#f4f4f4] dark:bg-[#141313] space-y-3">
            <div className="font-display text-sm font-bold text-[#1e1d1d]/80 dark:text-[#f4f4f4]/85 uppercase tracking-wider flex items-center justify-between gap-2">
              <span>Feedback do Seu Voto nesta Rodada</span>
              <span className="text-xs font-sans font-semibold text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 normal-case">
                {roomState.hasJustification ? 'Rodada com Justificativa' : 'Rodada de Classificação Direta'}
              </span>
            </div>

            {roomState.userAnswer?.categoryChoice ? (
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white dark:bg-[#1e1d1d] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 text-xs sm:text-sm">
                  <div>
                    <span className="font-semibold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">Sua Classificação: </span>
                    <span className="font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                      {roomState.userAnswer.categoryChoice === 'esforco'
                        ? 'Esforço Cognitivo'
                        : 'Dependência Cognitiva'}
                    </span>
                  </div>
                  {roomState.aggregatedResults?.expectedCategory && (
                    roomState.userAnswer.categoryChoice === roomState.aggregatedResults.expectedCategory ? (
                      <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#2076aa] dark:text-[#31b1ff]">
                        <CheckCircle2 className="w-4 h-4 text-[#2076aa] dark:text-[#31b1ff]" aria-hidden="true" />
                        <span>Acertou a Classificação! (+{roomState.hasJustification ? 40 : 100} pts)</span>
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm font-bold text-[#e20000] dark:text-[#ff7b7b]">
                        Classificação Incorreta (0 pts)
                      </span>
                    )
                  )}
                </div>

                {roomState.hasJustification ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white dark:bg-[#1e1d1d] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 text-xs sm:text-sm">
                    <div>
                      <span className="font-semibold text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">Sua Justificativa: </span>
                      <span className="font-medium text-[#1e1d1d] dark:text-[#f4f4f4]">
                        {roomState.userAnswer?.justificationChoiceId
                          ? (roomState.currentCard?.justifications?.find((j: any) => j.id === roomState.userAnswer?.justificationChoiceId)?.text || 'Alternativa selecionada')
                          : 'Não respondeu a justificativa a tempo'}
                      </span>
                    </div>
                    {(() => {
                      const justId = roomState.userAnswer?.justificationChoiceId;
                      if (!justId) {
                        return (
                          <span className="text-xs font-semibold text-[#1e1d1d]/60 dark:text-[#f4f4f4]/65 shrink-0">
                            Não enviou (0 pts)
                          </span>
                        );
                      }
                      const chosenJust = roomState.currentCard?.justifications?.find((j: any) => j.id === justId);
                      const isCorrect = chosenJust?.isExpected;
                      return isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#2076aa] dark:text-[#31b1ff] shrink-0">
                          <CheckCircle2 className="w-4 h-4 text-[#2076aa] dark:text-[#31b1ff]" aria-hidden="true" />
                          <span>Justificativa Correta! (+60 pts)</span>
                        </span>
                      ) : (
                        <span className="text-xs sm:text-sm font-bold text-[#e20000] dark:text-[#ff7b7b] shrink-0">
                          Distrator selecionado (0 pts)
                        </span>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="text-xs text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 bg-white dark:bg-[#1e1d1d] p-3 rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15">
                    <strong className="text-[#1e1d1d] dark:text-white">Alternância Pedagógica:</strong> Esta rodada não possuiu etapa de justificativa. A pontuação máxima da classificação foi de 100 pontos.
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 bg-white dark:bg-[#1e1d1d] rounded-xl border border-[#1e1d1d]/12 dark:border-[#f4f4f4]/15 text-xs sm:text-sm text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">
                Você não enviou voto a tempo nesta rodada (0 pontos computados).
              </div>
            )}
          </div>

          {/* Distribuição de Votos da Turma */}
          {roomState.aggregatedResults && (
            <div className="space-y-3">
              <div className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
                Distribuição de Votos da Sala ({roomState.aggregatedResults.submittedCount} respostas recebidas):
              </div>
              {/* Barra Esforço */}
              <div>
                <div className="flex justify-between text-xs sm:text-sm text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85 mb-1">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#31b1ff] border border-[#1e1d1d]/20" />
                    Esforço Cognitivo
                  </span>
                  <span className="font-bold tabular-nums">
                    {roomState.aggregatedResults.categoryDistribution.esforco || 0} votos (
                    {roomState.aggregatedResults.submittedCount > 0
                      ? Math.round(
                          ((roomState.aggregatedResults.categoryDistribution.esforco || 0) /
                            roomState.aggregatedResults.submittedCount) *
                            100
                        )
                      : 0}
                    %)
                  </span>
                </div>
                <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-3.5 rounded-lg overflow-hidden">
                  <div
                    className="bg-[#31b1ff] h-full transition-all duration-500"
                    style={{
                      width: `${
                        roomState.aggregatedResults.submittedCount > 0
                          ? ((roomState.aggregatedResults.categoryDistribution.esforco || 0) /
                              roomState.aggregatedResults.submittedCount) *
                            100
                          : 0
                      }%`
                    }}
                  />
                </div>
              </div>

              {/* Barra Dependência */}
              <div>
                <div className="flex justify-between text-xs sm:text-sm text-[#1e1d1d]/85 dark:text-[#f4f4f4]/85 mb-1">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#ffcd40] border border-[#1e1d1d]/20" />
                    Dependência Cognitiva
                  </span>
                  <span className="font-bold tabular-nums">
                    {roomState.aggregatedResults.categoryDistribution.dependencia || 0} votos (
                    {roomState.aggregatedResults.submittedCount > 0
                      ? Math.round(
                          ((roomState.aggregatedResults.categoryDistribution.dependencia || 0) /
                            roomState.aggregatedResults.submittedCount) *
                            100
                        )
                      : 0}
                    %)
                  </span>
                </div>
                <div className="w-full bg-[#f4f4f4] dark:bg-[#141313] border border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15 h-3.5 rounded-lg overflow-hidden">
                  <div
                    className="bg-[#ffcd40] h-full transition-all duration-500"
                    style={{
                      width: `${
                        roomState.aggregatedResults.submittedCount > 0
                          ? ((roomState.aggregatedResults.categoryDistribution.dependencia || 0) /
                              roomState.aggregatedResults.submittedCount) *
                            100
                          : 0
                      }%`
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tabela com Ranking Parcial */}
          {roomState.ranking && roomState.ranking.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#ffcd40] text-[#1e1d1d] flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-bold text-[#1e1d1d] dark:text-[#f4f4f4] uppercase tracking-wider">
                    Ranking da Turma até o Momento
                  </h4>
                  <p className="text-xs text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
                    Pontuação e posições acumuladas até a Rodada {roomState.currentRoundIndex + 1} de {roomState.totalRounds}
                  </p>
                </div>
              </div>

              <div className="border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl overflow-hidden shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#1e1d1d] text-[#f4f4f4] font-display uppercase text-xs font-bold">
                    <tr>
                      <th className="p-2.5 w-16">Posição</th>
                      <th className="p-2.5">Nome do Estudante</th>
                      <th className="p-2.5 text-right">Classif.</th>
                      <th className="p-2.5 text-right">Justif.</th>
                      <th className="p-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1d1d]/10 dark:divide-[#f4f4f4]/15">
                    {roomState.ranking.map((item: any, idx: number) => (
                      <tr
                        key={`${item.nickname}-${item.rank}-${idx}`}
                        className={item.isCurrentUser ? 'bg-[#31b1ff]/15 font-bold' : 'hover:bg-[#f4f4f4] dark:hover:bg-[#242323]'}
                      >
                        <td className="p-2.5 font-mono">
                          {item.rank === 1 ? '🥇 1º' : item.rank === 2 ? '🥈 2º' : item.rank === 3 ? '🥉 3º' : `${item.rank}º`}
                        </td>
                        <td className="p-2.5">
                          <div className="flex items-center gap-2">
                            <MascotAvatar mascotId={item.mascotId} size="xs" />
                            <span className="text-[#1e1d1d] dark:text-[#f4f4f4]">{item.nickname}</span>
                            {item.isCurrentUser && (
                              <span className="font-display text-xs bg-[#1e1d1d] text-[#c8ff00] px-1.5 py-0.5 rounded font-bold">
                                Você
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-2.5 text-right tabular-nums text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                          {item.correctCategoriesCount}/{item.totalClassificationRounds ?? (roomState.currentRoundIndex + 1)}
                        </td>
                        <td className="p-2.5 text-right tabular-nums text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                          {item.correctJustificationsCount}/{item.totalJustificationRounds ?? roomState.justificationRoundsSoFar ?? Math.ceil((roomState.currentRoundIndex + 1) / 2)}
                        </td>
                        <td className="p-2.5 text-right tabular-nums text-[#2076aa] dark:text-[#31b1ff] font-display font-bold">
                          {item.totalScore} pts
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="text-center pt-2 text-xs sm:text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70">
            Aguarde o professor avançar para a próxima rodada no projetor...
          </div>
        </div>
      )}

      {/* Fase 5: Finalizada com Ranking da Turma */}
      {roomState?.phase === 'finished' && (
        <div className="bg-white dark:bg-[#1e1d1d] rounded-2xl p-6 sm:p-8 border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 shadow-sm space-y-6">
          <div className="text-center space-y-2 pb-4 border-b border-[#1e1d1d]/10 dark:border-[#f4f4f4]/15">
            <div className="w-12 h-12 bg-[#ffcd40] text-[#1e1d1d] rounded-xl flex items-center justify-center mx-auto mb-2">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#1e1d1d] dark:text-[#f4f4f4]">
              Ranking Final da Atividade
            </h2>
            <p className="text-xs sm:text-sm text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80 max-w-lg mx-auto leading-relaxed">
              Pontuação por rodada: nas rodadas <strong className="text-[#1e1d1d] dark:text-white">com justificativa</strong>, vale 40 pts pela classificação esperada + 60 pts pela justificativa esperada (100 pts); nas rodadas <strong className="text-[#1e1d1d] dark:text-white">somente com classificação</strong>, a classificação esperada vale <strong className="text-[#2076aa] dark:text-[#31b1ff]">100 pts</strong>.
            </p>
          </div>

          {/* Progresso Coletivo da Sala com Mascotes */}
          {roomState.collectiveProgress && (
            <div
              className={`rounded-2xl overflow-hidden border-2 transition-all ${
                roomState.collectiveProgress.goalMet
                  ? 'bg-[#1e1d1d] hud-grid-dark text-[#f4f4f4] border-[#c8ff00]/70'
                  : 'bg-[#f4f4f4] dark:bg-[#141313] text-[#1e1d1d] dark:text-[#f4f4f4] border-[#31b1ff]/60'
              }`}
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-36 sm:w-40 shrink-0 rounded-xl overflow-hidden border border-[#f4f4f4]/20 bg-[#1e1d1d] shadow-sm">
                    <img
                      src={mascotesStartImg}
                      alt="Link, Trix e Node torcendo pela turma"
                      className="w-full aspect-4/3 object-cover block"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="space-y-1.5 text-center sm:text-left flex-1">
                    <div className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#31b1ff]/20 text-[#2076aa] dark:text-[#31b1ff] border border-[#31b1ff]/40">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {roomState.collectiveProgress.goalMet
                          ? 'Missão Coletiva Concluída!'
                          : 'Missão Coletiva da Sala'}
                      </span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
                      {roomState.collectiveProgress.goalMet
                        ? 'Mandaram muito bem! A turma bateu o desafio coletivo!'
                        : 'Cada debate conta! Olha como a turma se saiu junta:'}
                    </h3>
                    <p className={`text-xs sm:text-sm leading-relaxed ${
                      roomState.collectiveProgress.goalMet
                        ? 'text-[#f4f4f4]/85'
                        : 'text-[#1e1d1d]/80 dark:text-[#f4f4f4]/80'
                    }`}>
                      {roomState.collectiveProgress.goalMet
                        ? `Link, Trix e Node estão comemorando: vocês chegaram a ${roomState.collectiveProgress.collectivePercent}% de sintonia coletiva e superaram o objetivo de ${roomState.collectiveProgress.goalPercent}% da sala!`
                        : `Recado de Link, Trix e Node: a turma alcançou ${roomState.collectiveProgress.collectivePercent}% de sintonia coletiva rumo ao objetivo de ${roomState.collectiveProgress.goalPercent}%! Que tal conversar agora sobre os cenários que mais dividiram opiniões?`}
                    </p>
                  </div>
                </div>

                {/* Barra Lúdica do Progresso da Turma */}
                <div className="space-y-1.5 pt-2 border-t border-current/10">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                    <span>
                      Progresso da Turma ({roomState.collectiveProgress.totalCorrectVotes} de {roomState.collectiveProgress.totalVotesCount} votos em sintonia)
                    </span>
                    <span className="font-mono tabular-nums text-[#2076aa] dark:text-[#31b1ff]">
                      {roomState.collectiveProgress.collectivePercent}% · Objetivo: {roomState.collectiveProgress.goalPercent}%
                    </span>
                  </div>
                  <div className={`w-full h-3.5 rounded-lg overflow-hidden ${
                    roomState.collectiveProgress.goalMet
                      ? 'bg-[#f4f4f4]/15'
                      : 'bg-white dark:bg-[#1e1d1d] border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20'
                  }`}>
                    <div
                      className={`h-full transition-all duration-700 ${
                        roomState.collectiveProgress.goalMet ? 'bg-[#c8ff00]' : 'bg-[#31b1ff]'
                      }`}
                      style={{ width: `${Math.min(roomState.collectiveProgress.collectivePercent, 100)}%` }}
                    />
                  </div>
                  <div className="text-xs opacity-75 font-medium">
                    Cenários em que a sala atingiu o objetivo: <strong className="tabular-nums">{roomState.collectiveProgress.scenariosMeetingGoal} de {roomState.collectiveProgress.totalScenarios}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Pódio Top 3 com Mascotes */}
          {roomState.ranking && roomState.ranking.length > 0 && (
            <MascotPodium ranking={roomState.ranking} variant="student" />
          )}

          {roomState.ranking && roomState.ranking.length > 0 ? (
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#1e1d1d]/70 dark:text-[#f4f4f4]/75">
                Classificação Completa da Turma
              </h3>
              <div className="border border-[#1e1d1d]/15 dark:border-[#f4f4f4]/20 rounded-xl overflow-hidden shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#1e1d1d] text-[#f4f4f4] font-display uppercase text-xs font-bold">
                    <tr>
                      <th className="p-3 w-16">Posição</th>
                      <th className="p-3">Estudante</th>
                      <th className="p-3 text-right">Classificações</th>
                      <th className="p-3 text-right">Justificativas</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1d1d]/10 dark:divide-[#f4f4f4]/15">
                    {roomState.ranking.map((item: any, idx: number) => (
                      <tr
                        key={`${item.nickname}-${item.rank}-${idx}`}
                        className={item.isCurrentUser ? 'bg-[#31b1ff]/15 font-bold' : 'hover:bg-[#f4f4f4] dark:hover:bg-[#242323]'}
                      >
                        <td className="p-3 font-mono">
                          {item.rank === 1 ? '🥇 1º' : item.rank === 2 ? '🥈 2º' : item.rank === 3 ? '🥉 3º' : `${item.rank}º`}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            <MascotAvatar mascotId={item.mascotId} size="xs" />
                            <span className="text-[#1e1d1d] dark:text-[#f4f4f4]">{item.nickname}</span>
                            {item.isCurrentUser && (
                              <span className="font-display text-xs bg-[#1e1d1d] text-[#c8ff00] px-1.5 py-0.5 rounded font-bold">
                                Você
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right tabular-nums text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                          {item.correctCategoriesCount}/{item.totalClassificationRounds ?? roomState.totalRounds}
                        </td>
                        <td className="p-3 text-right tabular-nums text-[#1e1d1d]/75 dark:text-[#f4f4f4]/80">
                          {item.correctJustificationsCount}/{item.totalJustificationRounds ?? roomState.totalJustificationRounds ?? Math.round(roomState.totalRounds / 2)}
                        </td>
                        <td className="p-3 text-right tabular-nums text-[#2076aa] dark:text-[#31b1ff] font-display font-bold text-base">
                          {item.totalScore} pts
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-sm text-[#1e1d1d]/65 dark:text-[#f4f4f4]/70 bg-[#f4f4f4] dark:bg-[#141313] rounded-xl">
              Nenhuma resposta registrada nesta sessão.
            </div>
          )}

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={onExit}
              className="px-6 py-2.5 text-sm font-bold text-[#1e1d1d] bg-[#31b1ff] hover:bg-[#50deff] rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
