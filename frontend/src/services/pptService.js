import PptxGenJS from 'pptxgenjs';

function cleanColor(hex, fallback = '6D28D9') {
  if (!hex) return fallback;
  return hex.replace('#', '').toUpperCase().padEnd(6, '0').slice(0, 6);
}

function addSlideHeader(slide, title, subtitle, primary, darkText = '1E1B4B') {
  slide.addShape('rect', { x: 0, y: 0, w: 10, h: 0.08, fill: { color: primary } });
  slide.addText(title, {
    x: 0.45, y: 0.2, w: 9.1, h: 0.42, fontSize: 20, bold: true, color: darkText, fontFace: 'Calibri',
  });
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.45, y: 0.6, w: 9.1, h: 0.25, fontSize: 10, color: '64748B', fontFace: 'Calibri',
    });
  }
  slide.addShape('line', { x: 0.45, y: 0.88, w: 9.1, h: 0, line: { color: 'E2E8F0', width: 1 } });
}

function addFooter(slide, appName, slideNum, totalSlides) {
  slide.addText(`${appName}  |  Generated ${new Date().toLocaleDateString('en-IN')}`, {
    x: 0.45, y: 5.27, w: 6, h: 0.22, fontSize: 8, color: '94A3B8', fontFace: 'Calibri',
  });
  slide.addText(`Slide ${slideNum} of ${totalSlides}`, {
    x: 7.5, y: 5.27, w: 2.05, h: 0.22, fontSize: 8, color: '94A3B8', align: 'right', fontFace: 'Calibri',
  });
}

function fitRowMetrics(rowCount, maxHeight = 3.65) {
  const rowH = Math.max(0.18, Math.min(0.32, maxHeight / Math.max(rowCount + 1, 1)));
  const fontSize = rowCount > 14 ? 7 : rowCount > 10 ? 8 : 8.5;
  return { rowH, fontSize };
}

/* -------------------------------------------------------------------------- */
/* 1. EXISTING MAIN DASHBOARD PPT EXPORT                                      */
/* -------------------------------------------------------------------------- */
export async function exportDashboardToPPT({
  appName = 'UniformVault',
  primaryColor = '#7C3AED',
  secondaryColor = '#A78BFA',
  currencySymbol = '₹',
  filterSummary = 'All Categories | All Time',
  kpis,
  categoryStockData,
  uniformIssueData,
  monthlyTrendData,
  arrivalSummaryRows,
  lowStockRows,
  valuationRows,
}) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = appName;
  pptx.title = `${appName} — Executive Uniform Store Report`;

  const PRIMARY = cleanColor(primaryColor, '6D28D9');
  const SECONDARY = cleanColor(secondaryColor, '8B5CF6');
  const SOFT_BG = 'F5F3FF';
  const DARK = '1E1B4B';
  const fmtMoney = (n) => `${currencySymbol}${Number(n || 0).toLocaleString('en-IN')}`;
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-IN');

  // Slide 1: Title
  const s1 = pptx.addSlide();
  s1.background = { color: DARK };
  s1.addShape('rect', { x: 7.4, y: -0.5, w: 3.4, h: 6.6, fill: { color: PRIMARY }, rotate: 12 });
  s1.addShape('rect', { x: 0.55, y: 1.55, w: 1.1, h: 0.08, fill: { color: SECONDARY } });
  s1.addText(appName.toUpperCase(), {
    x: 0.55, y: 1.1, w: 6.5, h: 0.4, fontSize: 13, bold: true, color: SECONDARY, charSpacing: 3, fontFace: 'Calibri',
  });
  s1.addText('Uniform Store\nInventory & Analytics', {
    x: 0.55, y: 1.8, w: 6.7, h: 1.55, fontSize: 38, bold: true, color: 'FFFFFF', fontFace: 'Calibri',
  });
  s1.addText(`Active Filters: ${filterSummary}`, { x: 0.55, y: 3.55, w: 6.5, h: 0.35, fontSize: 12, color: 'DDD6FE' });
  s1.addText(`Generated on ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`, {
    x: 0.55, y: 3.92, w: 6.5, h: 0.35, fontSize: 11, color: '94A3B8',
  });

  // Slide 2: KPIs
  const s2 = pptx.addSlide();
  addSlideHeader(s2, 'Inventory Executive Summary', `Snapshot based on: ${filterSummary}`, PRIMARY);
  const kpiCards = [
    ['Total Categories', fmtNum(kpis.totalCategories), 'Active departments'],
    ['Uniform Types', fmtNum(kpis.totalUniformTypes), 'Configured types'],
    ['Available Stock', fmtNum(kpis.totalAvailableStock), 'Ready-to-issue units'],
    ['Uniforms Issued', fmtNum(kpis.totalIssued), 'Issued in range'],
    ['Stock Arrived', fmtNum(kpis.totalArrived), 'Received in range'],
    ['Low Stock Alerts', fmtNum(kpis.lowStockCount), 'At or below minimum'],
    ['Pending Reqs', fmtNum(kpis.pendingRequirements), 'Units to replenish'],
    ['Total Stock Value', fmtMoney(kpis.totalStockValue), 'At purchase price'],
  ];
  kpiCards.forEach((card, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 0.5 + col * 2.3;
    const y = 1.2 + row * 1.75;
    s2.addShape('roundRect', {
      x, y, w: 2.12, h: 1.45, rectRadius: 0.1,
      fill: { color: i === 7 ? PRIMARY : SOFT_BG },
      line: { color: i === 7 ? PRIMARY : 'DDD6FE', width: 1 },
    });
    s2.addText(card[0], { x: x + 0.14, y: y + 0.18, w: 1.84, h: 0.28, fontSize: 10, bold: true, color: i === 7 ? 'EDE9FE' : '64748B' });
    s2.addText(card[1], { x: x + 0.14, y: y + 0.52, w: 1.84, h: 0.45, fontSize: 21, bold: true, color: i === 7 ? 'FFFFFF' : DARK });
    s2.addText(card[2], { x: x + 0.14, y: y + 1.04, w: 1.84, h: 0.25, fontSize: 9, color: i === 7 ? 'DDD6FE' : '64748B' });
  });
  addFooter(s2, appName, 2, 9);

  // Slide 3: Category Stock
  const s3 = pptx.addSlide();
  addSlideHeader(s3, 'Category-Wise Stock Distribution', 'Issued vs available volume by category', PRIMARY);
  if (categoryStockData.length > 0) {
    s3.addChart(pptx.ChartType.bar, [
      { name: 'Issued Stock', labels: categoryStockData.map((d) => d.name), values: categoryStockData.map((d) => d.issued) },
      { name: 'Available Pool', labels: categoryStockData.map((d) => d.name), values: categoryStockData.map((d) => d.available) },
    ], { x: 0.45, y: 1.1, w: 5.5, h: 3.85, barDir: 'col', chartColors: [PRIMARY, SECONDARY], showLegend: true, legendPos: 'b' });
    const rows = [
      [
        { text: 'Category', options: { bold: true, fill: PRIMARY, color: 'FFFFFF' } },
        { text: 'Issued', options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: 'right' } },
        { text: 'Pool Avail', options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: 'right' } },
      ],
      ...categoryStockData.map((d) => [d.name, { text: fmtNum(d.issued), options: { align: 'right' } }, { text: fmtNum(d.available), options: { align: 'right' } }]),
    ];
    s3.addTable(rows, { x: 6.15, y: 1.2, w: 3.4, fontSize: 9, border: { pt: 0.5, color: 'E2E8F0' }, rowH: 0.34 });
  }
  addFooter(s3, appName, 3, 9);

  // Slide 4: Uniform-wise Issue
  const s4 = pptx.addSlide();
  addSlideHeader(s4, 'Uniform-Wise Issue Statistics', 'Issued quantity per uniform type', PRIMARY);
  if (uniformIssueData.length > 0) {
    s4.addChart(pptx.ChartType.bar, [
      { name: 'Issued', labels: uniformIssueData.map((d) => d.name), values: uniformIssueData.map((d) => d.issued) },
    ], { x: 0.45, y: 1.1, w: 9.1, h: 3.85, barDir: 'bar', chartColors: [PRIMARY], showLegend: false, showValue: true });
  }
  addFooter(s4, appName, 4, 9);

  // Slide 5: Monthly Trend
  const s5 = pptx.addSlide();
  addSlideHeader(s5, 'Monthly Issue & Arrival Trends', 'Rolling comparison of inflows and issues', PRIMARY);
  if (monthlyTrendData.length > 0) {
    s5.addChart(pptx.ChartType.line, [
      { name: 'Issued Qty', labels: monthlyTrendData.map((d) => d.month), values: monthlyTrendData.map((d) => d.issued) },
      { name: 'Arrived Qty', labels: monthlyTrendData.map((d) => d.month), values: monthlyTrendData.map((d) => d.arrived) },
    ], { x: 0.45, y: 1.1, w: 9.1, h: 3.85, chartColors: [PRIMARY, '10B981'], lineSize: 3, showLegend: true, legendPos: 'b' });
  }
  addFooter(s5, appName, 5, 9);

  // Slide 6: Arrivals
  const s6 = pptx.addSlide();
  addSlideHeader(s6, 'Stock Arrival Summary', 'Recent deliveries matching active filters', PRIMARY);
  const arrHeader = ['Ref No', 'Date', 'Common Item', 'Uniform Type', 'Size', 'Qty', 'Received By'].map((t, idx) => ({
    text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: idx === 5 ? 'right' : idx === 4 ? 'center' : 'left' },
  }));
  const arrData = (arrivalSummaryRows || []).slice(0, 10).map((r) => [
    r.refNo, r.date, r.commonItemName || '—', r.uniformTypeName || r.uniformName,
    { text: r.sizeLabel, options: { align: 'center' } },
    { text: fmtNum(r.quantity), options: { align: 'right' } },
    r.receivedBy || '—',
  ]);
  s6.addTable([arrHeader, ...(arrData.length ? arrData : [['No arrivals in selected period', '', '', '', '', '', '']])], {
    x: 0.45, y: 1.1, w: 9.1, fontSize: 9, border: { pt: 0.5, color: 'E2E8F0' }, rowH: 0.34,
  });
  addFooter(s6, appName, 6, 9);

  // Slide 7: Low Stock
  const s7 = pptx.addSlide();
  addSlideHeader(s7, 'Low Stock Alert Report', 'Uniform types and sizes at or below minimum stock', 'E11D48');
  const lowHeader = ['Common Item', 'Uniform Type', 'Size', 'Available', 'Min Stock', 'Shortfall'].map((t, idx) => ({
    text: t, options: { bold: true, fill: 'BE123C', color: 'FFFFFF', align: idx >= 3 ? 'right' : idx === 2 ? 'center' : 'left' },
  }));
  const lowData = (lowStockRows || []).slice(0, 10).map((r) => [
    r.commonItemName || '—', r.uniformTypeName || r.uniformName,
    { text: r.sizeLabel, options: { align: 'center' } },
    { text: fmtNum(r.availableStock), options: { align: 'right', color: 'BE123C', bold: true } },
    { text: fmtNum(r.minStock), options: { align: 'right' } },
    { text: fmtNum(Math.max(0, r.minStock - r.availableStock + 1)), options: { align: 'right' } },
  ]);
  s7.addTable([lowHeader, ...(lowData.length ? lowData : [['All items adequately stocked', '', '', '', '', '']])], {
    x: 0.45, y: 1.1, w: 9.1, fontSize: 9, border: { pt: 0.5, color: 'E2E8F0' }, rowH: 0.34,
  });
  addFooter(s7, appName, 7, 9);

  // Slide 8: Valuation
  const s8 = pptx.addSlide();
  addSlideHeader(s8, 'Stock Valuation by Uniform Type', `Total Inventory Value: ${fmtMoney(kpis.totalStockValue)}`, PRIMARY);
  const valHeader = ['Uniform Type', 'Unit Price', 'Available Qty', 'Total Value'].map((t, idx) => ({
    text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: idx >= 1 ? 'right' : 'left' },
  }));
  const valData = (valuationRows || []).slice(0, 12).map((r) => [
    r.name,
    { text: fmtMoney(r.unitPrice), options: { align: 'right' } },
    { text: fmtNum(r.available), options: { align: 'right' } },
    { text: fmtMoney(r.value), options: { align: 'right', bold: true } },
  ]);
  s8.addTable([valHeader, ...(valData.length ? valData : [['No valuation data', '', '', '']])], {
    x: 0.45, y: 1.1, w: 9.1, fontSize: 9, border: { pt: 0.5, color: 'E2E8F0' }, rowH: 0.32,
  });
  addFooter(s8, appName, 8, 9);

  // Slide 9: Summary
  const s9 = pptx.addSlide();
  s9.background = { color: DARK };
  s9.addShape('rect', { x: 0, y: 0, w: 0.16, h: 5.625, fill: { color: SECONDARY } });
  s9.addText('EXECUTIVE SUMMARY', { x: 0.65, y: 0.9, w: 8, h: 0.35, fontSize: 12, bold: true, color: SECONDARY, charSpacing: 2 });
  s9.addText('Key Highlights', { x: 0.65, y: 1.3, w: 8, h: 0.6, fontSize: 28, bold: true, color: 'FFFFFF' });
  const bullets = [
    `Active inventory holds ${fmtNum(kpis.totalAvailableStock)} units valued at ${fmtMoney(kpis.totalStockValue)}.`,
    `${fmtNum(kpis.totalIssued)} uniforms issued and ${fmtNum(kpis.totalArrived)} units received under the selected filter scope.`,
    `${fmtNum(kpis.lowStockCount)} SKU(s) are at or below minimum threshold (${fmtNum(kpis.pendingRequirements)} units suggested for replenishment).`,
  ];
  s9.addText(
    bullets.map((b) => ({ text: b, options: { bullet: { code: '25CF', color: SECONDARY }, breakLine: true, paraSpaceAfter: 16 } })),
    { x: 0.65, y: 2.25, w: 8.5, h: 2.2, fontSize: 15, color: 'E2E8F0' }
  );
  s9.addText(`Prepared automatically by ${appName}`, { x: 0.65, y: 4.85, w: 8.5, h: 0.35, fontSize: 10.5, color: '94A3B8' });

  await pptx.writeFile({ fileName: `${appName.replace(/\s+/g, '_')}_Dashboard_${new Date().toISOString().slice(0, 10)}.pptx` });
}

/* -------------------------------------------------------------------------- */
/* 2. UNIFORM DASHBOARD PPT (3 MAIN SLIDES + 1 SLIDE PER CATEGORY)            */
/* -------------------------------------------------------------------------- */
export async function exportUniformDashboardPPT({
  appName = 'UniformVault',
  primaryColor = '#7C3AED',
  secondaryColor = '#A78BFA',
  uniformMatrixRows = [], // [{ commonItemName, uniformTypeName, sizesText, arrivedMap, currentMap, issuedMap, totalArrived, totalCurrent, totalIssued, sizeList }]
  allSizes = [],          // sorted unique size labels shown as columns OR summarized compactly
  categorySections = [],  // [{ categoryName, items: [{ commonItemName, uniformTypeName, sizes: [{ label, arrived, current, issued }], totalArrived, totalCurrent, totalIssued }] }]
}) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = appName;
  pptx.title = `${appName} — Uniform Dashboard Report`;

  const PRIMARY = cleanColor(primaryColor, '6D28D9');
  const EMERALD = '059669';
  const SKY = '0284C7';
  const totalSlides = 3 + categorySections.length;

  const buildOverviewSlide = (slideNum, title, subtitle, accentColor, valueKey, totalField) => {
    const slide = pptx.addSlide();
    addSlideHeader(slide, title, subtitle, accentColor);

    const grandTotal = uniformMatrixRows.reduce((s, r) => s + (r[totalField] || 0), 0);
    slide.addShape('roundRect', { x: 7.45, y: 0.2, w: 2.1, h: 0.56, rectRadius: 0.08, fill: { color: accentColor } });
    slide.addText(`TOTAL: ${grandTotal.toLocaleString('en-IN')}`, {
      x: 7.45, y: 0.2, w: 2.1, h: 0.56, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle',
    });

    const header = [
      { text: 'Common Item', options: { bold: true, fill: accentColor, color: 'FFFFFF' } },
      { text: 'Uniform Type', options: { bold: true, fill: accentColor, color: 'FFFFFF' } },
      { text: 'Size-Wise Breakdown (Size: Qty)', options: { bold: true, fill: accentColor, color: 'FFFFFF' } },
      { text: 'Total', options: { bold: true, fill: accentColor, color: 'FFFFFF', align: 'right' } },
    ];

    const bodyRows = uniformMatrixRows.map((r) => {
      const breakdown = r.sizes
        .map((sz) => `${sz.label}: ${sz[valueKey]}`)
        .join('   |   ');
      return [
        r.commonItemName,
        { text: r.uniformTypeName, options: { bold: true } },
        breakdown || '—',
        { text: String(r[totalField] || 0), options: { bold: true, align: 'right' } },
      ];
    });

    const { rowH, fontSize } = fitRowMetrics(bodyRows.length, 3.85);
    slide.addTable([header, ...(bodyRows.length ? bodyRows : [['No configured uniform types', '', '', '0']])], {
      x: 0.45,
      y: 1.05,
      w: 9.1,
      colW: [1.35, 1.85, 5.05, 0.85],
      fontSize,
      border: { pt: 0.5, color: 'CBD5E1' },
      rowH,
      valign: 'middle',
    });

    addFooter(slide, appName, slideNum, totalSlides);
  };

  // EXACTLY 3 Main Overview Slides
  buildOverviewSlide(1, 'Slide 1 — Arrived Stock', 'All Common Uniform Items, Uniform Types & Size-Wise Arrived Quantities', EMERALD, 'arrived', 'totalArrived');
  buildOverviewSlide(2, 'Slide 2 — Current Stock', 'All Common Uniform Items, Uniform Types & Size-Wise Available Quantities', PRIMARY, 'current', 'totalCurrent');
  buildOverviewSlide(3, 'Slide 3 — Issued Stock', 'All Common Uniform Items, Uniform Types & Size-Wise Issued Quantities', SKY, 'issued', 'totalIssued');

  // 1 Dedicated Slide Per Category
  categorySections.forEach((cat, idx) => {
    const slide = pptx.addSlide();
    const slideNum = 4 + idx;
    const catArr = cat.items.reduce((s, r) => s + r.totalArrived, 0);
    const catCur = cat.items.reduce((s, r) => s + r.totalCurrent, 0);
    const catIss = cat.items.reduce((s, r) => s + r.totalIssued, 0);

    addSlideHeader(
      slide,
      `Category Analysis: ${cat.categoryName}`,
      `${cat.items.length} Assigned Uniform Type(s)  |  Arrived: ${catArr}  |  Current: ${catCur}  |  Issued: ${catIss}`,
      PRIMARY
    );

    const header = [
      { text: 'Uniform Type', options: { bold: true, fill: PRIMARY, color: 'FFFFFF' } },
      { text: 'Size-Wise Arrived', options: { bold: true, fill: EMERALD, color: 'FFFFFF' } },
      { text: 'Size-Wise Current', options: { bold: true, fill: PRIMARY, color: 'FFFFFF' } },
      { text: 'Size-Wise Issued', options: { bold: true, fill: SKY, color: 'FFFFFF' } },
      { text: 'Cur / Iss', options: { bold: true, fill: '1E1B4B', color: 'FFFFFF', align: 'center' } },
    ];

    const bodyRows = cat.items.map((item) => [
      { text: `${item.uniformTypeName}\n(${item.commonItemName})`, options: { bold: true } },
      item.sizes.map((s) => `${s.label}: ${s.arrived}`).join(', ') || '—',
      item.sizes.map((s) => `${s.label}: ${s.current}`).join(', ') || '—',
      item.sizes.map((s) => `${s.label}: ${s.issued}`).join(', ') || '—',
      { text: `${item.totalCurrent} / ${item.totalIssued}`, options: { bold: true, align: 'center' } },
    ]);

    const { rowH, fontSize } = fitRowMetrics(bodyRows.length, 3.85);
    slide.addTable([header, ...(bodyRows.length ? bodyRows : [['No uniform types assigned to this category', '', '', '', '—']])], {
      x: 0.45,
      y: 1.05,
      w: 9.1,
      colW: [1.7, 2.1, 2.1, 2.1, 1.1],
      fontSize: Math.min(fontSize, 8),
      border: { pt: 0.5, color: 'CBD5E1' },
      rowH: Math.max(rowH, 0.3),
      valign: 'middle',
    });

    addFooter(slide, appName, slideNum, totalSlides);
  });

  await pptx.writeFile({ fileName: `${appName.replace(/\s+/g, '_')}_Uniform_Dashboard_${new Date().toISOString().slice(0, 10)}.pptx` });
}

/* -------------------------------------------------------------------------- */
/* 3. PLANS & BUDGET — 10-SLIDE PLANNING PRESENTATION                         */
/* -------------------------------------------------------------------------- */
export async function exportPlanningPPT({
  appName = 'UniformVault',
  primaryColor = '#7C3AED',
  currencySymbol = '₹',
  scenario,
  headcountRows = [],
  historicalSummary,
  monthlyComparison,
  yearlyComparison,
  forecastRows = [],
  requirementRows = [],
}) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = appName;
  pptx.title = `${appName} — Procurement & Budget Plan`;

  const PRIMARY = cleanColor(primaryColor, '6D28D9');
  const DARK = '1E1B4B';
  const fmtMoney = (n) => `${currencySymbol}${Number(n || 0).toLocaleString('en-IN')}`;
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-IN');

  const totals = requirementRows.reduce(
    (acc, r) => ({
      expected: acc.expected + r.expectedReq,
      existing: acc.existing + r.existingStock,
      additional: acc.additional + r.additionalReq,
      safety: acc.safety + r.safetyStock,
      recommended: acc.recommended + r.recommendedPurchase,
      cost: acc.cost + r.totalCost,
    }),
    { expected: 0, existing: 0, additional: 0, safety: 0, recommended: 0, cost: 0 }
  );

  // 1. Planning Overview
  const s1 = pptx.addSlide();
  s1.background = { color: DARK };
  s1.addShape('rect', { x: 0, y: 0, w: 0.2, h: 5.625, fill: { color: PRIMARY } });
  s1.addText('PLANNING & PROCUREMENT REPORT', { x: 0.65, y: 1.0, w: 8, h: 0.35, fontSize: 12, bold: true, color: 'C4B5FD', charSpacing: 2 });
  s1.addText(scenario?.name || 'Demand Planning Scenario', { x: 0.65, y: 1.45, w: 8.6, h: 1.1, fontSize: 32, bold: true, color: 'FFFFFF' });
  s1.addText(`Financial Year: FY ${scenario?.financialYear || '2026-27'}   |   Safety Stock: ${scenario?.safetyStockMode === 'percentage' ? `${scenario.safetyStockValue}%` : `+${scenario?.safetyStockValue || 0} fixed`}`, {
    x: 0.65, y: 2.75, w: 8.5, h: 0.35, fontSize: 13, color: 'DDD6FE',
  });
  s1.addText(`Estimated Total Budget: ${fmtMoney(totals.cost)}   |   Recommended Purchase: ${fmtNum(totals.recommended)} units`, {
    x: 0.65, y: 3.35, w: 8.5, h: 0.4, fontSize: 14, bold: true, color: '34D399',
  });
  addFooter(s1, appName, 1, 10);

  // 2. Expected People by Category
  const s2 = pptx.addSlide();
  addSlideHeader(s2, 'Expected New People by Category', 'Planned headcount driving uniform requirements', PRIMARY);
  if (headcountRows.length) {
    s2.addChart(pptx.ChartType.bar, [
      { name: 'Expected People', labels: headcountRows.map((h) => h.categoryName), values: headcountRows.map((h) => h.count) },
    ], { x: 0.45, y: 1.15, w: 5.5, h: 3.7, chartColors: [PRIMARY], showLegend: false, showValue: true });
    s2.addTable([
      [{ text: 'Category', options: { bold: true, fill: PRIMARY, color: 'FFFFFF' } }, { text: 'New People', options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: 'right' } }],
      ...headcountRows.map((h) => [h.categoryName, { text: fmtNum(h.count), options: { align: 'right', bold: true } }]),
    ], { x: 6.2, y: 1.25, w: 3.3, fontSize: 10, border: { pt: 0.5, color: 'CBD5E1' }, rowH: 0.36 });
  }
  addFooter(s2, appName, 2, 10);

  // 3. Historical Issue Analysis
  const s3 = pptx.addSlide();
  addSlideHeader(s3, 'Historical Issue Analysis', 'Actual issued quantities across recorded uniform types', PRIMARY);
  const histByUni = historicalSummary?.byUniform || [];
  if (histByUni.length) {
    s3.addChart(pptx.ChartType.bar, [
      { name: 'Historical Issued', labels: histByUni.map((u) => u.name), values: histByUni.map((u) => u.qty) },
    ], { x: 0.45, y: 1.15, w: 9.1, h: 3.75, barDir: 'bar', chartColors: [PRIMARY], showLegend: false, showValue: true });
  }
  addFooter(s3, appName, 3, 10);

  // 4. Monthly & Yearly Comparison
  const s4 = pptx.addSlide();
  addSlideHeader(s4, 'Monthly & Yearly Issue Comparison', 'Period-over-period change in actual uniform consumption', PRIMARY);
  const cmpRows = [
    ['Comparison Metric', 'Period A', 'Period B', 'Difference', '% Change'].map((t, i) => ({
      text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: i >= 1 ? 'right' : 'left' },
    })),
    ['Monthly Comparison', fmtNum(monthlyComparison?.aQty || 0), fmtNum(monthlyComparison?.bQty || 0), fmtNum(monthlyComparison?.diff || 0), `${monthlyComparison?.pctLabel || '—'}`],
    ['Yearly Comparison', fmtNum(yearlyComparison?.aQty || 0), fmtNum(yearlyComparison?.bQty || 0), fmtNum(yearlyComparison?.diff || 0), `${yearlyComparison?.pctLabel || '—'}`],
  ];
  s4.addTable(cmpRows, { x: 0.45, y: 1.4, w: 9.1, fontSize: 11, border: { pt: 0.5, color: 'CBD5E1' }, rowH: 0.5 });
  addFooter(s4, appName, 4, 10);

  // 5. Predicted Uniform Requirements
  const s5 = pptx.addSlide();
  addSlideHeader(s5, 'Predicted Uniform Requirements', 'Statistical demand forecast based on historical issues', PRIMARY);
  const fHeader = ['Uniform Type', 'Avg / Month', 'Predicted Next Month', 'Avg / Year', 'Predicted Next Year'].map((t, i) => ({
    text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: i >= 1 ? 'right' : 'left' },
  }));
  const fRows = forecastRows.slice(0, 12).map((f) => [
    f.name,
    { text: String(f.avgMonthly), options: { align: 'right' } },
    { text: String(f.predNextMonth), options: { align: 'right', bold: true } },
    { text: String(f.avgYearly), options: { align: 'right' } },
    { text: String(f.predNextYear), options: { align: 'right', bold: true } },
  ]);
  const fm = fitRowMetrics(fRows.length, 3.6);
  s5.addTable([fHeader, ...(fRows.length ? fRows : [['Insufficient historical data for forecast', '—', '—', '—', '—']])], {
    x: 0.45, y: 1.1, w: 9.1, fontSize: fm.fontSize, border: { pt: 0.5, color: 'CBD5E1' }, rowH: fm.rowH,
  });
  addFooter(s5, appName, 5, 10);

  // 6. Existing Stock Analysis
  const s6 = pptx.addSlide();
  addSlideHeader(s6, 'Existing Stock Analysis', 'Expected demand vs currently available stock', PRIMARY);
  const topReq = requirementRows.slice(0, 10);
  if (topReq.length) {
    s6.addChart(pptx.ChartType.bar, [
      { name: 'Expected Requirement', labels: topReq.map((r) => `${r.uniformTypeName}`), values: topReq.map((r) => r.expectedReq) },
      { name: 'Existing Stock', labels: topReq.map((r) => `${r.uniformTypeName}`), values: topReq.map((r) => r.existingStock) },
    ], { x: 0.45, y: 1.15, w: 9.1, h: 3.75, chartColors: [PRIMARY, '10B981'], showLegend: true, legendPos: 'b' });
  }
  addFooter(s6, appName, 6, 10);

  // 7. Additional Purchase Requirements
  const s7 = pptx.addSlide();
  addSlideHeader(s7, 'Additional Purchase Requirements', 'Net shortfall after deducting existing store inventory', PRIMARY);
  const rHeader = ['Uniform Type', 'Expected', 'Existing', 'Additional', 'Recommended'].map((t, i) => ({
    text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: i >= 1 ? 'right' : 'left' },
  }));
  const rBody = requirementRows.slice(0, 12).map((r) => [
    r.uniformTypeName,
    { text: fmtNum(r.expectedReq), options: { align: 'right' } },
    { text: fmtNum(r.existingStock), options: { align: 'right' } },
    { text: fmtNum(r.additionalReq), options: { align: 'right', bold: true } },
    { text: fmtNum(r.recommendedPurchase), options: { align: 'right', bold: true, color: 'B45309' } },
  ]);
  const rm = fitRowMetrics(rBody.length, 3.6);
  s7.addTable([rHeader, ...rBody], { x: 0.45, y: 1.1, w: 9.1, fontSize: rm.fontSize, border: { pt: 0.5, color: 'CBD5E1' }, rowH: rm.rowH });
  addFooter(s7, appName, 7, 10);

  // 8. Safety Stock Recommendations
  const s8 = pptx.addSlide();
  addSlideHeader(s8, 'Safety Stock Recommendations', `Configured rule: ${scenario?.safetyStockMode === 'percentage' ? `${scenario.safetyStockValue}% of requirement` : `Fixed +${scenario?.safetyStockValue || 0} units per uniform type`}`, PRIMARY);
  const sfBody = requirementRows.slice(0, 12).map((r) => [
    r.uniformTypeName,
    { text: fmtNum(r.additionalReq), options: { align: 'right' } },
    { text: fmtNum(r.safetyStock), options: { align: 'right', bold: true, color: PRIMARY } },
    { text: fmtNum(r.recommendedPurchase), options: { align: 'right', bold: true } },
  ]);
  s8.addTable([
    ['Uniform Type', 'Additional Req', 'Safety Buffer', 'Recommended Purchase'].map((t, i) => ({
      text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: i >= 1 ? 'right' : 'left' },
    })),
    ...sfBody,
  ], { x: 0.45, y: 1.1, w: 9.1, fontSize: rm.fontSize, border: { pt: 0.5, color: 'CBD5E1' }, rowH: rm.rowH });
  addFooter(s8, appName, 8, 10);

  // 9. Estimated Purchase Budget
  const s9 = pptx.addSlide();
  addSlideHeader(s9, 'Estimated Purchase Budget', `Total Projected Budget: ${fmtMoney(totals.cost)}`, PRIMARY);
  const bBody = requirementRows.slice(0, 12).map((r) => [
    r.uniformTypeName,
    { text: fmtNum(r.recommendedPurchase), options: { align: 'right' } },
    { text: fmtMoney(r.unitPrice), options: { align: 'right' } },
    { text: fmtMoney(r.totalCost), options: { align: 'right', bold: true } },
  ]);
  s9.addTable([
    ['Uniform Type', 'Rec. Qty', 'Unit Price', 'Estimated Cost'].map((t, i) => ({
      text: t, options: { bold: true, fill: PRIMARY, color: 'FFFFFF', align: i >= 1 ? 'right' : 'left' },
    })),
    ...bBody,
  ], { x: 0.45, y: 1.1, w: 9.1, fontSize: rm.fontSize, border: { pt: 0.5, color: 'CBD5E1' }, rowH: rm.rowH });
  addFooter(s9, appName, 9, 10);

  // 10. Final Procurement Summary
  const s10 = pptx.addSlide();
  s10.background = { color: DARK };
  s10.addShape('rect', { x: 0, y: 0, w: 0.2, h: 5.625, fill: { color: '10B981' } });
  s10.addText('FINAL PROCUREMENT SUMMARY', { x: 0.65, y: 0.9, w: 8, h: 0.35, fontSize: 12, bold: true, color: '34D399', charSpacing: 2 });
  s10.addText(scenario?.name || 'Budget Summary', { x: 0.65, y: 1.3, w: 8.5, h: 0.6, fontSize: 28, bold: true, color: 'FFFFFF' });
  const bullets = [
    `Total Expected Uniform Requirement: ${fmtNum(totals.expected)} units.`,
    `Existing Store Stock Offset: ${fmtNum(totals.existing)} units.`,
    `Net Additional Requirement: ${fmtNum(totals.additional)} units + ${fmtNum(totals.safety)} safety buffer.`,
    `Recommended Total Purchase Order: ${fmtNum(totals.recommended)} units.`,
    `Estimated Procurement Budget: ${fmtMoney(totals.cost)}.`,
  ];
  s10.addText(
    bullets.map((b) => ({ text: b, options: { bullet: { code: '25CF', color: '34D399' }, breakLine: true, paraSpaceAfter: 12 } })),
    { x: 0.65, y: 2.2, w: 8.5, h: 2.6, fontSize: 14.5, color: 'E2E8F0' }
  );
  addFooter(s10, appName, 10, 10);

  await pptx.writeFile({ fileName: `${(scenario?.name || 'Planning_Report').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pptx` });
}
