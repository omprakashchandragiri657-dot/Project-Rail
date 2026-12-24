const fs = require('fs');
const zlib = require('zlib');

const EOCD_SIGNATURE = 0x06054b50;
const CD_SIGNATURE = 0x02014b50;
const LFH_SIGNATURE = 0x04034b50;

/**
 * Unescape standard XML entities and numeric character references.
 * @param {string} value
 * @returns {string}
 */
function decodeXmlEntities(value) {
  if (!value || !value.includes('&')) return value;
  return value.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (match, entity) => {
    switch (entity) {
      case 'amp': return '&';
      case 'lt': return '<';
      case 'gt': return '>';
      case 'quot': return '"';
      case 'apos': return "'";
      default:
        if (entity.startsWith('#x')) {
          return String.fromCodePoint(parseInt(entity.slice(2), 16));
        }
        if (entity.startsWith('#')) {
          return String.fromCodePoint(parseInt(entity.slice(1), 10));
        }
        return match;
    }
  });
}

/**
 * Parse XML attribute string into a key-value map.
 * @param {string} attrStr
 * @returns {Record<string, string>}
 */
function parseAttributes(attrStr) {
  const attrs = {};
  if (!attrStr) return attrs;
  const regex = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = regex.exec(attrStr)) !== null) {
    attrs[match[1]] = decodeXmlEntities(match[2] !== undefined ? match[2] : match[3]);
  }
  return attrs;
}

/**
 * Read a ZIP archive buffer and return a map of entry names to central directory metadata.
 * Read-only, supports STORE (0) and DEFLATE (8).
 * @param {Buffer} buffer
 * @returns {Map<string, { method: number, compressedSize: number, uncompressedSize: number, localHeaderOffset: number }>}
 */
function parseZipDirectory(buffer) {
  // Search backwards for End of Central Directory (EOCD) record (max comment size 65535 + 22)
  const minOffset = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid XLSX/ZIP file: End of Central Directory record not found');
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (cdOffset + cdSize > buffer.length) {
    throw new Error('Invalid XLSX/ZIP file: Central Directory exceeds buffer length');
  }

  const entries = new Map();
  let pos = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (pos + 46 > buffer.length || buffer.readUInt32LE(pos) !== CD_SIGNATURE) {
      throw new Error(`Invalid XLSX/ZIP file: Corrupt Central Directory entry at offset ${pos}`);
    }

    const method = buffer.readUInt16LE(pos + 10);
    const compressedSize = buffer.readUInt32LE(pos + 20);
    const uncompressedSize = buffer.readUInt32LE(pos + 24);
    const fileNameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const localHeaderOffset = buffer.readUInt32LE(pos + 42);

    const name = buffer.toString('utf8', pos + 46, pos + 46 + fileNameLen);
    entries.set(name, { method, compressedSize, uncompressedSize, localHeaderOffset });

    pos += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

/**
 * Extract a single entry from a ZIP buffer using its central directory metadata.
 * @param {Buffer} buffer
 * @param {{ method: number, compressedSize: number, uncompressedSize: number, localHeaderOffset: number }} entry
 * @param {string} entryName
 * @returns {Buffer}
 */
function extractZipEntry(buffer, entry, entryName) {
  const offset = entry.localHeaderOffset;
  if (offset + 30 > buffer.length || buffer.readUInt32LE(offset) !== LFH_SIGNATURE) {
    throw new Error(`Invalid XLSX/ZIP file: Corrupt local file header for "${entryName}"`);
  }

  const fileNameLen = buffer.readUInt16LE(offset + 26);
  const extraLen = buffer.readUInt16LE(offset + 28);
  const dataStart = offset + 30 + fileNameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;

  if (dataEnd > buffer.length) {
    throw new Error(`Invalid XLSX/ZIP file: Entry "${entryName}" exceeds buffer length`);
  }

  const compressed = buffer.subarray(dataStart, dataEnd);
  if (entry.method === 0) {
    return Buffer.from(compressed);
  }
  if (entry.method === 8) {
    return zlib.inflateRawSync(compressed);
  }
  throw new Error(`Unsupported ZIP compression method ${entry.method} for "${entryName}"`);
}

/**
 * Extract text inside all <t ...>...</t> elements within a fragment.
 * @param {string} xmlFragment
 * @returns {string}
 */
function extractTextElements(xmlFragment) {
  if (!xmlFragment) return '';
  let result = '';
  const regex = /<(?:[A-Za-z_][\w.-]*:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?t>/g;
  let match;
  while ((match = regex.exec(xmlFragment)) !== null) {
    result += decodeXmlEntities(match[1]);
  }
  return result;
}

/**
 * Parse xl/sharedStrings.xml into an array of strings.
 * @param {string} xml
 * @returns {string[]}
 */
function parseSharedStrings(xml) {
  const strings = [];
  if (!xml) return strings;
  const siRegex = /<(?:[A-Za-z_][\w.-]*:)?si(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?si>/g;
  let match;
  while ((match = siRegex.exec(xml)) !== null) {
    strings.push(extractTextElements(match[1]));
  }
  return strings;
}

/**
 * Parse xl/_rels/workbook.xml.rels into a Map of rId -> normalized entry path.
 * @param {string} xml
 * @returns {Map<string, string>}
 */
function parseWorkbookRels(xml) {
  const rels = new Map();
  if (!xml) return rels;
  const regex = /<(?:[A-Za-z_][\w.-]*:)?Relationship\s+([^>]*?)\/?>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    const attrs = parseAttributes(match[1]);
    if (attrs.Id && attrs.Target) {
      let target = attrs.Target.replace(/^\/+/, '');
      if (!target.startsWith('xl/')) {
        target = `xl/${target}`;
      }
      rels.set(attrs.Id, target);
    }
  }
  return rels;
}

/**
 * Parse xl/workbook.xml sheet descriptors in workbook order.
 * @param {string} xml
 * @returns {Array<{ name: string, sheetId: string, rId: string }>}
 */
function parseWorkbookSheets(xml) {
  const sheets = [];
  if (!xml) return sheets;
  const regex = /<(?:[A-Za-z_][\w.-]*:)?sheet\s+([^>]*?)\/?>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    const attrs = parseAttributes(match[1]);
    const rId = attrs['r:id'] || attrs.id;
    if (attrs.name && rId) {
      sheets.push({ name: attrs.name, sheetId: attrs.sheetId || '', rId });
    }
  }
  return sheets;
}

/**
 * Convert an Excel column letter prefix (e.g. "A", "AA", "AJ") to 0-based index.
 * @param {string} cellRef
 * @returns {number}
 */
function colRefToIndex(cellRef) {
  const letters = String(cellRef || '').replace(/\d+/g, '').toUpperCase();
  if (!letters) return -1;
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return index - 1;
}

/**
 * Parse a worksheet XML string into an array of row objects.
 * Each cell retains its ref, type, raw value, and optional formula.
 * @param {string} xml
 * @param {string[]} sharedStrings
 * @returns {Array<{ rowNumber: number, cells: Record<number, { ref: string, type: string, value: string, formula: string | null }> }>}
 */
function parseWorksheet(xml, sharedStrings) {
  const rows = [];
  if (!xml) return rows;

  const rowRegex = /<(?:[A-Za-z_][\w.-]*:)?row\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?row>)/g;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(xml)) !== null) {
    const rowAttrs = parseAttributes(rowMatch[1]);
    const rowNumber = parseInt(rowAttrs.r, 10);
    const cells = {};

    const rowBody = rowMatch[2] || '';
    const cellRegex = /<(?:[A-Za-z_][\w.-]*:)?c\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?c>)/g;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowBody)) !== null) {
      const cellAttrs = parseAttributes(cellMatch[1]);
      const cellBody = cellMatch[2] || '';
      const ref = cellAttrs.r || '';
      const colIndex = colRefToIndex(ref);
      if (colIndex < 0) continue;

      const type = cellAttrs.t || '';
      let formula = null;
      const fMatch = cellBody.match(/<(?:[A-Za-z_][\w.-]*:)?f(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?f>/);
      if (fMatch) {
        formula = decodeXmlEntities(fMatch[1]);
      }

      let value = '';
      if (type === 'inlineStr') {
        const isMatch = cellBody.match(/<(?:[A-Za-z_][\w.-]*:)?is(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?is>/);
        value = isMatch ? extractTextElements(isMatch[1]) : '';
      } else {
        const vMatch = cellBody.match(/<(?:[A-Za-z_][\w.-]*:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?v>/);
        const rawVal = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        if (type === 's') {
          const idx = parseInt(rawVal, 10);
          value = Number.isInteger(idx) && idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : '';
        } else {
          value = rawVal;
        }
      }

      cells[colIndex] = { ref, type, value, formula };
    }

    rows.push({ rowNumber, cells });
  }

  return rows;
}

/**
 * Read an .xlsx workbook file from disk (read-only) and return parsed sheets.
 * @param {string} filePath
 * @returns {{ filePath: string, sheets: Array<{ name: string, sheetId: string, rows: Array }> }}
 */
function readWorkbook(filePath) {
  if (!filePath || typeof filePath !== 'string') {
    throw new Error('Workbook file path must be a non-empty string');
  }

  const fd = fs.openSync(filePath, 'r');
  let buffer;
  try {
    buffer = fs.readFileSync(fd);
  } finally {
    fs.closeSync(fd);
  }

  return readWorkbookFromBuffer(buffer, filePath);
}

/**
 * Parse an .xlsx workbook from a Buffer (useful for unit testing).
 * @param {Buffer} buffer
 * @param {string} [sourceLabel='<buffer>']
 * @returns {{ filePath: string, sheets: Array<{ name: string, sheetId: string, rows: Array }> }}
 */
function readWorkbookFromBuffer(buffer, sourceLabel = '<buffer>') {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('Workbook input must be a Buffer');
  }

  const entries = parseZipDirectory(buffer);

  const getXml = (entryPath) => {
    const entry = entries.get(entryPath);
    if (!entry) return null;
    return extractZipEntry(buffer, entry, entryPath).toString('utf8');
  };

  const workbookXml = getXml('xl/workbook.xml');
  if (!workbookXml) {
    throw new Error('Invalid XLSX file: missing xl/workbook.xml');
  }

  const relsXml = getXml('xl/_rels/workbook.xml.rels');
  if (!relsXml) {
    throw new Error('Invalid XLSX file: missing xl/_rels/workbook.xml.rels');
  }

  const sharedStringsXml = getXml('xl/sharedStrings.xml');
  const sharedStrings = parseSharedStrings(sharedStringsXml);
  const rels = parseWorkbookRels(relsXml);
  const sheetDescriptors = parseWorkbookSheets(workbookXml);

  const sheets = sheetDescriptors.map((descriptor) => {
    const targetPath = rels.get(descriptor.rId);
    if (!targetPath) {
      throw new Error(`Invalid XLSX file: missing relationship target "${descriptor.rId}" for sheet "${descriptor.name}"`);
    }
    const sheetXml = getXml(targetPath);
    if (!sheetXml) {
      throw new Error(`Invalid XLSX file: missing worksheet XML "${targetPath}" for sheet "${descriptor.name}"`);
    }
    return {
      name: descriptor.name,
      sheetId: descriptor.sheetId,
      rows: parseWorksheet(sheetXml, sharedStrings)
    };
  });

  return { filePath: sourceLabel, sheets };
}

module.exports = {
  readWorkbook,
  readWorkbookFromBuffer,
  decodeXmlEntities,
  parseZipDirectory,
  extractZipEntry,
  parseSharedStrings,
  parseWorkbookRels,
  parseWorkbookSheets,
  parseWorksheet,
  colRefToIndex
};
