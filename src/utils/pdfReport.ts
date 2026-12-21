import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { P2PLiveRoomState } from '../engine/p2pTypes';
import mascotesStartImg from '../assets/images/mascotes_start_em.png';

export interface PdfReportMetadata {
  schoolName: string;
  className: string;
}

const RGB_CHARCOAL: [number, number, number] = [30, 29, 29];
const RGB_OFFWHITE: [number, number, number] = [244, 244, 244];
const RGB_WHITE: [number, number, number] = [255, 255, 255];
const RGB_BLUE: [number, number, number] = [49, 177, 255];
const RGB_BLUE_DARK: [number, number, number] = [32, 118, 170];
const RGB_YELLOW: [number, number, number] = [255, 205, 64];
const RGB_NEON: [number, number, number] = [200, 255, 0];
const RGB_RED: [number, number, number] = [226, 0, 0];
const RGB_GREEN_DARK: [number, number, number] = [22, 128, 60];
const RGB_MUTED: [number, number, number] = [95, 95, 95];

async function imageUrlToDataUrl(url: string): Promise<string | null> {
  if (typeof window === 'undefined' || !url) return null;
  if (url.startsWith('data:image/')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function formatCategoryLabel(cat: string | null | undefined): string {
  if (cat === 'esforco') return 'Esforço Cognitivo';
  if (cat === 'dependencia') return 'Dependência Cognitiva';
  if (cat === 'depende_do_contexto') return 'Depende do Contexto';
  return 'Não votou';
}

function drawStartEmStrip(doc: jsPDF, y: number, width: number) {
  const segments: Array<[number, number, number]> = [
    [248, 0, 0],
    [206, 102, 255],
    [49, 177, 255],
    [200, 255, 0]
  ];
  const segW = width / segments.length;
  segments.forEach((rgb, idx) => {
    doc.setFillColor(...rgb);
    doc.rect(idx * segW, y, segW + 0.5, 2.2, 'F');
  });
}

function slugifyFilePart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'turma';
}

export async function generateRoundReportPdf(
  liveState: P2PLiveRoomState,
  meta: PdfReportMetadata
): Promise<jsPDF> {
  const schoolName = meta.schoolName.trim();
  const className = meta.className.trim();
  if (!schoolName || !className) {
    throw new Error('Nome da Escola e Turma são obrigatórios para emitir o relatório.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const mascotesGroupDataUrl = await imageUrlToDataUrl(mascotesStartImg);
  const ranking = liveState.ranking || [];
  const top3 = ranking.filter(r => r.rank <= 3);

  // =========================================================================
  // CABEÇALHO INSTITUCIONAL START EM 2.0 / RADAR COGNITIVO
  // =========================================================================
  doc.setFillColor(...RGB_CHARCOAL);
  doc.rect(0, 0, pageWidth, 42, 'F');
  drawStartEmStrip(doc, 0, pageWidth);

  doc.setTextColor(...RGB_NEON);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('START BY ALURA  ·  IA NA ESCOLA: CRIANDO NOSSA POLÍTICA DE USO', marginX, 11);

  doc.setTextColor(...RGB_WHITE);
  doc.setFontSize(18);
  doc.text('Relatório Pedagógico · Radar Cognitivo', marginX, 20);

  doc.setTextColor(210, 210, 210);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const issuedAt = new Date().toLocaleString('pt-BR');
  doc.text(
    `Sala ${liveState.roomCode}  ·  Emitido em ${issuedAt}  ·  ${liveState.participantsCount} estudantes  ·  ${liveState.totalRounds} cenários`,
    marginX,
    27
  );

  if (mascotesGroupDataUrl) {
    try {
      doc.addImage(mascotesGroupDataUrl, 'PNG', pageWidth - marginX - 30, 8, 28, 21);
    } catch {
      // ignora se imagem indisponível
    }
  }

  // Faixa de Identificação Obrigatória: Escola e Turma
  doc.setFillColor(...RGB_OFFWHITE);
  doc.setDrawColor(210, 210, 210);
  doc.roundedRect(marginX, 46, contentWidth, 20, 2.5, 2.5, 'FD');

  doc.setTextColor(...RGB_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ESCOLA', marginX + 4, 52.5);
  doc.text('TURMA', marginX + contentWidth * 0.58, 52.5);

  doc.setTextColor(...RGB_CHARCOAL);
  doc.setFontSize(11.5);
  doc.text(doc.splitTextToSize(schoolName, contentWidth * 0.52)[0] || schoolName, marginX + 4, 60);
  doc.text(doc.splitTextToSize(className, contentWidth * 0.36)[0] || className, marginX + contentWidth * 0.58, 60);

  // =========================================================================
  // PAINEL DE SINTONIA COLETIVA DA TURMA
  // =========================================================================
  const collective = liveState.collectiveProgress;
  const targetGoal = liveState.settings.goal ?? 80;
  const collectivePercent = collective?.collectivePercent ?? 0;
  const goalMet = collective?.goalMet ?? false;
  const scenariosMeetingGoal = collective?.scenariosMeetingGoal ?? 0;
  const totalScenarios = collective?.totalScenarios ?? liveState.totalRounds;
  const totalCorrectVotes = collective?.totalCorrectVotes ?? 0;
  const totalVotesCount = collective?.totalVotesCount ?? 0;

  let cursorY = 71;
  doc.setFillColor(goalMet ? 30 : 255, goalMet ? 29 : 250, goalMet ? 29 : 232);
  doc.setDrawColor(...(goalMet ? RGB_NEON : RGB_YELLOW));
  doc.setLineWidth(0.5);
  doc.roundedRect(marginX, cursorY, contentWidth, 23, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...(goalMet ? RGB_NEON : RGB_CHARCOAL));
  doc.text(
    goalMet ? 'META COLETIVA ATINGIDA' : 'OPORTUNIDADE FORMATIVA DA TURMA',
    marginX + 4,
    cursorY + 7
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...(goalMet ? RGB_WHITE : RGB_CHARCOAL));
  doc.text(
    `Sintonia coletiva da turma: ${collectivePercent}% (Objetivo fixado: ${targetGoal}%)  ·  ${totalCorrectVotes} de ${totalVotesCount} votos em sintonia`,
    marginX + 4,
    cursorY + 13.5
  );
  doc.text(
    `Cenários que alcançaram o objetivo: ${scenariosMeetingGoal} de ${totalScenarios}`,
    marginX + 4,
    cursorY + 19
  );

  cursorY += 29;

  // =========================================================================
  // DESTAQUE DO PÓDIO TOP 3
  // =========================================================================
  if (top3.length > 0) {
    doc.setTextColor(...RGB_CHARCOAL);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('PÓDIO - TOP 3', marginX, cursorY);
    cursorY += 4;

    const cardCount = Math.min(top3.length, 6);
    const cols = Math.min(cardCount, 3);
    const gap = 4;
    const cardW = (contentWidth - gap * (cols - 1)) / cols;
    const cardH = 20;

    top3.slice(0, 6).forEach((entry, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = marginX + col * (cardW + gap);
      const y = cursorY + row * (cardH + 3);
      const isFirst = entry.rank === 1;

      const borderRgb: [number, number, number] = isFirst ? RGB_YELLOW : [200, 200, 200];
      doc.setFillColor(...(isFirst ? RGB_CHARCOAL : RGB_OFFWHITE));
      doc.setDrawColor(...borderRgb);
      doc.roundedRect(x, y, cardW, cardH, 2, 2, 'FD');

      const textX = x + 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...(isFirst ? RGB_YELLOW : RGB_BLUE_DARK));
      doc.text(`${entry.rank}º LUGAR`, textX, y + 6);

      doc.setFontSize(10);
      doc.setTextColor(...(isFirst ? RGB_WHITE : RGB_CHARCOAL));
      doc.text(doc.splitTextToSize(entry.nickname, cardW - 8)[0] || entry.nickname, textX, y + 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const subTextRgb: [number, number, number] = isFirst ? [210, 210, 210] : RGB_MUTED;
      doc.setTextColor(...subTextRgb);
      doc.text(`${entry.totalScore} pts`, textX, y + 16.8);
    });

    const rowsUsed = Math.ceil(Math.min(top3.length, 6) / cols);
    cursorY += rowsUsed * (cardH + 3) + 4;
  }

  // =========================================================================
  // CLASSIFICAÇÃO GERAL COMPLETA
  // =========================================================================
  doc.setTextColor(...RGB_CHARCOAL);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Classificação Final dos Estudantes', marginX, cursorY);
  cursorY += 3;

  const totalJustFallback = liveState.totalJustificationRounds ?? Math.round(liveState.totalRounds / 2);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: 18 },
    head: [['Pos.', 'Estudante', 'Classificações', 'Justificativas', 'Total']],
    body: ranking.map(row => [
      `${row.rank}º`,
      row.nickname,
      `${row.correctCategoriesCount}/${row.totalClassificationRounds ?? liveState.totalRounds} (${row.categoryPoints} pts)`,
      `${row.correctJustificationsCount}/${row.totalJustificationRounds ?? totalJustFallback} (${row.justificationPoints} pts)`,
      `${row.totalScore} pts`
    ]),
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: RGB_CHARCOAL
    },
    headStyles: {
      fillColor: RGB_CHARCOAL,
      textColor: RGB_WHITE,
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [248, 248, 248]
    },
    columnStyles: {
      0: { halign: 'center', fontStyle: 'bold', cellWidth: 14 },
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'right', fontStyle: 'bold', textColor: RGB_BLUE_DARK }
    }
  });

  // =========================================================================
  // DESEMPENHO POR CENÁRIO COM VOTOS INDIVIDUAIS (EXCLUSIVO DO PDF)
  // =========================================================================
  const scenarios = liveState.scenariosSummary || [];
  if (scenarios.length > 0) {
    doc.addPage();
    let sy = 16;

    doc.setTextColor(...RGB_CHARCOAL);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Desempenho Detalhado por Cenário e Votos Individuais', marginX, sy);
    sy += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...RGB_MUTED);
    doc.text(
      `Registro pedagógico privado da turma ${className} (${schoolName}) com a resposta individual de cada estudante.`,
      marginX,
      sy
    );
    sy += 7;

    scenarios.forEach((sc, idx) => {
      if (sy > pageHeight - 75) {
        doc.addPage();
        sy = 16;
      }

      // Cabeçalho do Cenário
      const scAccuracy = sc.accuracyPercent ?? 0;
      const scGoalMet = Boolean(sc.goalMet);
      const expectedLabel = formatCategoryLabel(sc.expectedCategory);
      const scenarioLines = doc.splitTextToSize(`"${sc.text}"`, contentWidth - 8);
      const boxHeight = 14 + scenarioLines.length * 4.5;

      doc.setFillColor(...RGB_OFFWHITE);
      doc.setDrawColor(...(scGoalMet ? RGB_BLUE : RGB_YELLOW));
      doc.setLineWidth(0.4);
      doc.roundedRect(marginX, sy, contentWidth, boxHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...RGB_CHARCOAL);
      doc.text(`Cenário ${idx + 1} de ${scenarios.length}`, marginX + 4, sy + 6);

      doc.setFontSize(8.5);
      doc.setTextColor(...(scGoalMet ? RGB_GREEN_DARK : RGB_BLUE_DARK));
      doc.text(
        `Gabarito: ${expectedLabel}  ·  Sintonia: ${scAccuracy}% (${scGoalMet ? 'Na meta' : 'Abaixo da meta'})`,
        pageWidth - marginX - 4,
        sy + 6,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...RGB_CHARCOAL);
      doc.text(scenarioLines, marginX + 4, sy + 12);

      sy += boxHeight + 2;

      // Explicação Pedagógica resumida
      if (sc.shortExplanation) {
        const expLines = doc.splitTextToSize(`Critério pedagógico: ${sc.shortExplanation}`, contentWidth);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(...RGB_MUTED);
        doc.text(expLines, marginX, sy + 3);
        sy += expLines.length * 3.8 + 2;
      }

      // Tabela de Votos Individuais dos Participantes neste cenário
      const votes = sc.participantVotes || [];
      if (votes.length > 0) {
        const headCols = sc.hasJustification
          ? [['Estudante', 'Classificação Votada', 'Justificativa Escolhida', 'Pts']]
          : [['Estudante', 'Classificação Votada', 'Resultado', 'Pts']];

        const bodyRows = votes.map(v => {
          const catText = formatCategoryLabel(v.categoryChoice);
          if (sc.hasJustification) {
            const justStatus = v.justificationText
              ? `${v.isJustificationCorrect ? 'Correta: ' : 'Divergente: '}${v.justificationText}`
              : 'Sem justificativa';
            return [
              v.nickname,
              v.categoryChoice ? `${v.isCategoryCorrect ? 'Correta: ' : 'Divergente: '}${catText}` : 'Não votou',
              justStatus,
              `${v.pointsEarned}`
            ];
          }
          const resultLabel = !v.categoryChoice
            ? 'Não respondeu'
            : v.isCategoryCorrect
            ? 'Correta'
            : 'Divergente';
          return [
            v.nickname,
            catText,
            resultLabel,
            `${v.pointsEarned}`
          ];
        });

        autoTable(doc, {
          startY: sy,
          margin: { left: marginX, right: marginX, bottom: 18 },
          head: headCols,
          body: bodyRows,
          styles: {
            fontSize: 7.8,
            cellPadding: 2,
            textColor: RGB_CHARCOAL,
            overflow: 'linebreak'
          },
          headStyles: {
            fillColor: [46, 45, 45],
            textColor: RGB_WHITE,
            fontStyle: 'bold'
          },
          columnStyles: sc.hasJustification
            ? {
                0: { cellWidth: 36, fontStyle: 'bold' },
                1: { cellWidth: 42 },
                3: { halign: 'right', cellWidth: 14, fontStyle: 'bold' }
              }
            : {
                0: { cellWidth: 52, fontStyle: 'bold' },
                2: { cellWidth: 34 },
                3: { halign: 'right', cellWidth: 14, fontStyle: 'bold' }
              },
          didParseCell: (data) => {
            if (data.section === 'body' && data.column.index === 1) {
              const rawVal = String(data.cell.raw || '');
              if (rawVal.startsWith('Correta:')) {
                data.cell.styles.textColor = RGB_GREEN_DARK;
              } else if (rawVal.startsWith('Divergente:')) {
                data.cell.styles.textColor = RGB_RED;
              }
            }
            if (data.section === 'body' && data.column.index === 2) {
              const rawVal = String(data.cell.raw || '');
              if (rawVal === 'Correta' || rawVal.startsWith('Correta:')) {
                data.cell.styles.textColor = RGB_GREEN_DARK;
              } else if (rawVal === 'Divergente' || rawVal.startsWith('Divergente:')) {
                data.cell.styles.textColor = RGB_RED;
              }
            }
          }
        });

        sy = ((doc as any).lastAutoTable?.finalY ?? sy + 20) + 8;
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...RGB_MUTED);
        doc.text('Nenhum participante registrado nesta rodada.', marginX, sy + 4);
        sy += 10;
      }
    });
  }

  // Rodapé consistente em todas as páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(220, 220, 220);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...RGB_MUTED);
    doc.text(
      `Radar Cognitivo · ${schoolName} · Turma ${className} · Sala ${liveState.roomCode}`,
      marginX,
      pageHeight - 7
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 7, { align: 'right' });
  }

  const filename = `relatorio-radar-${slugifyFilePart(className)}-${liveState.roomCode}.pdf`;
  if (typeof document !== 'undefined') {
    doc.save(filename);
  }
  return doc;
}
