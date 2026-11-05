// ---------------------------------------------------------------------------
// Helpers de formato
// ---------------------------------------------------------------------------

const CONTENT_WIDTH = 515;

const PALETTE = [
  '#0F172A',
  '#1D4ED8',
  '#0EA5E9',
  '#16A34A',
  '#F59E0B',
  '#DC2626',
  '#7C3AED',
  '#DB2777',
  '#14B8A6',
  '#64748B',
];

const num = (value: any): number => (Number.isFinite(Number(value)) ? Number(value) : 0);

const money = (value: any): string =>
  `$${num(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const truncate = (value: any, max: number): string => {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, Math.max(0, max - 1))}…` : text;
};

const safeColor = (color: any, index: number): string =>
  typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color.toUpperCase() : PALETTE[index % PALETTE.length];

const escapeXml = (value: any): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const emptyChart = (message: string): any => ({
  text: message,
  style: 'emptyText',
  margin: [0, 5, 0, 15],
});

const chartSection = (title: string, chart: any): any => ({
  stack: [{ text: title, style: 'sectionHeader' }, chart],
  unbreakable: true,
});

const svgText = (
  x: number,
  y: number,
  value: any,
  options: { size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; bold?: boolean; rotate?: number } = {},
): string => {
  const size = options.size ?? 7;
  const color = options.color ?? '#334155';
  const anchor = options.anchor ?? 'start';
  const weight = options.bold ? ' font-weight="bold"' : '';
  const transform = options.rotate ? ` transform="rotate(${options.rotate} ${x} ${y})"` : '';
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}"${weight}${transform}>${escapeXml(value)}</text>`;
};

const svgLegendItem = (x: number, y: number, label: string, color: string): string =>
  `<rect x="${x}" y="${y - 7}" width="8" height="8" rx="1" fill="${color}"/>` +
  svgText(x + 12, y, label, { size: 7, color: '#475569' });

const svgNode = (inner: string, width: number, height: number, margin: number[] = [0, 4, 0, 15]): any => ({
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${inner}</svg>`,
  width,
  height,
  margin,
});

// ---------------------------------------------------------------------------
// Gráfica 1: barras horizontales de flujo (ingresos / egresos / saldo neto)
// ---------------------------------------------------------------------------

function buildFlowChart(kpis: any): any {
  const rows = [
    { label: 'Ingresos reales', value: kpis?.income?.total, color: '#16A34A', textColor: '#15803D' },
    { label: 'Presupuesto de ingresos', value: kpis?.income?.budget, color: '#86EFAC', textColor: '#475569' },
    { label: 'Egresos reales', value: kpis?.expense?.total, color: '#DC2626', textColor: '#B91C1C' },
    { label: 'Presupuesto de egresos', value: kpis?.expense?.budget, color: '#FCA5A5', textColor: '#475569' },
    {
      label: 'Saldo neto',
      value: kpis?.net?.net,
      color: kpis?.net?.isDeficit ? '#DC2626' : '#0F172A',
      textColor: kpis?.net?.isDeficit ? '#B91C1C' : '#0F172A',
    },
  ].filter((row) => Number.isFinite(Number(row.value)));

  if (rows.length === 0) {
    return emptyChart('No hay información de flujo para el periodo seleccionado.');
  }
  if (rows.every((row) => num(row.value) === 0)) {
    return emptyChart('No hay montos registrados en el periodo seleccionado.');
  }

  const width = CONTENT_WIDTH;
  const rowHeight = 24;
  const height = rows.length * rowHeight + 4;
  const barX = 140;
  const barMaxWidth = 240;
  const maxValue = Math.max(1, ...rows.map((row) => Math.abs(num(row.value))));

  const parts: string[] = [];
  rows.forEach((row, index) => {
    const y = index * rowHeight + 6;
    const barWidth = Math.max(1, (Math.abs(num(row.value)) / maxValue) * barMaxWidth);

    parts.push(svgText(0, y + 9, row.label, { size: 8, color: '#334155' }));
    parts.push(`<rect x="${barX}" y="${y}" width="${barWidth.toFixed(2)}" height="11" rx="2" fill="${row.color}"/>`);
    parts.push(svgText(width, y + 9, money(row.value), { size: 8, color: row.textColor, anchor: 'end', bold: true }));
  });

  return svgNode(parts.join(''), width, height);
}

// ---------------------------------------------------------------------------
// Gráfica 2: barras verticales ingresos vs. presupuesto por categoría
// ---------------------------------------------------------------------------

function buildIncomeVsBudgetChart(incomeVsBudget: any): any {
  const allItems = Array.isArray(incomeVsBudget?.items) ? incomeVsBudget.items : [];
  const rows = [...allItems].sort((a: any, b: any) => num(b.actual) - num(a.actual)).slice(0, 8);

  if (rows.length === 0) {
    return emptyChart('No hay categorías de ingreso para graficar en el periodo seleccionado.');
  }

  const width = CONTENT_WIDTH;
  const legendY = 10;
  const top = 26;
  const plotHeight = 108;
  const baseY = top + plotHeight;
  const height = baseY + 24;
  const maxValue = Math.max(1, ...rows.flatMap((row: any) => [num(row.actual), num(row.budget)]));
  const slot = width / rows.length;
  const groupWidth = Math.min(slot * 0.68, 62);
  const barWidth = Math.max(3, (groupWidth - 4) / 2);
  const labelChars = Math.max(6, Math.floor(slot / 3.6));
  const yFor = (value: number) => top + plotHeight - (value / maxValue) * plotHeight;

  const parts: string[] = [];

  parts.push(svgLegendItem(0, legendY, 'Real', '#1D4ED8'));
  parts.push(svgLegendItem(70, legendY, 'Meta cumplida', '#16A34A'));
  parts.push(svgLegendItem(160, legendY, 'Presupuesto', '#CBD5E1'));
  parts.push(svgText(width, legendY, `Escala máxima: ${money(maxValue)}`, { size: 7, color: '#94A3B8', anchor: 'end' }));

  for (let grid = 0; grid <= 4; grid += 1) {
    const gridY = top + plotHeight - (plotHeight * grid) / 4;
    parts.push(
      `<line x1="0" y1="${gridY.toFixed(2)}" x2="${width}" y2="${gridY.toFixed(2)}" stroke="#E2E8F0" stroke-width="0.5"/>`,
    );
  }

  rows.forEach((row: any, index: number) => {
    const center = index * slot + slot / 2;
    const budgetX = center - groupWidth / 2;
    const actualX = budgetX + barWidth + 4;
    const budgetHeight = Math.max(1, (num(row.budget) / maxValue) * plotHeight);
    const actualHeight = Math.max(1, (num(row.actual) / maxValue) * plotHeight);
    const actualColor = num(row.budget) > 0 && num(row.actual) >= num(row.budget) ? '#16A34A' : '#1D4ED8';

    parts.push(
      `<rect x="${budgetX.toFixed(2)}" y="${(baseY - budgetHeight).toFixed(2)}" width="${barWidth.toFixed(2)}" height="${budgetHeight.toFixed(2)}" fill="#CBD5E1"/>`,
    );
    parts.push(
      `<rect x="${actualX.toFixed(2)}" y="${(baseY - actualHeight).toFixed(2)}" width="${barWidth.toFixed(2)}" height="${actualHeight.toFixed(2)}" fill="${actualColor}"/>`,
    );
    parts.push(svgText(center, baseY + 13, truncate(row.name, labelChars), { size: 6, color: '#64748B', anchor: 'middle' }));
  });

  parts.push(`<line x1="0" y1="${baseY}" x2="${width}" y2="${baseY}" stroke="#94A3B8" stroke-width="1"/>`);

  return svgNode(parts.join(''), width, height);
}

// ---------------------------------------------------------------------------
// Gráfica 3: dona de distribución de egresos
// ---------------------------------------------------------------------------

function polar(cx: number, cy: number, radius: number, angle: number) {
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

function donutSlicePath(cx: number, cy: number, outer: number, inner: number, start: number, end: number): string {
  const p0 = polar(cx, cy, outer, start);
  const p1 = polar(cx, cy, outer, end);
  const q1 = polar(cx, cy, inner, end);
  const q0 = polar(cx, cy, inner, start);
  const largeArc = end - start > Math.PI ? 1 : 0;

  return [
    `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)}`,
    `A ${outer} ${outer} 0 ${largeArc} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `L ${q1.x.toFixed(2)} ${q1.y.toFixed(2)}`,
    `A ${inner} ${inner} 0 ${largeArc} 0 ${q0.x.toFixed(2)} ${q0.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function buildExpenseDistributionChart(distribution: any): any {
  const allItems = (Array.isArray(distribution?.items) ? distribution.items : []).filter(
    (item: any) => num(item.amount) > 0,
  );

  if (allItems.length === 0) {
    return emptyChart('No hay egresos registrados en el periodo seleccionado.');
  }

  const maxSlices = 7;
  const items =
    allItems.length <= maxSlices
      ? allItems
      : [
          ...allItems.slice(0, maxSlices),
          {
            name: 'Otros',
            amount: allItems.slice(maxSlices).reduce((sum: number, item: any) => sum + num(item.amount), 0),
            color: '#94A3B8',
          },
        ];

  const total = items.reduce((sum: number, item: any) => sum + num(item.amount), 0);
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const outer = 92;
  const inner = 56;

  const parts: string[] = [];

  if (items.length === 1) {
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${outer}" fill="${safeColor(items[0].color, 0)}"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${inner}" fill="#FFFFFF"/>`);
  } else {
    let angle = -Math.PI / 2;
    items.forEach((item: any, index: number) => {
      const sweep = total > 0 ? (num(item.amount) / total) * Math.PI * 2 : 0;
      const end = angle + sweep;
      if (sweep > 0.0001) {
        parts.push(
          `<path d="${donutSlicePath(cx, cy, outer, inner, angle, end)}" fill="${safeColor(item.color, index)}" stroke="#FFFFFF" stroke-width="1"/>`,
        );
      }
      angle = end;
    });
  }

  parts.push(svgText(cx, cy - 2, money(total), { size: 11, color: '#0F172A', anchor: 'middle', bold: true }));
  parts.push(svgText(cx, cy + 13, 'Total egresos', { size: 7, color: '#64748B', anchor: 'middle' }));

  const legendBody: any[] = items.map((item: any, index: number) => {
    const percent = total > 0 ? (num(item.amount) / total) * 100 : 0;
    return [
      { text: '', fillColor: safeColor(item.color, index) },
      { text: truncate(item.name, 26), fontSize: 8, color: '#334155' },
      { text: money(item.amount), fontSize: 8, alignment: 'right' },
      { text: `${percent.toFixed(1)}%`, fontSize: 8, alignment: 'right', bold: true, color: '#475569' },
    ];
  });

  legendBody.push([
    {},
    { text: 'Total egresos', fontSize: 8, bold: true },
    { text: money(total), fontSize: 8, bold: true, alignment: 'right' },
    { text: '100%', fontSize: 8, bold: true, alignment: 'right' },
  ]);

  return {
    table: {
      widths: [size, '*'],
      body: [
        [
          { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${parts.join('')}</svg>` },
          {
            table: { widths: [10, '*', 64, 40], body: legendBody },
            layout: {
              hLineWidth: (rowIndex: number) => (rowIndex === 0 ? 0 : 0.5),
              vLineWidth: () => 0,
              hLineColor: () => '#E2E8F0',
              paddingTop: () => 2,
              paddingBottom: () => 2,
            },
          },
        ],
      ],
    },
    layout: 'noBorders',
    margin: [0, 4, 0, 15],
  };
}

// ---------------------------------------------------------------------------
// Gráfica 4: cascada del flujo (waterfall)
// ---------------------------------------------------------------------------

function buildWaterfallChart(waterfall: any): any {
  const allSteps = Array.isArray(waterfall?.steps) ? waterfall.steps : [];
  if (allSteps.length === 0) {
    return emptyChart('No hay movimientos suficientes para graficar la cascada del periodo.');
  }

  const maxSteps = 16;
  let steps = allSteps;
  if (allSteps.length > maxSteps) {
    const totalStep = allSteps[allSteps.length - 1];
    const rest = allSteps.slice(0, -1);
    const keep = new Set<number>();
    rest
      .map((step: any, index: number) => ({ index, magnitude: Math.abs(num(step.amount)) }))
      .sort((a: { magnitude: number }, b: { magnitude: number }) => b.magnitude - a.magnitude)
      .slice(0, maxSteps - 1)
      .forEach((entry: { index: number }) => keep.add(entry.index));
    steps = [...rest.filter((_: any, index: number) => keep.has(index)), totalStep];
  }

  const width = CONTENT_WIDTH;
  const legendY = 10;
  const top = 24;
  const plotHeight = 108;
  const height = top + plotHeight + 26;
  const values = steps.flatMap((step: any) => [num(step.start), num(step.end), 0]);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const span = maxValue - minValue || 1;
  const yFor = (value: number) => top + ((maxValue - value) / span) * plotHeight;

  const slot = width / steps.length;
  const barWidth = Math.max(4, Math.min(30, slot * 0.62));
  const labelChars = Math.max(6, Math.floor(slot / 3.2));

  const parts: string[] = [];

  parts.push(svgLegendItem(0, legendY, 'Ingresos', '#16A34A'));
  parts.push(svgLegendItem(70, legendY, 'Egresos', '#DC2626'));
  parts.push(svgLegendItem(140, legendY, 'Saldo final', '#0F172A'));
  parts.push(
    svgText(width, legendY, `Rango: ${money(minValue)} a ${money(maxValue)}`, { size: 7, color: '#94A3B8', anchor: 'end' }),
  );

  for (let grid = 0; grid <= 4; grid += 1) {
    const gridY = top + (plotHeight * grid) / 4;
    parts.push(
      `<line x1="0" y1="${gridY.toFixed(2)}" x2="${width}" y2="${gridY.toFixed(2)}" stroke="#E2E8F0" stroke-width="0.5"/>`,
    );
  }

  const zeroY = yFor(0);
  parts.push(`<line x1="0" y1="${zeroY.toFixed(2)}" x2="${width}" y2="${zeroY.toFixed(2)}" stroke="#94A3B8" stroke-width="1"/>`);

  let previousEnd: number | null = null;

  steps.forEach((step: any, index: number) => {
    const start = num(step.start);
    const end = num(step.end);
    const high = Math.max(start, end);
    const low = Math.min(start, end);
    const barX = index * slot + (slot - barWidth) / 2;
    const barTop = yFor(high);
    const barHeight = Math.max(1, yFor(low) - yFor(high));
    const color = step.type === 'total' ? '#0F172A' : step.type === 'decrease' ? '#DC2626' : '#16A34A';

    if (previousEnd !== null) {
      parts.push(
        `<line x1="${((index - 1) * slot + (slot + barWidth) / 2).toFixed(2)}" y1="${yFor(previousEnd).toFixed(2)}" x2="${barX.toFixed(2)}" y2="${yFor(previousEnd).toFixed(2)}" stroke="#CBD5E1" stroke-width="0.5" stroke-dasharray="2,2"/>`,
      );
    }

    parts.push(
      `<rect x="${barX.toFixed(2)}" y="${barTop.toFixed(2)}" width="${barWidth.toFixed(2)}" height="${barHeight.toFixed(2)}" fill="${color}"/>`,
    );
    parts.push(
      svgText(index * slot + slot / 2, top + plotHeight + 14, truncate(step.label, labelChars), {
        size: 6,
        color: '#64748B',
        anchor: 'middle',
      }),
    );

    previousEnd = end;
  });

  return svgNode(parts.join(''), width, height);
}

// ---------------------------------------------------------------------------
// Documento
// ---------------------------------------------------------------------------

export function getDashboardPdfDefinition(overview: any): any {
  const currentDate = new Date().toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return {
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 50],
    content: [
      {
        table: {
          widths: ['*', 'auto'],
          body: [
            [
              {
                text: 'Tortillería La Abuelita',
                style: 'brandTitle',
              },
              {
                text: `Fecha de Emisión:\n${currentDate}`,
                alignment: 'right',
                style: 'brandDate',
              },
            ],
          ],
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 15],
      },
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: '#0F172A' }] },
      { text: '', margin: [0, 5, 0, 10] },

      { text: 'Reporte Financiero Global', style: 'mainTitle', alignment: 'center' },
      { text: `Periodo: ${overview.range.label} (${overview.range.from} al ${overview.range.to})`, style: 'subtitle', alignment: 'center' },
      { text: '', margin: [0, 5, 0, 10] },

      { text: '1. Indicadores Clave de Desempeño (KPIs)', style: 'sectionHeader' },
      {
        table: {
          headerRows: 1,
          widths: ['*', '*'],
          body: [
            [
              { text: 'Indicador Financiero', style: 'tableHeader' },
              { text: 'Valor Actual', style: 'tableHeader', alignment: 'right' },
            ],
            [
              { text: 'Saldo Neto', bold: true },
              {
                text: `${money(overview.kpis.net.net)} (${overview.kpis.net.isDeficit ? 'Déficit' : 'Superávit'})`,
                alignment: 'right',
                color: overview.kpis.net.isDeficit ? '#DC2626' : '#16A34A',
                bold: true,
              },
            ],
            [
              { text: 'Ingresos Totales' },
              { text: money(overview.kpis.income.total), alignment: 'right', color: '#16A34A' },
            ],
            [
              { text: 'Egresos Totales' },
              { text: money(overview.kpis.expense.total), alignment: 'right', color: '#DC2626' },
            ],
            [
              { text: 'Disponibilidad Líquida' },
              { text: money(overview.kpis.liquidity.liquid), alignment: 'right', bold: true },
            ],
          ],
        },
        layout: {
          fillColor: (rowIndex: number) => (rowIndex === 0 ? '#0F172A' : rowIndex % 2 === 0 ? '#F8FAFC' : null),
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => '#CBD5E1',
          vLineColor: () => '#CBD5E1',
        },
        margin: [0, 5, 0, 15],
      },

      chartSection('2. Flujo del Periodo: Real vs. Presupuesto', buildFlowChart(overview.kpis)),

      { text: '3. Resumen de Ingresos por Categoría', style: 'sectionHeader' },
      overview.incomeSummary.rows.length === 0
        ? { text: 'No hay registros de ingresos en el periodo seleccionado.', style: 'emptyText', margin: [0, 5, 0, 15] }
        : {
            table: {
              headerRows: 1,
              widths: ['*', 80, 80, 70],
              body: [
                [
                  { text: 'Categoría', style: 'tableHeader' },
                  { text: 'Presupuesto', style: 'tableHeader', alignment: 'right' },
                  { text: 'Real', style: 'tableHeader', alignment: 'right' },
                  { text: 'Estado', style: 'tableHeader', alignment: 'center' },
                ],
                ...overview.incomeSummary.rows.map((row: any) => [
                  { text: row.name },
                  { text: money(row.budget), alignment: 'right' },
                  { text: money(row.actual), alignment: 'right', bold: true },
                  { text: row.status, alignment: 'center' },
                ]),
              ],
            },
            layout: {
              fillColor: (rowIndex: number) => (rowIndex === 0 ? '#0F172A' : rowIndex % 2 === 0 ? '#F8FAFC' : null),
              hLineWidth: () => 0.5,
              vLineWidth: () => 0.5,
              hLineColor: () => '#CBD5E1',
              vLineColor: () => '#CBD5E1',
            },
            margin: [0, 5, 0, 15],
          },

      chartSection('4. Ingresos vs. Presupuesto por Categoría', buildIncomeVsBudgetChart(overview.incomeVsBudget)),

      { text: '5. Resumen de Egresos por Categoría', style: 'sectionHeader' },
      overview.expenseSummary.rows.length === 0
        ? { text: 'No hay registros de egresos en el periodo seleccionado.', style: 'emptyText', margin: [0, 5, 0, 15] }
        : {
            table: {
              headerRows: 1,
              widths: ['*', 80, 80, 70],
              body: [
                [
                  { text: 'Categoría', style: 'tableHeader' },
                  { text: 'Presupuesto', style: 'tableHeader', alignment: 'right' },
                  { text: 'Real', style: 'tableHeader', alignment: 'right' },
                  { text: 'Estado', style: 'tableHeader', alignment: 'center' },
                ],
                ...overview.expenseSummary.rows.map((row: any) => [
                  { text: row.name },
                  { text: money(row.budget), alignment: 'right' },
                  { text: money(row.actual), alignment: 'right', bold: true },
                  { text: row.status, alignment: 'center' },
                ]),
              ],
            },
            layout: {
              fillColor: (rowIndex: number) => (rowIndex === 0 ? '#0F172A' : rowIndex % 2 === 0 ? '#F8FAFC' : null),
              hLineWidth: () => 0.5,
              vLineWidth: () => 0.5,
              hLineColor: () => '#CBD5E1',
              vLineColor: () => '#CBD5E1',
            },
            margin: [0, 5, 0, 15],
          },

      chartSection('6. Distribución de Egresos', buildExpenseDistributionChart(overview.distribution)),

      chartSection('7. Cascada del Flujo del Periodo', buildWaterfallChart(overview.waterfall)),
    ],
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        { text: 'Tortillería La Abuelita - Sistema de Gestión', fontSize: 8, color: '#94A3B8', margin: [40, 0, 0, 0] },
        { text: `Página ${currentPage} de ${pageCount}`, fontSize: 8, color: '#94A3B8', alignment: 'right', margin: [0, 0, 40, 0] },
      ],
    }),
    styles: {
      brandTitle: { fontSize: 16, bold: true, color: '#0F172A' },
      brandDate: { fontSize: 9, color: '#64748B' },
      mainTitle: { fontSize: 20, bold: true, color: '#0F172A', margin: [0, 0, 0, 4] },
      subtitle: { fontSize: 11, color: '#64748B', margin: [0, 0, 0, 15] },
      sectionHeader: { fontSize: 13, bold: true, color: '#1E293B', margin: [0, 10, 0, 6] },
      tableHeader: { fontSize: 9, bold: true, color: '#FFFFFF', fillColor: '#0F172A', margin: [4, 4, 4, 4] },
      emptyText: { fontSize: 9, italics: true, color: '#64748B' },
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9,
      color: '#334155',
    },
  };
}
