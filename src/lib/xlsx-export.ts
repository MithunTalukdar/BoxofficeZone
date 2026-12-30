import { csvFormulaSafe } from "@/lib/csv";

type CellValue = string | number;
type SheetInput = { name: string; rows: Record<string, CellValue>[] };

type ExportOptions = {
  title?: string;
  subtitle?: string;
  includeSummary?: boolean;
  summaryTotalRows?: number;
  summaryTotalLabel?: string;
};

const MONEY_VALUE_RE =
  /^(-?)(?:\$|€|£|¥|₹|₩|CN¥|USD\s*|EUR\s*|GBP\s*|INR\s*|AUD\s*|CAD\s*|SGD\s*|AED\s*|CHF\s*|JPY\s*|CNY\s*|KRW\s*)([\d,]+(?:\.\d{1,2})?)$/;

const MONEY_HEADER_RE = /\b(total paid|net payout|amount paid|gross|net|fee|discount|price|amount|revenue|total|payout|balance)\b/i;
const STATUS_HEADER_RE = /^(status|payment status|result|state|payout status)$/i;

const POSITIVE_STATUS_RE = /\b(paid|completed|complete|confirmed|approved|active|accepted|success|succeeded|settled|verified|winner|selected|issued)\b/i;
const PENDING_STATUS_RE = /\b(pending|processing|under review|in review|draft|scheduled|awaiting|open|hold|queued|partial)\b/i;
const NEGATIVE_STATUS_RE = /\b(failed|refunded|refund|cancelled|canceled|rejected|declined|disputed|expired|void|revoked|suspended|chargeback|error)\b/i;

const TAB_COLORS = ["FF1E293B", "FF0F766E", "FF2563EB", "FF7C3AED", "FFB45309", "FFBE123C"];

// Style indices matching BUILD_STYLES_XML() below (exact 0-based cellXfs order).
const S = {
  DEFAULT: 0,
  BANNER_TITLE: 1,     // Obsidian #0F172A, white bold 15pt, left, vcenter
  BANNER_SUB: 2,       // Royal violet #5B21B6, white 10pt, left, vcenter
  META_LABEL: 3,       // Lavender #EDE9FE, #4C1D95 bold 9.5pt, bordered
  META_VALUE: 4,       // Soft #F5F3FF, #1E293B 9.5pt, bordered
  COL_HEADER: 5,       // Deep indigo #1E293B, white bold 10pt, bordered, wrap
  DATA_TEXT: 6,        // White, #0F172A 10pt, left, bordered, wrap
  DATA_TEXT_ALT: 7,    // Slate-50 #F8FAFC, #0F172A 10pt, left, bordered, wrap
  DATA_NUM: 8,         // White, #0F172A 10pt, right, bordered, #,##0.00
  DATA_NUM_ALT: 9,     // Slate-50 #F8FAFC, right, bordered, #,##0.00
  DATA_INT: 10,        // White, right, bordered, #,##0
  DATA_INT_ALT: 11,    // Slate-50 #F8FAFC, right, bordered, #,##0
  DATA_MONEY_TEXT: 12, // White, right, bold #065F46, bordered
  DATA_MONEY_ALT: 13,  // Slate-50, right, bold #065F46, bordered
  STATUS_OK: 14,       // Emerald #ECFDF5, #065F46 bold, center, bordered
  STATUS_WARN: 15,     // Amber #FEF3C7, #92400E bold, center, bordered
  STATUS_ERR: 16,      // Rose #FEE2E2, #991B1B bold, center, bordered
  TOTAL_LABEL: 17,     // Lavender #EDE9FE, #1E1B4B bold 10.5pt, top/bottom medium violet border
  TOTAL_INT: 18,       // Lavender #EDE9FE, #1E1B4B bold 10.5pt, right, #,##0
  TOTAL_NUM: 19,       // Lavender #EDE9FE, #065F46 bold 10.5pt, right, #,##0.00
  TOTAL_NOTE: 20,      // Lavender #EDE9FE, #4C1D95 italic 9.5pt, left
  EMPTY_ROW: 21,       // White muted italic center, bordered
  SHEET_SUB_BAR: 22,   // Soft #EDE9FE, #4C1D95 bold 9.5pt, left, bottom accent border
  DATA_CENTER: 23,     // White, center, bordered
  DATA_CENTER_ALT: 24, // Slate-50, center, bordered
} as const;

function buildStylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="#,##0.00"/>
  </numFmts>
  <fonts count="13">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="15"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
    <font><sz val="10"/><color rgb="FFEDE9FE"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF4C1D95"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10"/><color rgb="FF065F46"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF065F46"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF92400E"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF991B1B"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF1E1B4B"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF065F46"/><name val="Calibri"/><family val="2"/></font>
    <font><i/><sz val="9.5"/><color rgb="FF4C1D95"/><name val="Calibri"/><family val="2"/></font>
    <font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/><family val="2"/></font>
  </fonts>
  <fills count="11">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF5B21B6"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDE9FE"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF5F3FF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="5">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FF334155"/></left>
      <right style="thin"><color rgb="FF334155"/></right>
      <top style="medium"><color rgb="FF5B21B6"/></top>
      <bottom style="medium"><color rgb="FF5B21B6"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="medium"><color rgb="FF5B21B6"/></top>
      <bottom style="double"><color rgb="FF5B21B6"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFDDD6FE"/></left>
      <right style="thin"><color rgb="FFDDD6FE"/></right>
      <top style="thin"><color rgb="FFDDD6FE"/></top>
      <bottom style="medium"><color rgb="FF7C3AED"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="25">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="165" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="5" fillId="7" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="7" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="7" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="8" fillId="10" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="9" fillId="4" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="9" fillId="4" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="10" fillId="4" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="11" fillId="4" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
    <xf numFmtId="0" fontId="12" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  <dxfs count="0"/>
  <tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
}

function safeCell(value: CellValue | null | undefined): CellValue {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  return csvFormulaSafe(String(value ?? ""));
}

function parseNumericMoney(value: CellValue | null | undefined): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const m = value.trim().match(MONEY_VALUE_RE);
  if (!m) return null;
  const num = Number(m[2].replace(/,/g, ""));
  if (!Number.isFinite(num)) return null;
  return m[1] === "-" ? -num : num;
}

function autoCols(headers: string[], matrix: CellValue[][], minW = 14) {
  return headers.map((h, colIdx) => {
    let maxLen = String(h).length + 5;
    for (let r = 0; r < Math.min(matrix.length, 300); r++) {
      const cell = matrix[r]?.[colIdx];
      if (cell === null || cell === undefined) continue;
      maxLen = Math.max(maxLen, String(cell).length + 4);
    }
    return { wch: Math.min(50, Math.max(minW, maxLen)) };
  });
}

function sanitizeSheetName(raw: string, used: Set<string>): string {
  const cleaned = raw.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Sheet";
  let candidate = cleaned;
  let i = 2;
  while (used.has(candidate)) {
    const suffix = ` ${i}`;
    candidate = cleaned.slice(0, 31 - suffix.length) + suffix;
    i++;
  }
  used.add(candidate);
  return candidate;
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetter(index: number): string {
  let n = index;
  let out = "";
  while (n >= 0) {
    out = String.fromCharCode((n % 26) + 65) + out;
    n = Math.floor(n / 26) - 1;
  }
  return out;
}

function statusStyle(value: CellValue): number | null {
  const s = String(value ?? "").trim();
  if (!s) return null;
  if (NEGATIVE_STATUS_RE.test(s)) return S.STATUS_ERR;
  if (PENDING_STATUS_RE.test(s)) return S.STATUS_WARN;
  if (POSITIVE_STATUS_RE.test(s)) return S.STATUS_OK;
  return null;
}

function renderCellXml(ref: string, value: CellValue, styleId: number): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${ref}" s="${styleId}"><v>${value}</v></c>`;
  }
  const str = String(value ?? "");
  const preserve = /^\s|\s$/.test(str) || str.includes("\n");
  return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t${preserve ? ' xml:space="preserve"' : ""}>${xmlEscape(str)}</t></is></c>`;
}

type StyledRow = {
  height: number;
  cells: { value: CellValue; style: number }[];
};

type StyledSheetSpec = {
  name: string;
  tabColor: string;
  colWidths: number[];
  rows: StyledRow[];
  merges: string[];
  autoFilter?: string;
  freezeRows: number;
};

function buildWorksheetXml(spec: StyledSheetSpec): string {
  const lastCol = colLetter(Math.max(0, spec.colWidths.length - 1));
  const lastRow = Math.max(1, spec.rows.length);

  const colsXml = spec.colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w.toFixed(1)}" customWidth="1"/>`)
    .join("");

  const rowsXml = spec.rows
    .map((row, rIdx) => {
      const rNum = rIdx + 1;
      const cells = row.cells
        .map((cell, cIdx) => renderCellXml(`${colLetter(cIdx)}${rNum}`, cell.value, cell.style))
        .join("");
      return `<row r="${rNum}" ht="${row.height}" customHeight="1">${cells}</row>`;
    })
    .join("");

  const paneXml =
    spec.freezeRows > 0
      ? `<pane ySplit="${spec.freezeRows}" topLeftCell="A${spec.freezeRows + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${spec.freezeRows + 1}" sqref="A${spec.freezeRows + 1}"/>`
      : "";

  const autoFilterXml = spec.autoFilter ? `<autoFilter ref="${spec.autoFilter}"/>` : "";
  const mergesXml =
    spec.merges.length > 0
      ? `<mergeCells count="${spec.merges.length}">${spec.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`
      : "";

  // Strict ECMA-376 child element order so Excel opens with ZERO repair prompts.
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><tabColor rgb="${spec.tabColor}"/><pageSetUpPr fitToPage="1"/></sheetPr>
  <dimension ref="A1:${lastCol}${lastRow}"/>
  <sheetViews><sheetView showGridLines="1" workbookViewId="0">${paneXml}</sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  ${autoFilterXml}
  ${mergesXml}
  <pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.25" footer="0.25"/>
  <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0" paperSize="9"/>
</worksheet>`;
}

/**
 * Generates styled OOXML `.xlsx` bytes using SheetJS as the container builder
 * and JSZip to inject native Excel styles, borders, zebra striping, merged
 * banners, tab colors, frozen header panes, and print setup.
 */
export async function buildStyledWorkbookBytes(
  filename: string,
  sheets: SheetInput[],
  options?: ExportOptions,
): Promise<Uint8Array> {
  const [XLSX, JSZipMod] = await Promise.all([import("xlsx"), import("jszip")]);
  const JSZip = JSZipMod.default ?? JSZipMod;

  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();
  const includeSummary = options?.includeSummary ?? sheets.length >= 1;
  const generatedAt = new Date().toISOString().slice(0, 19).replace("T", " ") + " UTC";
  const reportTitle = options?.title ?? filename.replace(/\.xlsx$/i, "").replace(/[-_]+/g, " ");
  const reportSubtitle = options?.subtitle ?? "BoxOfficeZone Structured Excel Export";

  const builtSheets: {
    name: string;
    rowCount: number;
    detectedTotal: string;
    numericSum: number | null;
    moneyLabel: string | null;
    spec: StyledSheetSpec;
    ws: ReturnType<typeof XLSX.utils.aoa_to_sheet>;
  }[] = [];

  for (let sIdx = 0; sIdx < sheets.length; sIdx++) {
    const sheet = sheets[sIdx];
    const safeName = sanitizeSheetName(sheet.name, usedNames);
    const headers = sheet.rows.length > 0 ? Object.keys(sheet.rows[0]) : ["Status"];
    const colCount = Math.max(4, headers.length);
    const effectiveHeaders =
      headers.length >= colCount
        ? headers
        : [...headers, ...Array.from({ length: colCount - headers.length }, () => "")];
    const lastCol = colLetter(headers.length - 1);

    const bodyMatrix: CellValue[][] = sheet.rows.map((row) =>
      headers.map((h) => safeCell(row[h])),
    );

    const moneyColIdx = headers.findIndex((h) => MONEY_HEADER_RE.test(h));
    let detectedTotal = "—";
    let numericSum: number | null = null;
    let moneyLabel: string | null = null;

    if (moneyColIdx >= 0 && sheet.rows.length > 0) {
      let sum = 0;
      let count = 0;
      for (const row of sheet.rows) {
        const parsed = parseNumericMoney(row[headers[moneyColIdx]]);
        if (parsed !== null) {
          sum += parsed;
          count++;
        }
      }
      if (count > 0) {
        numericSum = Number(sum.toFixed(2));
        moneyLabel = headers[moneyColIdx];
        detectedTotal = `${numericSum.toFixed(2)} (${moneyLabel})`;
      }
    }

    // Also build SheetJS worksheet container (preserves !cols / !autofilter metadata).
    const ws = XLSX.utils.aoa_to_sheet([headers, ...bodyMatrix]);
    const colWidthsObj = autoCols(effectiveHeaders, bodyMatrix.map((r) => [
      ...r,
      ...Array.from({ length: Math.max(0, effectiveHeaders.length - r.length) }, () => ""),
    ]), 16);
    ws["!cols"] = colWidthsObj;
    if (bodyMatrix.length > 0 && headers.length > 0) {
      ws["!autofilter"] = { ref: `A3:${lastCol}${bodyMatrix.length + 3}` };
    }

    const styledRows: StyledRow[] = [];
    const padRow = (fillStyle: number, firstText: CellValue = ""): StyledRow => ({
      height: 30,
      cells: Array.from({ length: colCount }, (_, i) => ({
        value: i === 0 ? firstText : "",
        style: fillStyle,
      })),
    });

    // Row 1: Obsidian title banner
    styledRows.push(padRow(S.BANNER_TITLE, safeCell(`${reportTitle} — ${safeName}`)));
    // Row 2: Lavender metadata bar
    styledRows.push({
      height: 22,
      cells: Array.from({ length: colCount }, (_, i) => ({
        value:
          i === 0
            ? safeCell(`${reportSubtitle} · ${sheet.rows.length} record${sheet.rows.length === 1 ? "" : "s"} · Generated ${generatedAt}`)
            : "",
        style: S.SHEET_SUB_BAR,
      })),
    });
    // Row 3: Deep indigo column headers
    styledRows.push({
      height: 28,
      cells: Array.from({ length: colCount }, (_, i) => ({
        value: i < headers.length ? safeCell(headers[i]) : "",
        style: S.COL_HEADER,
      })),
    });

    // Body rows (zebra-striped + full thin borders + status highlights + right-aligned numbers)
    if (bodyMatrix.length === 0) {
      styledRows.push({
        height: 28,
        cells: Array.from({ length: colCount }, (_, i) => ({
          value: i === 0 ? "No records available for this selection." : "",
          style: S.EMPTY_ROW,
        })),
      });
    } else {
      for (let r = 0; r < bodyMatrix.length; r++) {
        const alt = r % 2 === 1;
        const cells = Array.from({ length: colCount }, (_, c) => {
          if (c >= headers.length) return { value: "", style: alt ? S.DATA_TEXT_ALT : S.DATA_TEXT };
          const h = headers[c];
          const val = bodyMatrix[r][c];
          if (STATUS_HEADER_RE.test(h)) {
            const st = statusStyle(val);
            if (st !== null) return { value: val, style: st };
            return { value: val, style: alt ? S.DATA_CENTER_ALT : S.DATA_CENTER };
          }
          if (typeof val === "number") {
            const isMoneyCol = MONEY_HEADER_RE.test(h);
            if (isMoneyCol) return { value: val, style: alt ? S.DATA_NUM_ALT : S.DATA_NUM };
            return {
              value: val,
              style: Number.isInteger(val)
                ? (alt ? S.DATA_INT_ALT : S.DATA_INT)
                : (alt ? S.DATA_NUM_ALT : S.DATA_NUM),
            };
          }
          if (MONEY_HEADER_RE.test(h) && parseNumericMoney(val) !== null) {
            return { value: val, style: alt ? S.DATA_MONEY_ALT : S.DATA_MONEY_TEXT };
          }
          return { value: val, style: alt ? S.DATA_TEXT_ALT : S.DATA_TEXT };
        });
        styledRows.push({ height: 22, cells });
      }
    }

    // Bold Totals footer row when money column is detected
    if (numericSum !== null && moneyColIdx >= 0 && bodyMatrix.length > 0) {
      styledRows.push({
        height: 26,
        cells: Array.from({ length: colCount }, (_, c) => {
          if (c === 0) return { value: `TOTAL (${sheet.rows.length} record${sheet.rows.length === 1 ? "" : "s"})`, style: S.TOTAL_LABEL };
          if (c === moneyColIdx) return { value: numericSum, style: S.TOTAL_NUM };
          return { value: "", style: S.TOTAL_LABEL };
        }),
      });
    }

    const merges = [
      `A1:${colLetter(colCount - 1)}1`,
      `A2:${colLetter(colCount - 1)}2`,
    ];
    if (bodyMatrix.length === 0) {
      merges.push(`A4:${colLetter(colCount - 1)}4`);
    }

    const colWidths = colWidthsObj.map((c, idx) =>
      idx === 0 ? Math.max(22, c.wch) : Math.max(15, c.wch),
    );
    const totalLineLen = Math.max(reportTitle.length, reportSubtitle.length) + 12;
    const widthSum = colWidths.reduce((a, b) => a + b, 0);
    if (widthSum < totalLineLen) {
      colWidths[colWidths.length - 1] += totalLineLen - widthSum;
    }

    builtSheets.push({
      name: safeName,
      rowCount: sheet.rows.length,
      detectedTotal,
      numericSum,
      moneyLabel,
      ws,
      spec: {
        name: safeName,
        tabColor: TAB_COLORS[sIdx % TAB_COLORS.length],
        colWidths,
        rows: styledRows,
        merges,
        autoFilter: bodyMatrix.length > 0 ? `A3:${lastCol}${bodyMatrix.length + 3}` : undefined,
        freezeRows: 3,
      },
    });
  }

  const allSpecs: StyledSheetSpec[] = [];

  if (includeSummary) {
    const summaryName = sanitizeSheetName("Summary", new Set(usedNames));
    const totalRows = options?.summaryTotalRows ?? builtSheets.reduce((s, b) => s + b.rowCount, 0);
    const totalLabel = options?.summaryTotalLabel ?? "Total Records Across Sheets";
    const totalTabs = builtSheets.length + 1;
    const summaryNote =
      options?.summaryTotalRows !== undefined
        ? "Split category tabs mirror All Records"
        : "Combined across exported tabs";

    const sumRows: StyledRow[] = [
      {
        height: 36,
        cells: [
          { value: safeCell(reportTitle), style: S.BANNER_TITLE },
          { value: "", style: S.BANNER_TITLE },
          { value: "", style: S.BANNER_TITLE },
          { value: "", style: S.BANNER_TITLE },
        ],
      },
      {
        height: 24,
        cells: [
          { value: safeCell(reportSubtitle), style: S.BANNER_SUB },
          { value: "", style: S.BANNER_SUB },
          { value: "", style: S.BANNER_SUB },
          { value: "", style: S.BANNER_SUB },
        ],
      },
      {
        height: 23,
        cells: [
          { value: "Generated On", style: S.META_LABEL },
          { value: generatedAt, style: S.META_VALUE },
          { value: "Total Workbook Tabs", style: S.META_LABEL },
          { value: `${totalTabs} tabs (incl. Summary)`, style: S.META_VALUE },
        ],
      },
      {
        height: 10,
        cells: [
          { value: "", style: S.DEFAULT },
          { value: "", style: S.DEFAULT },
          { value: "", style: S.DEFAULT },
          { value: "", style: S.DEFAULT },
        ],
      },
      {
        height: 28,
        cells: [
          { value: "Sheet Name", style: S.COL_HEADER },
          { value: "Records", style: S.COL_HEADER },
          { value: "Detected Total", style: S.COL_HEADER },
          { value: "Notes", style: S.COL_HEADER },
        ],
      },
    ];

    builtSheets.forEach((b, idx) => {
      const alt = idx % 2 === 1;
      sumRows.push({
        height: 23,
        cells: [
          { value: b.name, style: alt ? S.DATA_TEXT_ALT : S.DATA_TEXT },
          { value: b.rowCount, style: alt ? S.DATA_INT_ALT : S.DATA_INT },
          {
            value: b.detectedTotal,
            style: b.numericSum !== null
              ? (alt ? S.DATA_MONEY_ALT : S.DATA_MONEY_TEXT)
              : (alt ? S.DATA_CENTER_ALT : S.DATA_CENTER),
          },
          {
            value: b.name === "All Records" ? "Complete master ledger" : "Filtered category tab",
            style: alt ? S.DATA_TEXT_ALT : S.DATA_TEXT,
          },
        ],
      });
    });

    sumRows.push({
      height: 10,
      cells: [
        { value: "", style: S.DEFAULT },
        { value: "", style: S.DEFAULT },
        { value: "", style: S.DEFAULT },
        { value: "", style: S.DEFAULT },
      ],
    });
    sumRows.push({
      height: 28,
      cells: [
        { value: safeCell(totalLabel), style: S.TOTAL_LABEL },
        { value: totalRows, style: S.TOTAL_INT },
        { value: safeCell(summaryNote), style: S.TOTAL_NOTE },
        { value: "", style: S.TOTAL_NOTE },
      ],
    });

    const summaryTotalRowIdx = sumRows.length;
    allSpecs.push({
      name: summaryName,
      tabColor: "FF5B21B6",
      colWidths: [34, 24, 30, 30],
      rows: sumRows,
      merges: ["A1:D1", "A2:D2", `C${summaryTotalRowIdx}:D${summaryTotalRowIdx}`],
      freezeRows: 5,
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Summary"]]), summaryName);
  }

  for (const built of builtSheets) {
    allSpecs.push(built.spec);
    XLSX.utils.book_append_sheet(wb, built.ws, built.name);
  }

  const rawArray = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  const zip = await JSZip.loadAsync(rawArray);
  zip.file("xl/styles.xml", buildStylesXml());
  allSpecs.forEach((spec, idx) => {
    zip.file(`xl/worksheets/sheet${idx + 1}.xml`, buildWorksheetXml(spec));
  });
  return zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

/**
 * Exports a clean, structured, richly styled, formula-safe `.xlsx` workbook
 * with borders, zebra stripes, dark banners, status highlights, auto-fitted
 * columns, auto-filters, frozen header panes, and an executive Summary tab.
 */
export async function exportWorkbook(
  filename: string,
  sheets: SheetInput[],
  options?: ExportOptions,
) {
  const bytes = await buildStyledWorkbookBytes(filename, sheets, options);
  const outName = /\.xlsx$/i.test(filename) ? filename : `${filename}.xlsx`;

  if (typeof document !== "undefined" && typeof URL !== "undefined") {
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const blob = new Blob([ab], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = outName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }

  const XLSX = await import("xlsx");
  const wb = XLSX.read(bytes, { type: "array" });
  XLSX.writeFile(wb, outName);
}

/**
 * Convenience helper for table exports (Creator & Organizer dashboards):
 * builds a real styled `.xlsx` workbook with a Summary tab, an "All Records" tab,
 * and automatic separate category/type tabs when a Type/Status column exists.
 */
export async function exportTabularXlsx(
  title: string,
  headers: string[],
  rows: string[][],
  filename: string,
  options?: { subtitle?: string; splitByHeader?: string },
) {
  const toObjects = (list: string[][]): Record<string, CellValue>[] =>
    list.map((r) => {
      const obj: Record<string, CellValue> = {};
      headers.forEach((h, i) => {
        obj[h] = safeCell(r[i] ?? "");
      });
      return obj;
    });

  const sheets: SheetInput[] = [{ name: "All Records", rows: toObjects(rows) }];

  const splitHeader =
    options?.splitByHeader ??
    headers.find((h) => /^type$/i.test(h)) ??
    headers.find((h) => /^status$/i.test(h));
  const splitIdx = splitHeader ? headers.indexOf(splitHeader) : -1;

  if (splitIdx >= 0 && rows.length > 0) {
    const groups = new Map<string, string[][]>();
    for (const r of rows) {
      const key = (r[splitIdx] || "Other").trim() || "Other";
      const list = groups.get(key) ?? [];
      list.push(r);
      groups.set(key, list);
    }
    if (groups.size > 1 && groups.size <= 10) {
      for (const [groupName, groupRows] of groups) {
        sheets.push({ name: groupName, rows: toObjects(groupRows) });
      }
    }
  }

  await exportWorkbook(filename, sheets, {
    title,
    subtitle: options?.subtitle ?? "BoxOfficeZone — Separated Tables by Category",
    includeSummary: true,
    summaryTotalRows: rows.length,
    summaryTotalLabel: "Unique Records (All Records tab)",
  });
}
