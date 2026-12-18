// Fast bulk IBAN checksum validator — Node.js, standard library only.
// Reads /input/<id>.in, writes /output/<id>.out.
// One answer line per input line: '<CC> VALID' or '<CC> INVALID'.

import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Map letter -> numeric value (A=10, ..., Z=35), index 0..25 for 'A'..'Z'
const LETTER_VAL = new Uint8Array(26);
for (let i = 0; i < 26; i++) LETTER_VAL[i] = 10 + i;

function isAlnumUpper(c: number): boolean {
  return (c >= 0x41 && c <= 0x5A) || (c >= 0x30 && c <= 0x39); // A-Z, 0-9
}

function validateIban(bytes: Uint8Array, start: number, end: number): boolean {
  const len = end - start;
  if (len < 15 || len > 34) return false;

  const c0 = bytes[start];
  const c1 = bytes[start + 1];
  if (!(c0 >= 0x41 && c0 <= 0x5A)) return false;
  if (!(c1 >= 0x41 && c1 <= 0x5A)) return false;

  if (!(bytes[start + 2] >= 0x30 && bytes[start + 2] <= 0x39)) return false;
  if (!(bytes[start + 3] >= 0x30 && bytes[start + 3] <= 0x39)) return false;

  for (let i = start + 4; i < end; i++) {
    const c = bytes[i];
    if (!isAlnumUpper(c)) return false;
  }

  let rem = 0;
  for (let i = start + 4; i < end; i++) {
    const c = bytes[i];
    if (c >= 0x41 && c <= 0x5A) {
      const v = LETTER_VAL[c - 0x41];
      rem = (rem * 100 + v) % 97;
    } else {
      rem = (rem * 10 + (c - 0x30)) % 97;
    }
  }
  for (let i = start; i < start + 4; i++) {
    const c = bytes[i];
    if (c >= 0x41 && c <= 0x5A) {
      const v = LETTER_VAL[c - 0x41];
      rem = (rem * 100 + v) % 97;
    } else {
      rem = (rem * 10 + (c - 0x30)) % 97;
    }
  }

  return rem === 1;
}

function processInput(input: Uint8Array): string {
  const lines: string[] = [];
  let lineStart = 0;
  const n = input.length;

  for (let i = 0; i <= n; i++) {
    if (i === n || input[i] === 0x0A) {
      if (i === n && lineStart === n) continue; // trailing LF starts no further line
      const cleaned: number[] = [];
      for (let j = lineStart; j < i; j++) {
        let c = input[j];
        if (c === 0x20) continue;
        if (c >= 0x61 && c <= 0x7A) c -= 0x20;
        cleaned.push(c);
      }

      if (cleaned.length === 0) {
        lines.push('XX INVALID');
        lineStart = i + 1;
        continue;
      }

      const c0 = cleaned[0];
      const c1 = cleaned.length >= 2 ? cleaned[1] : 0;
      if (!(c0 >= 0x41 && c0 <= 0x5A) || !(c1 >= 0x41 && c1 <= 0x5A)) {
        lines.push('XX INVALID');
        lineStart = i + 1;
        continue;
      }

      const cc = String.fromCharCode(c0, c1);
      const cleanBuf = Uint8Array.from(cleaned);
      const valid = validateIban(cleanBuf, 0, cleanBuf.length);

      lines.push(`${cc} ${valid ? 'VALID' : 'INVALID'}`);
      lineStart = i + 1;
    }
  }

  return lines.join('\n') + '\n';
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });

let inputFile: string | null = null;
try {
  const files = readdirSync(inputDir);
  for (const f of files) {
    if (f.endsWith('.in')) {
      inputFile = join(inputDir, f);
      break;
    }
  }
} catch {
  inputFile = join(inputDir, 'input.in');
}

const inputBytes = readFileSync(inputFile!);
const output = processInput(inputBytes);

const inputBase = inputFile!.split('/').pop()!;
const outputBase = inputBase.replace(/\.in$/, '.out');
writeFileSync(join(outputDir, outputBase), output);

console.log(`Processed ${inputBase} -> ${outputBase}`);
