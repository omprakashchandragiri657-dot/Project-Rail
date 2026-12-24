const zlib = require('zlib');
const {
  readWorkbookFromBuffer,
  decodeXmlEntities,
  colRefToIndex
} = require('../xlsxReader');

/**
 * Build a minimal valid ZIP archive Buffer from name -> string content pairs.
 * Uses DEFLATE (method 8) for odd entries and STORE (method 0) for even entries
 * to cover both compression paths.
 */
function buildZipBuffer(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach((file, idx) => {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const rawBuf = Buffer.from(file.content, 'utf8');
    const useDeflate = idx % 2 === 1;
    const method = useDeflate ? 8 : 0;
    const dataBuf = useDeflate ? zlib.deflateRawSync(rawBuf) : rawBuf;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt32LE(dataBuf.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);

    localParts.push(lfh, nameBuf, dataBuf);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt32LE(dataBuf.length, 20);
    cdh.writeUInt32LE(rawBuf.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt32LE(offset, 42);

    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + dataBuf.length;
  });

  const cdBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

describe('xlsxReader', () => {
  test('decodes XML entities including numeric references', () => {
    expect(decodeXmlEntities('A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos; &#65; &#x42;')).toBe(
      'A & B <C> "D" \'E\' A B'
    );
  });

  test('converts Excel column references to 0-based indices', () => {
    expect(colRefToIndex('A1')).toBe(0);
    expect(colRefToIndex('I5')).toBe(8);
    expect(colRefToIndex('Z3')).toBe(25);
    expect(colRefToIndex('AA3')).toBe(26);
    expect(colRefToIndex('AJ3')).toBe(35);
    expect(colRefToIndex('')).toBe(-1);
  });

  test('reads STORE and DEFLATE entries with sharedStrings, inlineStr, and formulas', () => {
    const zip = buildZipBuffer([
      {
        name: 'xl/workbook.xml',
        content:
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          '<sheets><sheet name="12001" sheetId="1" r:id="rId1"/></sheets></workbook>'
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        content:
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Target="/xl/worksheets/sheet1.xml"/></Relationships>'
      },
      {
        name: 'xl/sharedStrings.xml',
        content:
          '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
          '<si><t>Shared &amp; Text</t></si>' +
          '<si><r><t>Rich </t></r><r><t>String</t></r></si>' +
          '</sst>'
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        content:
          '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
          '<row r="1">' +
          '<c r="A1" t="inlineStr"><is><t>Inline Title</t></is></c>' +
          '<c r="B1" t="s"><v>0</v></c>' +
          '<c r="C1" t="s"><v>1</v></c>' +
          '<c r="D1"><f>I4+IF(E5&lt;F4,1,0)</f><v>2</v></c>' +
          '<c r="E1" t="n"/>' +
          '</row></sheetData></worksheet>'
      }
    ]);

    const wb = readWorkbookFromBuffer(zip, 'synthetic.xlsx');
    expect(wb.filePath).toBe('synthetic.xlsx');
    expect(wb.sheets).toHaveLength(1);
    expect(wb.sheets[0].name).toBe('12001');

    const row = wb.sheets[0].rows[0];
    expect(row.rowNumber).toBe(1);
    expect(row.cells[0].value).toBe('Inline Title');
    expect(row.cells[1].value).toBe('Shared & Text');
    expect(row.cells[2].value).toBe('Rich String');
    expect(row.cells[3].value).toBe('2');
    expect(row.cells[3].formula).toBe('I4+IF(E5<F4,1,0)');
    expect(row.cells[4].value).toBe('');
  });

  test('throws on non-ZIP buffer', () => {
    expect(() => readWorkbookFromBuffer(Buffer.from('not a zip'))).toThrow(/End of Central Directory/);
  });

  test('throws when xl/workbook.xml is missing', () => {
    const zip = buildZipBuffer([
      { name: 'xl/_rels/workbook.xml.rels', content: '<Relationships/>' }
    ]);
    expect(() => readWorkbookFromBuffer(zip)).toThrow(/missing xl\/workbook\.xml/);
  });

  test('parses self-closing empty <row/> without swallowing the following row', () => {
    const zip = buildZipBuffer([
      {
        name: 'xl/workbook.xml',
        content:
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          '<sheets><sheet name="12001" sheetId="1" r:id="rId1"/></sheets></workbook>'
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        content:
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Target="/xl/worksheets/sheet1.xml"/></Relationships>'
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        content:
          '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
          '<row r="1"><c r="A1" t="inlineStr"><is><t>Header</t></is></c></row>' +
          '<row r="2"/>' +
          '<row r="3"><c r="A3" t="inlineStr"><is><t>Data</t></is></c></row>' +
          '</sheetData></worksheet>'
      }
    ]);

    const wb = readWorkbookFromBuffer(zip, 'self-closing.xlsx');
    const rows = wb.sheets[0].rows;
    expect(rows.map((r) => r.rowNumber)).toEqual([1, 2, 3]);
    expect(rows[0].cells[0].value).toBe('Header');
    expect(rows[1].cells).toEqual({});
    expect(rows[2].cells[0].value).toBe('Data');
  });
});
