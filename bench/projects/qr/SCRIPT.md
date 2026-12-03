# «مربّع صغير» — كيف وُلد كود الكيو آر (QR)

Vertical Reel, Arabic narration (`ar-JO-TaimNeural`, rate +23 %), 13 beats, target 30–40 s.
Every beat carries **one** sourced fact. Nothing in the script is decorative: no date,
no number and no name appears that is not on the source list below.

## Topic and why

Chosen to be new: not GPS, not Marib, not the Dead Sea, not vaccines, not logos, not
Cloudflare, not Mu'tah. The QR code is a tight, verifiable engineering story with numbers
that are easy to state honestly (20 characters, ~1 000 scans a day, two engineers,
1.5 years, 7 089 digits, Denso's 10× read-speed goal, level-H 30 % codeword recovery, 1994 / 1997).

## Hook and arc

* **Hook (beat 1):** a barcode holds about twenty characters — that is the whole problem.
* **Pressure (2–3):** every part in the factory carries one, and a worker scans about a
  thousand of them a day, because one code is never enough.
* **Turn (4–6):** 1992, Denso asks Masahiro Hara for something faster. Two engineers,
  three goals, eighteen months.
* **Idea (7–8):** a barcode is read in one direction; read a grid in two. Three squared
  markers in the corners tell the scanner where the code is.
* **Scale (9–10):** 7 089 numeric characters; more than ten times the read speed (DENSO WAVE's
  own design goal, not a universal guarantee); at level H, 30 % of the **codewords** can be
  restored — codewords, not 30 % of the symbol's area.
* **Resolution (11–13):** 1994 the code exists, 1997 it is an AIM standard, ISO/IEC 18004
  follows — and the square ends up read by everyone.

## Beats — narration and the fact behind each one

| # | Narration (ar-JO) | Sourced fact | Source |
|---|---|---|---|
| 1 | باركودٌ واحد، عشرون حرفًا فقط. | "each barcode can store only 20 alphabetic characters or so" | A1 |
| 2 | وكل قطعة في المصنع تُسجَّل بباركود. | the capacity limit was worked around "by using more than one barcodes at the same time" | A1 |
| 3 | العامل يمسح ألفًا في اليوم. | "workers had to scan as many as approximately 1,000 barcodes per day" | A1 |
| 4 | سنة ألف وتسعمئة واثنين وتسعين، طلبوا من هارا حلًّا. | 1992, Hara asked by manufacturing sites to make scanning faster | A1 |
| 5 | فريق من اثنين، وثلاثة أهداف. | "development team … with only two members"; goals: faster, more capacity, smaller area | A1 |
| 6 | سنة ونصف حتى اكتمل. | "after a year and a half from the start of the development project" | A1 |
| 7 | الباركود يُقرأ في اتجاه واحد. | barcodes code information "only in the transverse direction", 2D codes "both the transverse and longitudinal directions" | A1 |
| 8 | ثلاثة مربّعات تخبر الماسح أين الكود. | "a position detection pattern, located at three corners of each code" | A1 |
| 9 | سبعة آلاف وثمانية وتسعون حرفًا رقميًّا. | version 40-L maximum: 7 089 numeric characters | B1 |
| 10 | هدفُ دنسو: قراءةٌ أسرعُ بأكثر من عشر مرات. \| وثلاثون في المئة من كلمات الكود. | "it could also be read more than 10 times faster than other codes" — stated as the development goal; "Level H — 30% of codewords can be restored", the rate being over total codewords (1 codeword = 8 bits) | C1, C2 |
| 11 | سنة ألف وتسعمئة وأربعة وتسعين: وُلد الكود. | invented in 1994 by Masahiro Hara at Denso Wave | B1, A1 |
| 12 | ثم صار معيارًا عالميًّا سنة ألف وتسعمئة وسبعة وتسعين. | October 1997 — AIM International; later ISO/IEC 18004 | B1 |
| 13 | مربّع صغير، قرأه العالم كلّه. | invented for labelling automobile parts; now read by camera phones | B1 |

### Sources

* **A1** — DENSO WAVE, "QR Code development story" — https://www.denso-wave.com/en/technology/vol1.html
  (fetched 2026-12-02; quotes above are verbatim from that page)
* **C1** — DENSO WAVE, "History of QR Code" — https://www.qrcode.com/en/history/
  (fetched 2026-12-03: "This code could not only hold a great deal of information, but it could
  also be read more than 10 times faster than other codes." — DENSO's account of the goal it
  set for the new code; the page offers no universal or comparative-test guarantee)
* **C2** — DENSO WAVE, "Error correction feature" + "QR Code standardization" —
  https://www.qrcode.com/en/about/error_correction.html and
  https://www.qrcode.com/en/about/standards.html
  (fetched 2026-12-03: "Level L 7% of codewords can be restored" / M 15% / Q 25% /
  **"Level H 30% of codewords can be restored"**; "Data restoration rate for total codewords
  (codeword is a unit that constructs the data area. One codeword of QR Code is equal to 8 bits.)")
* **B1** — Wikipedia, "QR code" — https://en.wikipedia.org/wiki/QR_code
  (fetched 2026-12-02: 7 089 numeric for 40-L; level H ~30 %; "invented in 1994 by
  Masahiro Hara of the Japanese company Denso Wave for labelling automobile parts";
  "October 1997 – AIM (Association for Automatic Identification and Mobility) International";
  camera-phone reading)

### Deliberately not claimed

* **The train-window story.** The widely repeated version ("Hara got 1:1:3:1:1 from the
  windows of a commuter train") is told in a Denso interview whose page would not load
  from this box — the URL returned nothing to extract — so it is **not** in the script.
  Beat 8 states only what A1 states: three position-detection patterns, three corners.
* **Any year for the ISO edition.** B1 lists 18004:2006 / :2015 / :2024 and cites a 2000
  edition, but the first-edition year is not stated cleanly, so the visual shows
  "ISO/IEC 18004" with **no year**, and the narration stops at the 1997 AIM standard.
* **Camera-phone year (2002) and the contact-lens first use.** Both circulate; neither is
  in the pages fetched today. Not used.
* **The second engineer's name.** A1 says the team had two members and names only Hara;
  his colleagues' names on that page are not the second developer, so the second person
  chip in beat 5 is labelled "one more engineer", not a name.

## Looks — which library component carries which beat

| # | Scene | Library component | Layout |
|---|---|---|---|
| 1 | barcode, "20 characters" counts up, a red chip | `LIB.motion.countUp` + drawn bars | full |
| 2 | parts list in a browser window, rows build, red badges | `uiList` | full (window) |
| 3 | 1 000 dots = scans per day, counter label | `dotArmy` | full |
| 4 | Hara + "one more engineer" | `personChips` | stacked |
| 5 | ONE card: goal 1, then 2 | `progressiveCards` | full |
| 6 | the same card: goal 3, then every row flips to "met 1994" | `progressiveCards` | full |
| 7 | bars (1D) → grid (2D), dashed arrow | `LIB.motion.dashedArrow` | split |
| 8 | 1:1:3:1:1 finder pattern, underline draw-on | `LIB.motion.underline` | full |
| 9 | 7 089 counts up in a stat card | `statCards` | full |
| 10 | DENSO's 10× goal and level-H codeword recovery in two stacked stat cards | `statCards` (`cols:1`) | split |
| 11 | 1992 → 1994 → 1997 on a rule, marker travels | `timelineDots` | full |
| 12 | AIM vs ISO cards, cursor clicks, bar fills | `planPicker` | full (window) |
| 13 | the square draws itself, scanner line sweeps | drawn + `stagger` | full |

Fonts: Arabic headlines in **Kufi** (Noto Kufi Arabic Bold), Arabic body and notes in
**Baloo**, in-window UI and all numbers in **Inter** — two Arabic headline faces and one
Latin face, all local files.
