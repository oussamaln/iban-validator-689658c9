// Fast bulk IBAN checksum validator — Node.js, standard library only.
// Optimized: division-free mod-97 via lookup tables, no per-line allocations.

import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Precompute mod-97 transitions:
//   MOD1[r * 10 + d] = (r * 10 + d) % 97   for digit d (0-9)
//   MOD2[r * 100 + v] = (r * 100 + v) % 97 for letter value v (10-35)
const MOD1 = new Uint8Array(970);
const MOD2 = new Uint16Array(9700);
for (let r = 0; r < 97; r++) {
  for (let d = 0; d <= 9; d++) MOD1[r * 10 + d] = (r * 10 + d) % 97;
  for (let v = 0; v <= 99; v++) MOD2[r * 100 + v] = (r * 100 + v) % 97;
}

const UA = 0x41, UZ = 0x5A, D0 = 0x30, D9 = 0x39, SP = 0x20;

function isUA(c: number): boolean { return c >= UA && c <= UZ; }
function isD(c: number): boolean { return c >= D0 && c <= D9; }
function isAl(c: number): boolean { return isUA(c) || isD(c); }

// Validate a space-stripped, uppercased byte array.
// Returns true if valid IBAN per the brief's rules.
function validateIban(cb: number[], len: number): boolean {
  if (len < 15 || len > 34) return false;
  if (!isUA(cb[0]) || !isUA(cb[1])) return false;
  if (!isD(cb[2]) || !isD(cb[3])) return false;
  for (let k = 4; k < len; k++) if (!isAl(cb[k])) return false;

  let rem = 0;
  for (let k = 4; k < len; k++) {
    const c = cb[k];
    rem = c >= UA ? MOD2[rem * 100 + (c - UA + 10)] : MOD1[rem * 10 + (c - D0)];
  }
  for (let k = 0; k < 4; k++) {
    const c = cb[k];
    rem = c >= UA ? MOD2[rem * 100 + (c - UA + 10)] : MOD1[rem * 10 + (c - D0)];
  }
  return rem === 1;
}

function processInput(input: Uint8Array): string {
  const n = input.length;
  const out: string[] = [];
  let ls = 0;

  for (let i = 0; i <= n; i++) {
    if (i === n || input[i] === 0x0A) {
      if (i === n && ls === n) { ls = i + 1; continue; }

      // Single pass: strip spaces, uppercase, build cleaned array
      let cl = 0;
      const cleaned = new Uint8Array(i - ls);
      let c0 = 0, c1 = 0;
      for (let j = ls; j < i; j++) {
        let c = input[j];
        if (c === SP) continue;
        if (c >= 0x61 && c <= 0x7A) c -= 0x20;
        cleaned[cl++] = c;
        if (cl === 1) c0 = c;
        if (cl === 2) c1 = c;
      }

      // XX INVALID only when fewer than 2 leading ASCII letters
      if (cl === 0 || !isUA(c0) || !isUA(c1)) {
        out.push('XX INVALID');
        ls = i + 1;
        continue;
      }

      // CC is valid: use it for all subsequent INVALID outputs
      const cc = String.fromCharCode(c0, c1);

      // Length check
      if (cl < 15 || cl > 34) {
        out.push(`${cc} INVALID`);
        ls = i + 1;
        continue;
      }

      // Pattern check: [A-Z]{2}\d{2}[A-Z0-9]+
      if (!isD(cleaned[2]) || !isD(cleaned[3])) {
        out.push(`${cc} INVALID`);
        ls = i + 1;
        continue;
      }

      let ok = true;
      for (let k = 4; k < cl; k++) {
        const c = cleaned[k];
        if (!isUA(c) && !isD(c)) { ok = false; break; }
      }
      if (!ok) {
        out.push(`${cc} INVALID`);
        ls = i + 1;
        continue;
      }

      // Compute mod-97: chars 4..end-1, then chars 0..3 (rotated)
      let rem = 0;
      for (let k = 4; k < cl; k++) {
        const c = cleaned[k];
        rem = c >= UA ? MOD2[rem * 100 + (c - UA + 10)] : MOD1[rem * 10 + (c - D0)];
      }
      for (let k = 0; k < 4; k++) {
        const c = cleaned[k];
        rem = c >= UA ? MOD2[rem * 100 + (c - UA + 10)] : MOD1[rem * 10 + (c - D0)];
      }

      out.push(`${cc} ${rem === 1 ? 'VALID' : 'INVALID'}`);
      ls = i + 1;
    }
  }

  return out.join('\n') + '\n';
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });

let inputFile: string | null = null;
try {
  const files = readdirSync(inputDir);
  for (const f of files) { if (f.endsWith('.in')) { inputFile = join(inputDir, f); break; } }
} catch { inputFile = join(inputDir, 'input.in'); }

const bytes = readFileSync(inputFile!);
const out = processInput(bytes);
const base = inputFile!.split('/').pop()!;
writeFileSync(join(outputDir, base.replace(/\.in$/, '.out')), out);
console.log(`Processed ${base}`);
