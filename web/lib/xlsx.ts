import { crc32, deflateRawSync } from "node:zlib";

// A small Excel writer. Text is stored as text, never as a formula, so a name like "=1+1" cannot run anything.
export type Cell = string | number | { day: string } | null;
export type Sheet = { name: string; head: { label: string; width: number }[]; rows: Cell[][] };

const safe = (s: string) => s.toWellFormed().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const col = (n: number): string => (n < 26 ? "" : col(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + (n % 26));
function cell(v: Cell, x: number, y: number, head = false) {
  const r = `${col(x)}${y}`;
  if (v === null || v === "") return "";
  if (typeof v === "number") return `<c r="${r}"><v>${v}</v></c>`;
  if (typeof v === "object") return `<c r="${r}" s="2"><v>${(Date.parse(`${v.day}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000}</v></c>`;
  return `<c r="${r}" t="inlineStr"${head ? ' s="1"' : ""}><is><t xml:space="preserve">${safe(v)}</t></is></c>`;
}
function sheetXml(s: Sheet) {
  const end = `${col(s.head.length - 1)}${s.rows.length + 1}`;
  return `${XML}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.head.map((h, i) => `<col min="${i + 1}" max="${i + 1}" width="${h.width}" customWidth="1"/>`).join("")}</cols><sheetData>` +
    `<row r="1">${s.head.map((h, i) => cell(h.label, i, 1, true)).join("")}</row>${s.rows.map((r, y) => `<row r="${y + 2}">${r.map((v, x) => cell(v, x, y + 2)).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`;
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PKG = "http://schemas.openxmlformats.org/package/2006", KIND = "application/vnd.openxmlformats-officedocument.spreadsheetml";

export function workbook(sheets: Sheet[]): Buffer {
  return zip([
    ["[Content_Types].xml", `${XML}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${KIND}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${KIND}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${KIND}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${safe(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${PKG}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mm\\-yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Nirmala UI"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Nirmala UI"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E0B0A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]);
}

function zip(files: [string, string][]): Buffer {
  const parts: Buffer[] = [], index: Buffer[] = [];
  let at = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text), body = deflateRawSync(raw), file = Buffer.from(name), h = Buffer.alloc(26);
    // version 2.0, no flags, deflate, 1 January 2000
    h.writeUInt16LE(20, 0); h.writeUInt16LE(8, 4); h.writeUInt16LE(0x2821, 8); h.writeUInt32LE(crc32(raw), 10); h.writeUInt32LE(body.length, 14); h.writeUInt32LE(raw.length, 18); h.writeUInt16LE(file.length, 22);
    const c = Buffer.alloc(14); c.writeUInt32LE(at, 10);
    parts.push(Buffer.from("PK\x03\x04", "latin1"), h, file, body);
    index.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), h, c, file);
    at += 4 + h.length + file.length + body.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(18);
  end.writeUInt16LE(files.length, 4); end.writeUInt16LE(files.length, 6); end.writeUInt32LE(dir.length, 8); end.writeUInt32LE(at, 12);
  return Buffer.concat([...parts, dir, Buffer.from("PK\x05\x06", "latin1"), end]);
}
export const sheetFile = (file: Buffer, name: string) => new Response(new Uint8Array(file), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${name}.xlsx"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
