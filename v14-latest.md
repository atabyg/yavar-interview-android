# v14 build: failure
commit: f87d3bf996ae96d29d462a77e40aeddb4ac8c7ec
run: https://github.com/atabyg/yavar-interview-android/actions/runs/49508010850
time: 2026-12-15T09:28:53Z

## Error and warning lines
```
# SyntaxError: The requested module './questions.js' does not provide an export named 'QUESTION_SETS'
# SyntaxError: The requested module '../src/daily.js' does not provide an export named 'buildDayText'
# SyntaxError: The requested module './questions.js' does not provide an export named 'QUESTION_SETS'
# tests 58
# pass 55
# fail 3
```

## Last lines of the build log
```
  ...
# Subtest: smart cleanup asks the model not to invent words and to exclude ambient speech
ok 49 - smart cleanup asks the model not to invent words and to exclude ambient speech
  ---
  duration_ms: 0.859005
  type: 'test'
  ...
# Subtest: conservative mode still forbids unsupported reconstruction
ok 50 - conservative mode still forbids unsupported reconstruction
  ---
  duration_ms: 0.202155
  type: 'test'
  ...
# Subtest: Q/A sanitation normalizes roles, limits rows, and rejects rows without a question
ok 51 - Q/A sanitation normalizes roles, limits rows, and rejects rows without a question
  ---
  duration_ms: 0.568259
  type: 'test'
  ...
# Subtest: short transcript is valid for transcription-only flow but not semantic analysis
ok 52 - short transcript is valid for transcription-only flow but not semantic analysis
  ---
  duration_ms: 0.22145
  type: 'test'
  ...
# Subtest: empty transcription is always rejected, even in transcription-only flow
ok 53 - empty transcription is always rejected, even in transcription-only flow
  ---
  duration_ms: 0.270875
  type: 'test'
  ...
# Subtest: long enough transcript can proceed to analysis
ok 54 - long enough transcript can proceed to analysis
  ---
  duration_ms: 0.111313
  type: 'test'
  ...
# Subtest: segmentation is deterministic: one segment per non-empty line with stable ids
ok 55 - segmentation is deterministic: one segment per non-empty line with stable ids
  ---
  duration_ms: 1.219467
  type: 'test'
  ...
# Subtest: a very long line is split at sentence ends into bounded chunks
ok 56 - a very long line is split at sentence ends into bounded chunks
  ---
  duration_ms: 0.249907
  type: 'test'
  ...
# Subtest: a [seg-NNN] label copied into the evidence is removed and kept as a citation
ok 57 - a [seg-NNN] label copied into the evidence is removed and kept as a citation
  ---
  duration_ms: 1.650872
  type: 'test'
  ...
# Subtest: segment citations are cross-checked against the stored transcript
ok 58 - segment citations are cross-checked against the stored transcript
  ---
  duration_ms: 0.487696
  type: 'test'
  ...
1..58
# tests 58
# suites 0
# pass 55
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 345.119433
```
