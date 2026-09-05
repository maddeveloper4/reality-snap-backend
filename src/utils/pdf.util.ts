/**
 * Generates a valid, standards-compliant PDF 1.4 binary buffer from a list of text lines.
 * Accurately computes object byte offsets and xref table to ensure compliance
 * with standard PDF parsers (Adobe Acrobat, Preview, Chrome, pdf.js).
 */
export function buildPdf14Document(lines: string[]): Buffer {
  const sanitize = (str: string) =>
    str.replace(/[\\()]/g, '').replace(/[^\x20-\x7E]/g, ' ');

  const textCommands = lines
    .map((l) => `(${sanitize(l)}) '`)
    .join('\n');

  const streamContent = `BT\n/F1 10 Tf\n40 750 Td\n14 TL\n${textCommands}\nET`;
  const streamBuffer = Buffer.from(streamContent, 'utf-8');
  const streamLength = streamBuffer.length;

  const header = Buffer.from('%PDF-1.4\n', 'utf-8');

  const obj1 = Buffer.from('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n', 'utf-8');
  const obj2 = Buffer.from('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n', 'utf-8');
  const obj3 = Buffer.from('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n', 'utf-8');
  const obj4Start = Buffer.from(`4 0 obj\n<< /Length ${streamLength} >>\nstream\n`, 'utf-8');
  const obj4End = Buffer.from('\nendstream\nendobj\n', 'utf-8');
  const obj4 = Buffer.concat([obj4Start, streamBuffer, obj4End]);
  const obj5 = Buffer.from('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n', 'utf-8');

  let currentOffset = header.length;
  const offset1 = currentOffset;
  currentOffset += obj1.length;
  const offset2 = currentOffset;
  currentOffset += obj2.length;
  const offset3 = currentOffset;
  currentOffset += obj3.length;
  const offset4 = currentOffset;
  currentOffset += obj4.length;
  const offset5 = currentOffset;
  currentOffset += obj5.length;

  const startXref = currentOffset;

  const pad10 = (n: number) => n.toString().padStart(10, '0');

  const xrefAndTrailer = Buffer.from(
    `xref\n0 6\n` +
    `0000000000 65535 f \n` +
    `${pad10(offset1)} 00000 n \n` +
    `${pad10(offset2)} 00000 n \n` +
    `${pad10(offset3)} 00000 n \n` +
    `${pad10(offset4)} 00000 n \n` +
    `${pad10(offset5)} 00000 n \n` +
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`,
    'utf-8'
  );

  return Buffer.concat([header, obj1, obj2, obj3, obj4, obj5, xrefAndTrailer]);
}
