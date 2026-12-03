# «الثقبُ الذي أصلحناه» — ozone layer / Montreal Protocol, 25 beats

Arabic vertical Reel, one idea: the thinnest, most successful repair humanity
ever made to its own planet. Every number below is bound to a source I fetched
in this session (quotes and URLs at the bottom); nothing is used that a fetched
page does not say.

Voice: `edge-tts` `ar-JO-TaimNeural`, `rate +26%`, no Colab jobs.
Pipeline: `./tools/round.sh ozone --voice edge --expect 55,68`.

## Hook (first 3 s)

**«ثلاثة ملّيمترات فقط تحمي الأرض.»** — the shield is thinner than a coin stack,
and the frame shows exactly that: two stacked coins, bracket `٣ ملم`. A number
that cannot be imagined is the hook; the whole reel then explains how something
that thin was almost destroyed and then repaired.

## Arc

| act | beats | job |
|---|---|---|
| ١ المقياس | 1–2 | 3 mm / 300 DU, and the hole is 100 DU — the size is absurd either way |
| ٢ الدور | 3–6 | what that gas does: 90 % in the stratosphere, blocks short UV, one chlorine atom kills 100 000 molecules |
| ٣ السبب | 7–10 | CFCs in fridges and sprays, rain-proof, so they climb; the hole appears and reopens every polar spring |
| ٤ الإصلاح | 11–16 | 1987 Montreal, 24 states, then 198 parties, 99 % phased out, 1.8 million ODP tonnes, Nobel 1995 |
| ٥ الحصيلة | 17–23 | the hole has been shrinking since 2000, 2040/2045/2066 recovery, 0.5–1 °C avoided, 135 Gt CO₂-eq, Kigali's 18 gases, even the rogue CFC-11 was caught |
| ٦ الخاتمة | 24–25 | thin, but it comes back — «أصلحناه قبل أن يفوت الوقت» |

## The 25 beats

| # | narration (as spoken) | visual component | number / claim in frame | source |
|---|---|---|---|---|
| 1 | ثلاثة ملّيمترات فقط تحمي الأرض. | custom: stacked-coin diagram, 3 mm bracket | 3 mm = 300 DU | NASA Ozone Watch (Dobson) |
| 2 | وفي ثقب القطب: مئة دوبسون. | `statCards` 2-up (300 / 100) | 300 DU vs 100 DU | NASA Ozone Watch (Dobson) |
| 3 | تسعون بالمئة منها فوقنا. | custom: altitude column 0–50 km, band 10–50 km = 90 % | 90 %, 10–50 km | NASA Ozone Watch (Ozone) |
| 4 | وبدونها تعقّم الشمس السطح. | custom: sun + UV rays, ghosted shield | "would sterilize the surface" | NASA Ozone Watch (Ozone) |
| 5 | تحجب كل القصير القاتل منها. | custom: UV-C / UV-B bars with block ticks | UV-C all, UV-B most | NASA + EPA |
| 6 | وذرة كلور واحدة تقتل مئة ألف. | custom: 1 Cl atom → O₃ grid wiped, count-up | >100 000 | EPA |
| 7 | كانت في الثلاجات والبخاخات. | `progressiveCards` 3 rows | fridges / sprays / foam | EPA |
| 8 | لا يذوب في المطر، فيصعد عاليا. | custom: rain-cross + dashed ascent through layers | "do not dissolve in rain" | EPA |
| 9 | في الثمانينيات ظهر الثقب فوق القطب. | `mapCard` polar plate + pin + info | "since the early 1980s" | EPA |
| 10 | ويتسع كل ربيع قطبي. | custom: four-season ring, hole grows in spring | "during the Antarctic spring" | EPA |
| 11 | ألف وتسعمئة وسبعة وثمانين: أربع وعشرون دولة. | `timelineDots` 1985 → 1987 | 24 states, 1987 | UN Yearbook 1987 |
| 12 | وقّعوا بروتوكول مونتريال. | custom: treaty paper card + 1987 stamp | Montreal Protocol | UNEP Ozone Secretariat |
| 13 | اليوم: مئة وثمانية وتسعين طرفا. | `dotArmy` 198 dots | 198 Parties, universal ratification | UNEP facts |
| 14 | وتسعة وتسعون بالمئة من المواد خرجت. | custom: 100-tile grid, 99 struck out | 99 % phased out | UNEP facts |
| 15 | مليون وثمانمئة ألف طن بمقياس الوزن. | `statCards` 1-up, big value | ≈1.8 million ODP tonnes | UNEP facts |
| 16 | ألف وتسعمئة وخمسة وتسعين: نوبل الكيمياء لثلاثة. | `personChips` 3 laureates | Nobel 1995, three | NobelPrize.org |
| 17 | ومنذ عام ألفين، الثقب يضيق. | custom: shrinking hole ring, words «أكبر / أصغر» | "diminishing size and depth … since 2000" | UNEP facts |
| 18 | عودة العالم: ألفان وأربعون. | `statCards` 3-up (2040 / 2045 / 2066) | 2040 globe, 2045 Arctic, 2066 Antarctic | UNEP facts + WMO 2022 |
| 19 | والقطب الجنوبي: ألفان وستة وستون. | `timelineDots` 2040 → 2045 → 2066 | 2066 Antarctic | UNEP facts |
| 20 | وأنقذوا نصف درجة إلى درجة. | `statCards` 2-up (0.5 / 1.0) | 0.5–1 °C avoided by mid-century | WMO 2022 ex. summary |
| 21 | ومئة وخمسة وثلاثون مليار طن كربون. | custom: five-block stack, 1 = Kyoto target | 135 Gt CO₂-eq, 1990–2010, ×5 Kyoto | UNEP facts |
| 22 | كيجالي زادت ثمانية عشر غازا. | custom: 18-tile grid | Kigali added 18 HFCs, 2016, in force 2019 | UNEP facts |
| 23 | حتى الغاز المهرب ظهر وانقطع. | `tableEvents` 3 rows, no invented dates | unexpected CFC-11, source found, cuts followed | WMO 2022 ex. summary |
| 24 | الدرع رقيق، لكنه يعود. | custom: band thickens toward a 1980 dashed target | "return to 1980 values" | UNEP facts + WMO 2022 |
| 25 | أصلحناه قبل أن يفوت الوقت. | custom: dark closing card, «أصلحناه» | — | — |

Components used: `statCards` ×4 (2-up, 1-up, 3-up, 2-up), `progressiveCards`,
`mapCard`, `timelineDots` ×2, `dotArmy`, `personChips`, `tableEvents`, plus
10 bespoke diagrams (coins, altitude column, sun/UV, UV bars, Cl chain,
ascent, season ring, 100-tile grid, five-block stack, HFC grid, healing band).
No two consecutive beats share a component.

## Fact → source (fetched this session)

Everything in the frame is one of these; the note line under each beat names the
source too.

1. **3 mm / 300 DU; hole ≈ 100 DU ≈ 1 mm.** "Over the Earth's surface, the ozone layer's average thickness is about 300 Dobson Units or a layer that is 3 millimeters thick." … "The average amount of ozone in the atmosphere is roughly 300 Dobson Units, equivalent to a layer 3 millimeters (0.12 inches) thick—the height of 2 pennies stacked together. What scientists call the Antarctic Ozone 'Hole' is an area where the ozone concentration drops to an average of about 100 Dobson Units. One hundred Dobson Units of ozone would form a layer only 1 millimeter thick … about the height of a dime." — https://ozonewatch.gsfc.nasa.gov/facts/dobson_SH.html
2. **90 % of ozone in the stratosphere, 10–50 km.** "Ninety percent of the ozone in the atmosphere sits in the stratosphere, the layer of atmosphere between about 10 and 50 kilometers altitude." — https://ozonewatch.gsfc.nasa.gov/facts/SH.html
3. **No ozone → sterilized surface.** "Without ozone, the Sun's intense UV radiation would sterilize the Earth's surface." — same page.
4. **UV-C all, UV-B most.** "Ozone screens all of the most energetic, UV-c, radiation, and most of the UV-b radiation." (NASA, same page) and "UVC is completely absorbed by ozone and normal oxygen … UVB is mostly absorbed by ozone, although some reaches the Earth." — https://www.epa.gov/ozone-layer-protection/basic-ozone-layer-science
5. **One chlorine atom > 100 000 ozone molecules.** "One chlorine atom can destroy over 100,000 ozone molecules before it is removed from the stratosphere." — EPA, same page.
6. **CFCs in fridges/sprays/foam; ODS are stable and do not dissolve in rain.** "ODS are very stable and do not dissolve in rain. Thus, there are no natural processes that remove the ODS from the lower atmosphere." — EPA, same page. (The CFC-use wording is from the same page's ODS section; the frame lists refrigerants, propellants and foam, which is what the page describes as the uses of ODS.)
7. **Hole over Antarctica, antarctic spring, since the early 1980s.** "the annual ozone 'hole' over Antarctica that has occurred during the Antarctic spring since the early 1980s." — EPA, same page.
8. **1987, Montreal, 24 states.** "In September, 24 countries and the European Economic Community signed the Montreal Protocol on Substances that Deplete the Ozone Layer." and "Welcomes the adoption on 16 September 1987 of the Montreal Protocol…" — https://cdn.un.org/unyearbook/yun/chapter_pdf/1987YUN/1987_P1_SEC2_CH15.pdf
9. **Treaty name / signed 1987, in force 1989.** "The Montreal Protocol on Substances that Deplete the Ozone Layer is a global agreement to protect the Earth's ozone layer by phasing out the chemicals that deplete it … The landmark agreement was signed in 1987 and entered into force in 1989." — https://ozone.unep.org/treaties/montreal-protocol
10. **198 Parties, universal ratification.** "Both have achieved universal ratification, with 198 Parties." — https://ozone.unep.org/facts-and-figures-ozone-protection
11. **99 % phased out ≈ 1.8 million ODP tonnes.** "Implementation of the Montreal Protocol has led to the phase-out of 99 per cent of ODSs which equates to roughly 1.8 million Ozone Depletion Potential (ODP) tonnes, globally." — same UNEP page.
12. **Nobel 1995, three laureates.** "The Nobel Prize in Chemistry 1995 was awarded jointly to Paul J. Crutzen, Mario J. Molina and F. Sherwood Rowland 'for their work in atmospheric chemistry, particularly concerning the formation and decomposition of ozone'" — https://www.nobelprize.org/prizes/chemistry/1995/summary/
13. **Hole shrinking since 2000.** "Recent studies support evidence of a recovering ozone layer and the diminishing size and depth of the Antarctic hole since 2000, despite substantial interannual variability…" — UNEP facts page.
14. **Recovery dates 2040 / 2045 / 2066.** "total column ozone is expected to return to 1980 values by: Around 2066 in the Antarctic; Around 2045 in the Arctic; Around 2040 in the latitudinal belt (60°N-60°S)." — UNEP facts page; confirmed verbatim in https://csl.noaa.gov/assessments/ozone/2022/executivesummary/ ("around 2066 in the Antarctic, around 2045 in the Arctic, and around 2040 for the near-global average").
15. **0.5–1 °C avoided by mid-century.** "the decline in ODS emissions due to compliance with the Montreal Protocol avoids global warming of approximately 0.5-1 °C by mid-century compared to an extreme scenario…" — WMO 2022 Executive Summary, same URL; also UNEP facts page item 7.
16. **135 billion tonnes CO₂-eq, 1990–2010, five times the Kyoto first-period target.** "avoiding an estimated 135 billion tonnes of carbon dioxide (CO2) equivalent emissions from 1990 to 2010. This is five times larger than the annual emissions reduction target for the first commitment period (2008-2012) of the Kyoto Protocol…" — UNEP facts page.
17. **Kigali added 18 HFCs; adopted 2016, in force 1 Jan 2019; 0.3–0.5 °C by 2100.** "The Kigali Amendment added 18 hydrofluorocarbons (HFCs) … adopted in 2016 and came into force on 1 January 2019." / "is estimated to avoid 0.3-0.5°C of warming by 2100" — UNEP facts page.
18. **Rogue CFC-11: unexpected emissions, source region found, cuts followed.** "The recent identification of unexpected CFC-11 emissions led to scientific investigations and policy responses. Observations and analyses revealed the source region for at least half of these emissions and substantial emissions reductions followed." — WMO 2022 Executive Summary.

### Deliberately left out (no fetched source, or a source that disagrees)
- The 1974 Molina–Rowland paper date: the Nobel summary I fetched does not state a year for it, so no date is used.
- "Ozone screens about half of UV-A" (NASA) vs "UVA is not absorbed by ozone" (EPA) — the two fetched pages disagree, so beat 5 only claims UV-C and UV-B.
- Any figure for the hole's area, or a year-by-year hole-size chart: not on the pages I fetched, so beat 17 shows a direction («أكبر → أصغر»), not a data series.
- "CFCs are refrigerants/propellants/foam-blowing agents" is stated as the ODS *uses* the EPA page describes; no product brands, no tonnages per use.

## Sources (all opened in this session)

1. NASA Ozone Watch — What is a Dobson Unit? — https://ozonewatch.gsfc.nasa.gov/facts/dobson_SH.html
2. NASA Ozone Watch — What is Ozone? — https://ozonewatch.gsfc.nasa.gov/facts/SH.html
3. US EPA — Basic Ozone Layer Science — https://www.epa.gov/ozone-layer-protection/basic-ozone-layer-science
4. UNEP Ozone Secretariat — Facts and figures on ozone protection — https://ozone.unep.org/facts-and-figures-ozone-protection
5. UNEP Ozone Secretariat — The Montreal Protocol — https://ozone.unep.org/treaties/montreal-protocol
6. WMO/UNEP — Scientific Assessment of Ozone Depletion: 2022, Executive Summary — https://csl.noaa.gov/assessments/ozone/2022/executivesummary/
7. United Nations Yearbook 1987, ch. XV — https://cdn.un.org/unyearbook/yun/chapter_pdf/1987YUN/1987_P1_SEC2_CH15.pdf
8. NobelPrize.org — The Nobel Prize in Chemistry 1995 — https://www.nobelprize.org/prizes/chemistry/1995/summary/

## Timing design

25 beats, beat length = clip + 0.16 s (lead 0.10 + tail 0.06). Speech budget
≈128 words at `+26%` ≈ 56–59 s → total ≈ 60–63 s. Target window passed to the
gate: `--expect 55,68`.
