# SCRIPT — How GPS finds your position

Stage 1 script stage (demo-style-explainer-video skill). Nothing is captured, coded, voiced or rendered until this is approved in chat.

## (a) Hook — first 2 s
**"Not stored. Measured, every second."**
For half a second the viewer thinks the phone consults a map; the rest of the reel shows it is a timing measurement made by satellites 20,200 km up.

## (b) Story arc
- **Setup** — the blue dot simply appears and nobody asks how.
- **Tension** — the system measures time, light moves 30 cm per nanosecond, and the receiver's own clock is quartz that drifts.
- **Turn** — the fourth satellite is not buying position, it is buying a clock; and the orbiting clocks themselves gain 38 µs a day, which uncorrected drifts 11 km a day.
- **Payoff** — 4.9 m for a phone today, after the 2000 switch-off took civilian error from 45 m to 6.3 m, against a 2.0 m standard.

## (c) Beat list — 14 beats, projected 38.9 s, 2.56–2.94 s per beat

| # | s | type | narration (exact line) | visual | the one fact | src |
|---|---|---|---|---|---|---|
| 1 | 2.94 | browser-window UI | Not stored. Measured, every second. | OSM page captured in headless Chrome, drawn inside `win()` with traffic-light dots + URL bar; blue pin drops, slow zoom to the pin, street labels fade in. | Position is computed from satellite ranges, never looked up: the receiver solves its own coordinates plus clock bias from ≥4 satellites | S1 |
| 2 | 2.94 | formation / units | Thirty-one satellites, six planes, twice a day. | Six orbital planes as rank blocks of 31 dots drifting around a small Earth; the planes rotate one step per second. | 31 operational satellites in 6 orbital planes at ~20,200 km altitude; each circles Earth twice a day; at least 4 visible anywhere | S2 |
| 3 | 2.56 | diagram / mechanism | Its clock and its orbit, to the nanosecond. | One satellite; a timestamp chip leaves it with an ephemeris tag; an expanding ring marks the signal front. | The navigation message carries a time tag and the satellite's position as a function of transmit time | S1 |
| 4 | 2.94 | big number counter | It takes 0.067 seconds to arrive. | Counter 0.000 → 0.067 s with 0 → 20,200 km counting up beside it; a light-speed ruler underneath. | 20,200 km ÷ 299,792,458 m/s = 67.4 ms (computed from the S2 altitude and c) | S2,S7 |
| 5 | 2.56 | comparison two-up | One nanosecond late: thirty centimetres off. | Two identical range bars; the left nudged by 1 ns shows 30 cm of error, the right by 1 µs shows 300 m. | 1 ns of timing error ≈ 30 cm of ranging error; 1 µs ≈ 300 m | S1,S7 |
| 6 | 2.56 | icon grid | Quartz, not caesium. | Six flat icons: phone, quartz crystal, antenna, chip, satellite, question mark; the crystal tile is highlighted as the weak part. | The receiver's clock is a free-running oscillator subject to noise and drift; that unknown bias is why a fourth satellite is required | S1 |
| 7 | 2.94 | diagram / mechanism | Three satellites pin you to two points. | Three expanding circles intersect; two candidate points flash, one of them under the ground plane. | Three exact ranges intersect at two points, not one | S1 |
| 8 | 2.94 | formation / units | The fourth solves your clock, not position. | Four satellites around a fixed receiver dot; the fourth fires a beam labelled 'clock bias' that collapses the two points into one. | Four measurements solve x, y, z and the receiver clock bias: four unknowns, four equations | S1 |
| 9 | 2.56 | big number counter | Orbiting clocks gain 38 microseconds daily. | Big 38 µs/day counter splitting into +45 (gravity) and −7 (speed). | Satellite clocks run 45 µs/day fast from general relativity and 7 µs/day slow from special relativity — net ≈ +38 µs/day | S3 |
| 10 | 2.94 | before / after | Uncorrected: eleven km a day. | The same orbital scene twice: left without the frequency offset with an error wedge growing to 11 km, right with it flat at metres. | Without the relativistic offset, clocks gain ~38 µs/day ⇒ ~11 km of range error per day | S4 |
| 11 | 2.56 | timeline | 1978 launched. 1995 operational. 2000 unlocked. | Dated axis 1975 → 2025 with a travelling marker; the 1978, 1995 and 2000 ticks light up in turn. | First satellite 1978; full operational capability 1995; Selective Availability switched off just after midnight EDT on 1 May 2000 | S5 |
| 12 | 2.56 | comparison two-up | 45 metres down to 6.3. | Two scatter plots of the same 24 h of fixes: a wide 45 m cloud, then a tight 6.3 m cloud, same scale. | With SA on, 95 % of fixes fell within 45.0 m; with SA off, within 6.3 m (CORS station, Erlanger, Kentucky) | S6 |
| 13 | 2.94 | real map + route | A phone: 4.9 metres, open sky. | Real OSM map; a route line draws along the streets toward a pin, a 4.9 m accuracy circle pulses around it. | GPS-enabled smartphones are typically accurate to within a 4.9 m (16 ft) radius under open sky | S8 |
| 14 | 2.94 | quote / document card | Standard: two metres, 95% of the time. | Paper-like quote card: the commitment line in large type, attribution below, a faint four-satellite glyph behind it. | The SPS commitment is a daily global average user range error ≤2.0 m at 95 %; actual on 20 Apr 2021 was ≤0.643 m | S8 |

No scene type repeats on consecutive beats. Types used: browser-window UI, formation/units, diagram/mechanism, big number counter, comparison two-up, icon grid, before/after, timeline, real map + route, quote/document card.

## (d) Fact table — claim → source → status

| id | claim | source | status |
|---|---|---|---|
| S1 | Four satellites solve x, y, z + receiver clock bias (four unknowns); 1 ns of timing error ≈ 30 cm of range; the receiver clock is a free-running oscillator | N. Ashby, *Relativity in the Global Positioning System*, Living Reviews in Relativity (PMC5253894) | verified |
| S2 | 31 operational satellites, 6 orbital planes, ~20,200 km (12,550 mi), each orbits twice a day, ≥4 visible from anywhere | GPS.gov, "Space Segment" | verified |
| S3 | Satellite clocks: +45 µs/day (GR), −7 µs/day (SR), net +38 µs/day | NASA, "Gravity 2.0 — Relativity in Your Hand" brochure | verified |
| S4 | Without the relativistic offset, ~38 µs/day ⇒ ~11 km of range error per day | NASA GSFC, M. Moreau, *Introduction to GPS and other GNSS* (NTRS 20120002319) | verified |
| S5 | First satellite 1978; full operational capability 1995; SA off just after midnight EDT on 1 May 2000 | GPS.gov COPUOS statements; GPS.gov "Selective Availability" | verified |
| S6 | SA on: 95 % of fixes within 45.0 m; SA off: within 6.3 m (CORS, Erlanger KY, 24 h) | GPS.gov, "Data From the First Week Without Selective Availability" | verified |
| S7 | c = 299,792,458 m/s ⇒ 1 µs = 299.8 m, 1 ns = 30.0 cm; 20,200 km ⇒ 67.4 ms | SI definition of c; arithmetic | verified (computed) |
| S8 | Smartphone 4.9 m (16 ft) radius under open sky; SPS commitment ≤2.0 m daily global average URE at 95 %; actual ≤0.643 m on 20 Apr 2021 | GPS.gov, "GPS Accuracy" | verified |

## Budget check
92 words at 2.6 words/s plus 0.25 s pipeline padding per beat = **projected 38.9 s** across 14 beats (min 2.56 s, max 2.94 s). Target 35–40 s. Projection only; measured beat lengths come from the TTS word events after approval.

## As built (measured, not projected)

- voice `en-US-AriaNeural`, rate `+30%`, lead 0.12 s, tail 0.08 s
- speech 37.01 s, video **39.81 s**, 14 beats, 956 frames @24 fps
- caption spans come from the TTS word events; every pill is clamped so it can never outlive the next one

| # | starts | len | words | pills | timing mode | line |
|---|---|---|---|---|---|---|
| 1 | 0.00s | 2.26s | 7 | 2 | word-exact | Your location is measured not looked up. |
| 2 | 2.26s | 2.89s | 7 | 2 | word-exact | Thirty-one satellites six planes, twice a day. |
| 3 | 5.15s | 1.91s | 6 | 1 | word-exact | Each sends its time and place. |
| 4 | 7.05s | 3.17s | 5 | 2 | word-grouped | It takes 0.067 seconds to arrive. |
| 5 | 10.22s | 2.61s | 6 | 2 | word-exact | One nanosecond late thirty centimetres off. |
| 6 | 12.83s | 2.91s | 6 | 1 | word-exact | Your clock is quartz. It drifts. |
| 7 | 15.74s | 2.24s | 7 | 2 | word-exact | Three satellites pin you to two points. |
| 8 | 17.98s | 2.31s | 7 | 2 | word-exact | The fourth solves your clock not position. |
| 9 | 20.29s | 2.86s | 6 | 2 | word-exact | Orbiting clocks gain 38 microseconds daily. |
| 10 | 23.15s | 2.64s | 7 | 2 | word-exact | Uncorrected eleven kilometres of drift a day. |
| 11 | 25.79s | 5.76s | 6 | 2 | word-exact | 1978 launched. 1995 operational. 2000 unlocked. |
| 12 | 31.54s | 2.53s | 5 | 2 | word-exact | 45 metres down to 6.3. |
| 13 | 34.08s | 2.76s | 6 | 2 | word-exact | A phone: 4.9 metres open sky. |
| 14 | 36.84s | 2.97s | 7 | 2 | word-exact | Standard: two metres 95% of the time. |
