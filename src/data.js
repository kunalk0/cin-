export const source = 'https://www.mospi.gov.in/uploads/publications_reports/publications_reports1763618655097_29a4a622-fa4c-47e9-abba-b549e27a1bbb_NIC_2025.xlsx';

const sectionIcons = {
  A: 'sprout', B: 'mountain', C: 'factory', D: 'zap', E: 'droplets',
  F: 'hard-hat', G: 'shopping-cart', H: 'truck', I: 'utensils',
};

export const levels = ['Section','Division','Group','Class','Subclass'];
export const iconFor = code => sectionIcons[code] || 'layers';

function cellText(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    if (value.richText) return value.richText.map(part => part.text).join('').trim();
    return cellText(value.result ?? value.text);
  }
  return String(value).trim();
}

export function readRows(workbook) {
  const entries = new Map();
  for (const sheet of workbook.worksheets) {
    const parents = [];
    let titleColumn;
    let genericCodeColumn;
    let previous;
    const codeColumns = new Map();
    sheet.eachRow(row => {
      const values = new Map();
      row.eachCell((cell, column) => {
        if (cell.isMerged && cell.master.address !== cell.address) return;
        const value = typeof cell.value === 'number' && /^0{2,7}$/.test(cell.numFmt)
          ? String(cell.value).padStart(cell.numFmt.length, '0')
          : cellText(cell.value);
        if (value) values.set(column, value);
      });
      const fields = [...values];
      const labels = fields.filter(([, value]) => /^(?:nic\s+)?(?:section|division|group|sub[ -]?class|class)(?:\s+code)?$/i.test(value));
      const description = fields.find(([, value]) => /description|(?:activity|industry)\s+(?:name|title)|^(?:activity|title)$/i.test(value));
      const codeHeader = fields.find(([, value]) => /^(?:nic(?:\s*2025)?\s*)?code$/i.test(value));
      if (labels.length || (description && codeHeader)) {
        for (const [column, value] of labels) {
          const level = levels.findIndex(name => value.replace(/^nic\s+/i, '').replace(/[ -]/g, '').toLowerCase().startsWith(name.toLowerCase()));
          if (level >= 0) codeColumns.set(column, level);
        }
        if (codeHeader) genericCodeColumn = codeHeader[0];
        if (description) titleColumn = description[0];
        return;
      }

      const heading = fields.map(([, value]) => value.match(/^(SECTION|DIVISION)\s+([A-Z]|\d{2})\s*:\s*(.+)$/is)).find(Boolean);
      if (heading) {
        const [, kind, code, title] = heading;
        const level = kind.toUpperCase() === 'SECTION' ? 0 : 1;
        const parent = level ? parents[0] ?? null : null;
        parents[level] = code;
        parents.length = level + 1;
        previous = { code, title, level, parent, note: '' };
        entries.set(code, previous);
        return;
      }

      const candidates = fields.flatMap(([column, value]) => {
        if (titleColumn && column >= titleColumn) return [];
        if (genericCodeColumn && column !== genericCodeColumn && !codeColumns.has(column)) return [];
        const prefixed = value.match(/^(Section|Division|Group|Subclass|Class)\s*[:–-]?\s*([A-Z]|\d{1,7})$/i);
        const raw = prefixed?.[2] ?? value;
        if (!/^(?:[A-Z]|\d{1,7})$/.test(raw)) return [];
        let level = prefixed ? levels.findIndex(name => name.toLowerCase() === prefixed[1].toLowerCase()) : codeColumns.get(column);
        if (!/^[A-Z]$/.test(raw) && level === 0) return [];
        level ??= /^[A-Z]$/.test(raw) ? 0 : raw.length <= 2 ? 1 : Math.min(raw.length - 1, 4);
        const code = level ? raw.padStart(level === 4 ? 5 : level + 1, '0') : raw;
        return [{ column, code, level }];
      });
      const match = candidates.at(-1);
      if (!match) {
        const note = values.get(titleColumn);
        if (previous && fields.length === 1 && note) {
          previous.note = [previous.note, note].filter(Boolean).join('\n\n');
        }
        return;
      }
      const {column, code, level} = match;
      const title = values.get(titleColumn) || fields.find(([index, value]) => index > column && /[a-z]{2}/i.test(value))?.[1];
      if (!title) return;
      for (const candidate of candidates) parents[candidate.level] = candidate.code;
      const prefix = level > 1 ? code.slice(0, level) : null;
      const parent = level ? (prefix && entries.has(prefix) ? prefix : parents[level - 1] ?? prefix) : null;
      parents.length = level + 1;
      const note = fields.filter(([index, value]) => index > column && value !== title && /[a-z]{2}/i.test(value)).map(([, value]) => value).join('\n');
      previous = entries.get(code) ?? { code, title, level, parent, note };
      entries.set(code, previous);
    });
  }
  return [...entries.values()];
}
