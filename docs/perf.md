# Performance measurements

## Step 1: editor and formula preview (26 Dec 2026)

Windows 11 development machine, installed Chrome, production build.

Typing at the end of a 2,000-line document at about 30 keys per second, with the popup on (`pnpm e2e --grep @perf`, 4 runs):

| Measurement                      | Result                                                                        |
| -------------------------------- | ----------------------------------------------------------------------------- |
| Key to paint, median             | 24 ms                                                                         |
| Key to paint, 95th percentile    | 32–40 ms                                                                      |
| Key to paint, longest            | 64–192 ms                                                                     |
| Frames longer than 34 ms         | 1–3 of about 660                                                              |
| Our JavaScript per key (profile) | about 6.4 ms on average                                                       |
| … of which finding the formula   | about 1.4 ms                                                                  |
| … of which KaTeX                 | about 0.5 ms                                                                  |
| All main-thread work, 95th perc. | 23–26 ms over two frames, tool overhead included (first goal: 16 ms, not met) |

The browser rounds key-to-paint times to 8 ms.

Bundle (minified / gzip):

|            | Before step 1   | After step 1                             |
| ---------- | --------------- | ---------------------------------------- |
| JavaScript | 229 kB / 72 kB  | 966 kB / 306 kB                          |
| CSS        | 1.3 kB / 0.6 kB | 32 kB / 9 kB, plus KaTeX fonts on demand |

## Step 2: compile in the browser (27 Dec 2026)

The same computer, on battery power, installed Chrome. The engine files come from the local dev server, so the times do not include a slow network.

First visit, compressed sizes: engine 13 MB + `texlive-basic` 66 MB + TikZ files (1.3 MB, not compressed).

| Measurement                                                | Time          |
| ---------------------------------------------------------- | ------------- |
| First compile of the starter project (load, TikZ, 2+ runs) | 16 s          |
| … before the TikZ files were downloaded at the same time   | 33 s          |
| Warm compile of the starter project after an edit (1 run)  | 1.3 s         |
| … with the three fixed runs of the npm wrapper             | 4.6 s         |
| First compile after a page reload (no download)            | 6.1 s         |
| Restart of the engine (after Cancel or a crash)            | 3.5–3.9 s     |
| First compile with XeLaTeX / LuaLaTeX (downloads fonts)    | 12 s / 26 s   |
| Warm compile with XeLaTeX / LuaLaTeX                       | 3.0 s / 2.6 s |

A restart costs more than a warm compile. So a new change does not stop a running compile: the compile ends, and then the newest text compiles.

Typing during a compile: 5 of 143 frames longer than 34 ms, the longest 100 ms.

Typing in a 2,000-line document did not get slower: step 1 and step 2, measured in turn on battery power, both gave a median of 32–40 ms and a 95th percentile of 48–56 ms.

Start page: JavaScript 981 kB / 312 kB gzip (step 1: 966 / 306). The PDF viewer (184 kB gzip, and its worker 379 kB) loads with the first PDF.
