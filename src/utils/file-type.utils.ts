/**
 * Utility to verify actual MIME types using file header magic-number bytes.
 * Prevents file spoofing attacks (e.g. executable or malicious script renamed to .jpg or .pdf).
 */

const MAGIC_NUMBERS: Record<string, number[][]> = {
  'image/jpeg': [
    [0xff, 0xd8, 0xff],
  ],
  'image/png': [
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  ],
  'image/webp': [
    [0x52, 0x49, 0x46, 0x46], // RIFF
  ],
  'application/pdf': [
    [0x25, 0x50, 0x44, 0x46], // %PDF
  ],
  'video/mp4': [
    [0x00, 0x00, 0x00], // ftyp box offset
  ],
};

export const verifyMagicNumber = (buffer: Buffer, expectedMimeTypes: string[]): boolean => {
  if (!buffer || buffer.length < 4) return false;

  for (const mimeType of expectedMimeTypes) {
    const magicList = MAGIC_NUMBERS[mimeType];
    if (!magicList) continue;

    for (const magic of magicList) {
      if (buffer.length < magic.length) continue;
      const matches = magic.every((byte, index) => buffer[index] === byte);
      if (matches) return true;
    }
  }

  return false;
};
