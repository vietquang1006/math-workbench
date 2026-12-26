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
