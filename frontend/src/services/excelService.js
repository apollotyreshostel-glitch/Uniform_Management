import ExcelJS from 'exceljs';

function triggerDownload(buffer, filename) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports filtered rows to a styled enterprise Excel workbook using ExcelJS
 */
export async function exportReportToExcel({
  title,
  subtitle,
  sheetName = 'Report',
  filename = 'report.xlsx',
  columns,
  rows,
  primaryHex = '#6d28d9',
  totalsRow = null,
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'UniformVault Management System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName.slice(0, 31), {
    views: [{ showGridLines: true }],
  });

  const cleanHex = (primaryHex || '#6d28d9').replace('#', '').toUpperCase();
  const argbPrimary = `FF${cleanHex.padEnd(6, '0').slice(0, 6)}`;
  const colCount = columns.length;

  // Title banner
  sheet.mergeCells(1, 1, 1, colCount);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argbPrimary } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 30;

  // Subtitle / metadata row
  sheet.mergeCells(2, 1, 2, colCount);
  const subCell = sheet.getCell(2, 1);
  subCell.value = `${subtitle || ''}  |  Generated: ${new Date().toLocaleString('en-IN')}  |  Rows: ${rows.length}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF4B5563' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3FF' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 20;

  // Blank spacer
  sheet.getRow(3).height = 8;

  // Header row (Row 4)
  const headerRow = sheet.getRow(4);
  headerRow.height = 24;
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4C1D95' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: col.align || 'left',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF3B0764' } },
      bottom: { style: 'medium', color: { argb: 'FF3B0764' } },
      left: { style: 'thin', color: { argb: 'FF5B21B6' } },
      right: { style: 'thin', color: { argb: 'FF5B21B6' } },
    };
  });

  // Data rows
  rows.forEach((rowObj, rIdx) => {
    const excelRow = sheet.getRow(5 + rIdx);
    excelRow.height = 20;
    const isAlt = rIdx % 2 === 1;
    columns.forEach((col, cIdx) => {
      const cell = excelRow.getCell(cIdx + 1);
      const val = col.value ? col.value(rowObj, rIdx) : rowObj[col.key];
      cell.value = val ?? '';
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1F2937' } };
      if (isAlt) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF9FF' } };
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align || (typeof val === 'number' ? 'right' : 'left'),
      };
      if (col.numFmt) {
        cell.numFmt = col.numFmt;
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
    });
  });

  // Optional totals row
  if (totalsRow) {
    const totalRowIndex = 5 + rows.length;
    const excelRow = sheet.getRow(totalRowIndex);
    excelRow.height = 24;
    columns.forEach((col, cIdx) => {
      const cell = excelRow.getCell(cIdx + 1);
      const val = totalsRow[col.key];
      cell.value = val !== undefined ? val : cIdx === 0 ? 'TOTAL' : '';
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF2E1065' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
      cell.alignment = { vertical: 'middle', horizontal: col.align || (typeof val === 'number' ? 'right' : 'left') };
      if (col.numFmt && typeof val === 'number') cell.numFmt = col.numFmt;
      cell.border = {
        top: { style: 'medium', color: { argb: argbPrimary } },
        bottom: { style: 'medium', color: { argb: argbPrimary } },
        left: { style: 'thin', color: { argb: 'FFDDD6FE' } },
        right: { style: 'thin', color: { argb: 'FFDDD6FE' } },
      };
    });
  }

  // Column widths & auto filter
  columns.forEach((col, idx) => {
    const column = sheet.getColumn(idx + 1);
    const headerLen = String(col.header || '').length;
    const maxDataLen = rows.reduce((max, r, rIdx) => {
      const v = col.value ? col.value(r, rIdx) : r[col.key];
      return Math.max(max, String(v ?? '').length);
    }, 0);
    column.width = col.width || Math.min(Math.max(headerLen, maxDataLen) + 4, 34);
  });

  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4 + Math.max(rows.length, 1), column: colCount },
  };

  sheet.pageSetup = {
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, filename);
}

/**
 * Exports multi-sheet Planning & Budget Report (Headcounts + Uniform Requirements + Size-Wise Breakdown)
 */
export async function exportPlanningToExcel({
  appName = 'UniformVault',
  scenario,
  headcountRows = [],
  requirementRows = [],
  sizeBreakdownRows = [],
  primaryHex = '#6d28d9',
  currencySymbol = '₹',
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = appName;
  workbook.created = new Date();

  const cleanHex = (primaryHex || '#6d28d9').replace('#', '').toUpperCase();
  const argbPrimary = `FF${cleanHex.padEnd(6, '0').slice(0, 6)}`;

  const styleSheet = (sheet, title, subtitle, columns, rows, totalsRow = null) => {
    const colCount = columns.length;
    sheet.mergeCells(1, 1, 1, colCount);
    const tCell = sheet.getCell(1, 1);
    tCell.value = title;
    tCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argbPrimary } };
    tCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    sheet.getRow(1).height = 28;

    sheet.mergeCells(2, 1, 2, colCount);
    const sCell = sheet.getCell(2, 1);
    sCell.value = subtitle;
    sCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF4B5563' } };
    sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3FF' } };
    sCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    sheet.getRow(2).height = 19;

    const hRow = sheet.getRow(4);
    hRow.height = 23;
    columns.forEach((col, i) => {
      const c = hRow.getCell(i + 1);
      c.value = col.header;
      c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4C1D95' } };
      c.alignment = { vertical: 'middle', horizontal: col.align || 'left' };
    });

    rows.forEach((r, rIdx) => {
      const row = sheet.getRow(5 + rIdx);
      columns.forEach((col, cIdx) => {
        const c = row.getCell(cIdx + 1);
        c.value = col.value ? col.value(r, rIdx) : r[col.key] ?? '';
        c.font = { name: 'Calibri', size: 10 };
        c.alignment = { vertical: 'middle', horizontal: col.align || 'left' };
        if (col.numFmt) c.numFmt = col.numFmt;
        c.border = {
          bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        };
      });
    });

    if (totalsRow) {
      const tr = sheet.getRow(5 + rows.length);
      tr.height = 23;
      columns.forEach((col, cIdx) => {
        const c = tr.getCell(cIdx + 1);
        c.value = totalsRow[col.key] ?? (cIdx === 0 ? 'TOTAL' : '');
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF2E1065' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
        c.alignment = { vertical: 'middle', horizontal: col.align || 'left' };
        if (col.numFmt && typeof totalsRow[col.key] === 'number') c.numFmt = col.numFmt;
      });
    }

    columns.forEach((col, i) => {
      sheet.getColumn(i + 1).width = col.width || 16;
    });
  };

  const s1 = workbook.addWorksheet('Budget Summary');
  const totExpected = requirementRows.reduce((s, r) => s + r.expectedReq, 0);
  const totExisting = requirementRows.reduce((s, r) => s + r.existingStock, 0);
  const totAdd = requirementRows.reduce((s, r) => s + r.additionalReq, 0);
  const totSafety = requirementRows.reduce((s, r) => s + r.safetyStock, 0);
  const totRec = requirementRows.reduce((s, r) => s + r.recommendedPurchase, 0);
  const totCost = requirementRows.reduce((s, r) => s + r.totalCost, 0);

  styleSheet(
    s1,
    `${appName} — ${scenario?.name || 'Planning Scenario'}`,
    `FY ${scenario?.financialYear || '2026-27'}  |  Safety Stock: ${scenario?.safetyStockMode === 'percentage' ? `${scenario.safetyStockValue}%` : `+${scenario?.safetyStockValue || 0} fixed`}  |  Generated: ${new Date().toLocaleString('en-IN')}`,
    [
      { header: 'Common Item', key: 'commonItemName', width: 16 },
      { header: 'Uniform Type', key: 'uniformTypeName', width: 24 },
      { header: 'Expected Req', key: 'expectedReq', align: 'right', width: 14, numFmt: '#,##0' },
      { header: 'Existing Stock', key: 'existingStock', align: 'right', width: 14, numFmt: '#,##0' },
      { header: 'Additional Req', key: 'additionalReq', align: 'right', width: 14, numFmt: '#,##0' },
      { header: 'Safety Stock', key: 'safetyStock', align: 'right', width: 13, numFmt: '#,##0' },
      { header: 'Recommended Qty', key: 'recommendedPurchase', align: 'right', width: 16, numFmt: '#,##0' },
      { header: `Unit Price (${currencySymbol})`, key: 'unitPrice', align: 'right', width: 15, numFmt: '#,##0' },
      { header: `Total Cost (${currencySymbol})`, key: 'totalCost', align: 'right', width: 18, numFmt: '#,##0' },
    ],
    requirementRows,
    {
      commonItemName: 'OVERALL TOTAL',
      expectedReq: totExpected,
      existingStock: totExisting,
      additionalReq: totAdd,
      safetyStock: totSafety,
      recommendedPurchase: totRec,
      totalCost: totCost,
    }
  );

  const s2 = workbook.addWorksheet('Category Headcounts');
  styleSheet(
    s2,
    'Category-Wise Expected New People',
    `Scenario: ${scenario?.name || ''}`,
    [
      { header: 'S.No', key: 'sno', align: 'center', width: 8, value: (_, i) => i + 1 },
      { header: 'Category', key: 'categoryName', width: 26 },
      { header: 'Expected New People', key: 'count', align: 'right', width: 22, numFmt: '#,##0' },
    ],
    headcountRows,
    { sno: 'TOTAL', count: headcountRows.reduce((s, h) => s + h.count, 0) }
  );

  const s3 = workbook.addWorksheet('Size-Wise Requirement');
  styleSheet(
    s3,
    'Size-Wise Procurement Breakdown',
    'Estimated size split based on historical size demand (even split when no history exists)',
    [
      { header: 'Common Item', key: 'commonItemName', width: 16 },
      { header: 'Uniform Type', key: 'uniformTypeName', width: 22 },
      { header: 'Size', key: 'sizeLabel', align: 'center', width: 10 },
      { header: 'Est. Required', key: 'expectedReq', align: 'right', width: 14, numFmt: '#,##0' },
      { header: 'Existing Stock', key: 'existingStock', align: 'right', width: 14, numFmt: '#,##0' },
      { header: 'Additional Req', key: 'additionalReq', align: 'right', width: 14, numFmt: '#,##0' },
      { header: 'Safety Stock', key: 'safetyStock', align: 'right', width: 12, numFmt: '#,##0' },
      { header: 'Rec. Purchase', key: 'recommendedPurchase', align: 'right', width: 14, numFmt: '#,##0' },
    ],
    sizeBreakdownRows
  );

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${(scenario?.name || 'Planning_Report').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
