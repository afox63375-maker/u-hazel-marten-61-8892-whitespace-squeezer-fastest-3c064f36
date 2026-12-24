// Whitespace squeezer.
//
// Reads the single file in /input, squeezes every run of spaces and tabs
// down to at most one space (none at the start or end of a line), and
// writes the result to /output under the same id with a .out extension.
//
// Only 0x20 (space) and 0x09 (tab) count as blanks, and only 0x0A (LF)
// ends a line. Every other byte -- vertical tab, form feed, the bytes of
// a UTF-8 sequence, a BOM, anything -- is ordinary text and passes
// through untouched. Working on raw bytes instead of decoded text makes
// that distinction automatic and avoids paying for UTF-8 decoding.
//
// The squeeze runs in place over the input buffer: the output can never
// be longer than the input, so a write cursor that trails the read
// cursor can safely compact the bytes into the front of the same buffer.
// One pass, no second allocation, no regular expressions.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const SPACE = 0x20;
const TAB = 0x09;
const LF = 0x0a;

// Find the one input file. Its name is <id>.in; the answer goes to
// /output/<id>.out.
const names = readdirSync("/input");
let inputName = "";
for (const name of names) {
  if (name.endsWith(".in")) {
    inputName = name;
    break;
  }
}
if (inputName === "") {
  // No input file: nothing to squeeze, but still exit cleanly.
  process.exit(0);
}
const id = inputName.slice(0, -3);

const buf = readFileSync("/input/" + inputName);

// Compact buf[0..length) in place. The position within the current line
// is one small state number:
//   0 -- nothing but blanks so far on this line (a blank run here is
//        leading and is dropped)
//   1 -- text has been written on this line
//   2 -- text, then a blank run: the run earns exactly one space, but
//        only if more text follows on the same line; if LF (or the end
//        of the file) comes first, the run was trailing and vanishes.
//
// Two inner loops keep the per-byte work minimal, which is what the CPU
// clock rewards:
//   * a run of ordinary text bytes is copied by a tight loop whose only
//     test is "byte > SPACE" -- true for letters, digits, punctuation
//     and every byte of a multibyte UTF-8 sequence;
//   * a run of blanks is skipped by a tight loop that only advances the
//     read cursor, so a 200,000-blank run costs one state change, not
//     200,000.
// Bytes at or below SPACE that are neither blank nor LF (VT, FF, CR,
// NUL, ...) are rare ordinary text and take the slow path one at a time.
let write = 0;
let read = 0;
let state = 0;
const length = buf.length;

while (read < length) {
  const byte = buf[read];
  if (byte > SPACE) {
    if (state === 2) {
      buf[write++] = SPACE;
    }
    do {
      buf[write++] = buf[read++];
    } while (read < length && buf[read] > SPACE);
    state = 1;
  } else if (byte === SPACE || byte === TAB) {
    if (state === 1) {
      state = 2;
    }
    do {
      read++;
    } while (read < length && (buf[read] === SPACE || buf[read] === TAB));
  } else if (byte === LF) {
    buf[write++] = LF;
    state = 0;
    read++;
  } else {
    if (state === 2) {
      buf[write++] = SPACE;
    }
    buf[write++] = byte;
    state = 1;
    read++;
  }
}

writeFileSync("/output/" + id + ".out", buf.subarray(0, write));
