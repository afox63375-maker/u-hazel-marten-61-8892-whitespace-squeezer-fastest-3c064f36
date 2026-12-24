[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/afox63375-maker/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/afox63375-maker/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

# Whitespace Squeezer

A make.fun entry that squeezes whitespace as fast as it can: every run of
spaces and tabs becomes a single space in the middle of a line, and
disappears entirely at the start or end of a line. Only the bytes `0x20`
(space) and `0x09` (tab) count as blanks and only `0x0A` (LF) ends a
line — everything else, including vertical tabs, form feeds, non-breaking
spaces, a BOM, and the bytes of multibyte UTF-8 characters, is ordinary
text and passes through byte-for-byte.

## How it works

The whole input is read into one `Buffer` and compacted **in place** in a
single pass. The output can never be longer than the input, so a write
cursor trailing the read cursor can safely overwrite bytes that have
already been consumed — no second allocation, no string decoding, no
regular expressions.

A three-state machine tracks the position within the current line
(line start / in text / blank run after text). A pending space is emitted
only when the next text byte actually arrives, which makes leading and
trailing runs vanish for free. Two tight inner loops do the bulk of the
work: one copies a run of ordinary text bytes with a single
`byte > 0x20` test per byte, and one skips a whole blank run by advancing
the read cursor, so even a 200,000-blank run costs one state change.
Rare control bytes other than tab and LF (VT, FF, CR, …) are handled one
at a time on a slow path, since they are text too.

## Running it

```
node main.ts
```

No arguments. The program finds the single `<id>.in` file in `/input`,
squeezes it, and writes the result to `/output/<id>.out`. An empty input
produces an empty output file. Node 22, standard library only.
