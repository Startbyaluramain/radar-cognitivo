import { describe, it, expect } from 'vitest';
import { P2PRoomHost } from '../engine/p2pHost';
import { generateRoundReportPdf } from '../utils/pdfReport';

describe('P2P Room Host Engine', () => {
  it('initializes room code and selected cards count', () => {
    let capturedState: any = null;
    const host = new P2PRoomHost(
      { cardCount: 8, timerDuration: 0, goal: 80, mode: 'classification' },
      (state) => { capturedState = state; },
      () => {},
      'P2PTST'
    );

    expect(host.roomCode).toBe('P2PTST');
    expect(capturedState).not.toBeNull();
    expect(capturedState.totalRounds).toBe(8);
    expect(capturedState.phase).toBe('lobby');
    expect(capturedState.isP2P).toBe(true);
    expect(capturedState.settings.goal).toBe(80);

    host.destroy();
  });

  it('garante que exatamente metade dos cenários possuem justificativa em ordem aleatória', () => {
    // Para 4 cenários -> exatamente 2 com justificativa
    const host4 = new P2PRoomHost(
      { cardCount: 4, timerDuration: 0, goal: 80, mode: 'classification' },
      () => {},
      () => {}
    );
    const summary4 = (host4 as any).computeScenariosSummary();
    const countWithJust4 = summary4.filter((s: any) => s.hasJustification).length;
    expect(countWithJust4).toBe(2);
    host4.destroy();

    // Para 8 cenários -> exatamente 4 com justificativa
    const host8 = new P2PRoomHost(
      { cardCount: 8, timerDuration: 0, goal: 80, mode: 'classification' },
      () => {},
      () => {}
    );
    const summary8 = (host8 as any).computeScenariosSummary();
    const countWithJust8 = summary8.filter((s: any) => s.hasJustification).length;
    expect(countWithJust8).toBe(4);
    host8.destroy();
  });

  it('finaliza diretamente as rodadas e vai para finished na última resposta sem abrir revelação intermediária', () => {
    let capturedState: any = null;
    const host = new P2PRoomHost(
      { cardCount: 4, timerDuration: 0, goal: 80, mode: 'classification' },
      (state) => { capturedState = state; },
      () => {},
      'P2PFIN'
    );

    // Inicia a primeira rodada
    host.advancePhase('classifying');
    expect(capturedState.phase).toBe('classifying');

    // Simula avançar todas as rodadas até a última
    for (let i = 0; i < 3; i++) {
      host.advancePhase(); // classifying -> justifying ou revealing
      if (capturedState.phase === 'justifying') {
        host.advancePhase(); // justifying -> revealing
      }
      expect(capturedState.phase).toBe('revealing');
      host.advancePhase(); // revealing -> next classifying
    }

    // Agora estamos no 4º cenário (última rodada, index 3)
    expect(capturedState.currentRoundIndex).toBe(3);
    expect(capturedState.phase).toBe('classifying');

    const lastHasJust = capturedState.hasJustification;
    if (lastHasJust) {
      host.advancePhase(); // vai para justifying
      expect(capturedState.phase).toBe('justifying');
      host.advancePhase(); // última resposta -> vai DIRETO para finished
      expect(capturedState.phase).toBe('finished');
    } else {
      host.advancePhase(); // última resposta sem justificativa -> vai DIRETO para finished
      expect(capturedState.phase).toBe('finished');
    }

    host.destroy();
  });

  it('transitions phases accurately and advances rounds', () => {
    let capturedState: any = null;
    const host = new P2PRoomHost(
      { cardCount: 4, timerDuration: 0, goal: 80, mode: 'classification' },
      (state) => { capturedState = state; },
      () => {},
      'P2PPHS'
    );

    expect(capturedState.phase).toBe('lobby');

    // Avança para classificação
    host.advancePhase('classifying');
    expect(capturedState.phase).toBe('classifying');
    expect(capturedState.currentRoundIndex).toBe(0);

    // Pausa e despausa
    host.togglePause();
    expect(capturedState.isPaused).toBe(true);
    host.togglePause();
    expect(capturedState.isPaused).toBe(false);

    // Encerra a sala
    host.finishRoom();
    expect(capturedState.phase).toBe('finished');

    const csv = host.exportCsv();
    expect(csv).toContain('Ranking');
    expect(csv).toContain('Estudante');

    host.destroy();
  });

  it('atribui a mesma posição no pódio para empates e contabiliza metade das rodadas em justificativas', () => {
    let capturedState: any = null;
    const host = new P2PRoomHost(
      { cardCount: 8, timerDuration: 0, goal: 80, mode: 'classification' },
      (state) => { capturedState = state; },
      () => {},
      'P2PTIE'
    );

    const makeMockConn = () => ({ open: true, send: () => {}, close: () => {} });
    const c1 = makeMockConn();
    const c2 = makeMockConn();
    const c3 = makeMockConn();

    // Conecta 3 estudantes
    (host as any).handleStudentMessage(c1, { type: 'JOIN', nickname: 'Ana' });
    (host as any).handleStudentMessage(c2, { type: 'JOIN', nickname: 'Bruno' });
    (host as any).handleStudentMessage(c3, { type: 'JOIN', nickname: 'Carla' });

    const tokens = Array.from((host as any).participants.keys()) as string[];
    const [tokAna, tokBruno, tokCarla] = tokens;

    // Avança para primeira rodada
    host.advancePhase('classifying');
    const card0 = (host as any).cardList[0];

    // Ana e Bruno acertam a mesma primeira classificação; Carla erra
    const wrongCategory = card0.expectedCategory === 'esforco' ? 'dependencia' : 'esforco';
    (host as any).handleStudentMessage(c1, { type: 'SUBMIT_CATEGORY', participantToken: tokAna, category: card0.expectedCategory });
    (host as any).handleStudentMessage(c2, { type: 'SUBMIT_CATEGORY', participantToken: tokBruno, category: card0.expectedCategory });
    (host as any).handleStudentMessage(c3, { type: 'SUBMIT_CATEGORY', participantToken: tokCarla, category: wrongCategory });

    host.finishRoom();

    expect(capturedState.phase).toBe('finished');
    expect(capturedState.totalRounds).toBe(8);
    expect(capturedState.totalJustificationRounds).toBe(4);
    expect(capturedState.collectiveProgress).toBeDefined();
    expect(capturedState.collectiveProgress.totalScenarios).toBe(8);

    // Ana e Bruno devem empatar no 1º lugar; Carla deve ficar em 3º
    const ranking = capturedState.ranking;
    expect(ranking[0].nickname).toBe('Ana');
    expect(ranking[0].rank).toBe(1);
    expect(ranking[1].nickname).toBe('Bruno');
    expect(ranking[1].rank).toBe(1);
    expect(ranking[1].totalScore).toBe(ranking[0].totalScore);
    expect(ranking[2].nickname).toBe('Carla');
    expect(ranking[2].rank).toBe(3);

    expect(ranking[0].totalClassificationRounds).toBe(8);
    expect(ranking[0].totalJustificationRounds).toBe(4);

    // Estado do estudante também recebe collectiveProgress e rank correto
    const studentState = (host as any).buildStudentState(tokBruno);
    expect(studentState.collectiveProgress).toBeDefined();
    expect(studentState.totalJustificationRounds).toBe(4);
    expect(studentState.ranking.find((r: any) => r.isCurrentUser)?.rank).toBe(1);

    // CSV exportado usa denominador /4 para justificativas e /8 para classificações
    const csv = host.exportCsv();
    expect(csv).toContain('"1/8","0/4"');
    expect(csv).toContain('"1","Ana"');
    expect(csv).toContain('"1","Bruno"');
    expect(csv).toContain('"3","Carla"');

    host.destroy();
  });

  it('preserva mascotes repetidos nos participantes/ranking e expõe votos individuais por cenário apenas ao professor', () => {
    let teacherState: any = null;
    const host = new P2PRoomHost(
      { cardCount: 4, timerDuration: 0, goal: 80, mode: 'classification' },
      (state) => { teacherState = state; },
      () => {},
      'P2PMSC'
    );

    const makeMockConn = () => ({ open: true, send: () => {}, close: () => {} });
    const c1 = makeMockConn();
    const c2 = makeMockConn();

    // Dois estudantes escolhem livremente a mesma expressão do Node
    (host as any).handleStudentMessage(c1, { type: 'JOIN', nickname: 'Duda', mascotId: 'node_wink' });
    (host as any).handleStudentMessage(c2, { type: 'JOIN', nickname: 'Enzo', mascotId: 'node_wink' });

    const [tokDuda, tokEnzo] = Array.from((host as any).participants.keys()) as string[];

    host.advancePhase('classifying');
    const card0 = (host as any).cardList[0];
    const wrongCategory = card0.expectedCategory === 'esforco' ? 'dependencia' : 'esforco';
    (host as any).handleStudentMessage(c1, { type: 'SUBMIT_CATEGORY', participantToken: tokDuda, category: card0.expectedCategory });
    (host as any).handleStudentMessage(c2, { type: 'SUBMIT_CATEGORY', participantToken: tokEnzo, category: wrongCategory });

    host.finishRoom();

    expect(teacherState.participants.every((p: any) => p.mascotId === 'node_wink')).toBe(true);
    expect(teacherState.ranking.every((r: any) => r.mascotId === 'node_wink')).toBe(true);

    // Professor recebe participantVotes no scenariosSummary ao finalizar (para geração do PDF)
    const sc0 = teacherState.scenariosSummary[0];
    expect(sc0.participantVotes).toBeDefined();
    expect(sc0.participantVotes).toHaveLength(2);
    expect(sc0.participantVotes.find((v: any) => v.nickname === 'Duda')?.isCategoryCorrect).toBe(true);
    expect(sc0.participantVotes.find((v: any) => v.nickname === 'Enzo')?.isCategoryCorrect).toBe(false);

    // Estudante não recebe scenariosSummary nem votos individuais dos colegas
    const studentState = (host as any).buildStudentState(tokDuda);
    expect(studentState.scenariosSummary).toBeUndefined();

    host.destroy();
  });

  it('gera relatório em PDF sem coluna de mascote escolhido e aceita justificativa mesmo sem voto prévio de classificação', async () => {
    let teacherState: any = null;
    const host = new P2PRoomHost(
      { cardCount: 4, timerDuration: 0, goal: 80, mode: 'classification' },
      (state) => { teacherState = state; },
      () => {},
      'P2PPDF'
    );

    const makeMockConn = () => ({ open: true, send: () => {}, close: () => {} });
    const c1 = makeMockConn();
    (host as any).handleStudentMessage(c1, { type: 'JOIN', nickname: 'Lucas', mascotId: 'trix_wink' });
    const [tokLucas] = Array.from((host as any).participants.keys()) as string[];

    host.advancePhase('classifying');
    // Encontra a primeira rodada com justificativa e simula envio direto na etapa de justificativa
    const cards = (host as any).cardList;
    const justRoundIdx = cards.findIndex((c: any) => c.justifications && c.justifications.length > 0);
    (host as any).currentRoundIndex = justRoundIdx;
    host.advancePhase('justifying');
    const expectedJust = cards[justRoundIdx].justifications.find((j: any) => j.isExpected);
    (host as any).handleStudentMessage(c1, {
      type: 'SUBMIT_JUSTIFICATION',
      participantToken: tokLucas,
      justificationId: expectedJust.id
    });

    host.finishRoom();

    expect(teacherState.ranking[0].correctJustificationsCount).toBe(1);
    expect(teacherState.ranking[0].justificationPoints).toBe(60);

    await expect(
      generateRoundReportPdf(teacherState, { schoolName: ' ', className: '2B' })
    ).rejects.toThrow();

    const doc = await generateRoundReportPdf(teacherState, {
      schoolName: 'E.E. Modelo',
      className: '2º Ano B'
    });
    const pdfRaw = doc.output('datauristring');
    const pdfDecoded = Buffer.from(pdfRaw.split(',')[1] || '', 'base64').toString('latin1');

    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    expect(pdfDecoded).toContain('E.E. Modelo');
    expect(pdfDecoded).toContain('Lucas');
    expect(pdfDecoded).not.toContain('Mascote Escolhido');
    expect(pdfDecoded).not.toContain('Pódio dos Mascotes');
    expect(pdfDecoded).not.toContain('Trix');

    host.destroy();
  });
});
