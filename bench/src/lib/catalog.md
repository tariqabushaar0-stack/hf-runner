# Scene library catalogue — `src/lib/`

Two plain scripts, loaded from `index.html` **after `src/clean.js` and before
`src/scenes.js`**:

```html
<script src="src/config.js"></script><script src="src/clean.js"></script>
<script src="src/lib/motion.js"></script><script src="src/lib/ui.js"></script>
<script src="src/scenes.js"></script>
```

They expose two globals: `LIB.motion` (animation primitives) and `LIB.ui`
(parameterised scene components). Nothing in the library knows the topic — every
component is a pure function of the **scene-local time** `t` plus the object you
pass in. No state, no timers, no `Math.random`: re-rendering a timestamp is
byte-identical, which is what lets `render.mjs` reuse unchanged frames.

Loaded as classic scripts (not ES modules) because the template loads scenes with
`<script src>` tags. Two constraints that come from that and cost a debugging
round each:

* `LIB` must be created with **`var`**, never `const`. `const LIB = (typeof LIB !== 'undefined') ? LIB : {}` throws
  `Cannot access 'LIB' before initialization` inside its own initialiser — a top-level
  `const` is in TDZ while it is being initialised — and the page dies silently.
* Do not add another top-level `const MUT2`. A project `scenes.js` already declares
  one, and a second top-level `const` with the same name is a hard
  `Identifier has already been declared` error that blanks the whole render.

Verified 2026-12-02: 10/10 components rendered through `render.mjs` with **0
exceptions, 0 px of text past the canvas edge, 0 px of text below y=1500**
(caption zone), text counts 2–23 per component.

---

## `LIB.motion` — motion helpers

| Helper | Signature | What it does |
|---|---|---|
| `cursorMove` | `(pts, t, {t0,t1,clickAt,alpha,s})` | Pointer travels a polyline **by arc length** (no sprint on long segments), with a press state at `clickAt` and a ripple. Returns `{x,y,u}` so a scene can place a highlight at the pointer. |
| `ripple` | `(x,y,t,at,{col,r0,r1,dur,lw})` | Two-ring click feedback; every click in the library uses it. |
| `typeChars` | `(s,t,{t0,cps})` | The prefix of `s` visible at `t`, for a typewriter. |
| `stagger` | `(i,t,{t0,step,dur})` | Row-by-row entrance factor `0…1` for item `i`. |
| `countUp` | `(from,to,t,{t0,dur,fmt})` | Number that ticks up, formatted by the caller. |
| `dashedArrow` | `(x0,y0,x1,y1,t,{col,lw,head,t0,prog,speed,dash,flow})` | Dashed arrow that draws on and **keeps marching**, so a still diagram moves. |
| `underline` | `(x,y,w,t,{t0,dur,col,lw,bow})` | Hand-drawn underline that draws on left→right (a shallow quadratic, not a rule). |
| `barFill` | `(x,y,w,h,p,{track,col,r})` | Progress bar with a rounded leading edge. |
| `dotChip` | `(x,y,text,{col,fg,bg,size,align,font})` | Pill with a leading dot. |
| `pathAt` / `pathLens` | `(pts,u)` | Point at a normalised distance along a polyline. |

## `LIB.ui` — scene components

Common: every component takes a **rect** `[x, y, w, h]` in the 1080×1920 canvas,
the data array, the scene-local `t`, and an options object. `o.lang='ar'` picks
the Arabic faces (`Baloo` body, `Kufi` headlines); anything else uses `Inter`.
`alpha` multiplies in and out. UI *content* is best kept Latin (`SPAM`,
`Blocked`, `$20`): that is what real product UI looks like, and it matches the
Cloudflare reference — the Arabic lives in the scene headline and the caption
pill, which keeps the mock typographically honest.

| Component | Signature | Reference it rebuilds |
|---|---|---|
| `uiList` | `(rect, rows, t, {url,title,subtitle,t0,step,alpha,lang})` — `rows:[{name,subj,time,initials?,col?,badge?:{text,fg,bg},mute?}]` | Cloudflare's in-window email list with red **SPAM** badges, one row per `step`. |
| `planPicker` | `(rect, plans, t, {url,clickAt,doneAt,barLabel,alpha,lang})` — `plans:[{name,price,per,feats[],best?}]` | Cloudflare's pricing picker: cards, cursor moves and clicks the `best` plan, check mark pops, progress bar fills. |
| `codeTyping` | `(rect, lines, t, {tab,url,cps,t0,accent,alpha})` — `lines:[{toks:[[text,kw|id|num|str|com|fn|op]]}]` , typed across the listing at `cps` chars/s, with a caret. | Cloudflare's code-editor beat: dark card, tab strip, traffic lights, syntax colours. |
| `tableEvents` | `(rect, rows, t, {url,t0,step,cols})` — `rows:[{time,rule,ip,action:{text,fg,bg}}]` | Cloudflare's security-events table with **Blocked** chips. |
| `mapCard` | `(rect, o, t)` — `o:{title,subtitle,pins:[{x,y,label,col,side}],route:[[x,y]..],info:{title,rows},infoAt}` ; `x,y` are `0..1` inside the plate | Mu'tah's map plate: land tint, grid, dashed route that draws on, pins that pop, floating info card. |
| `timelineDots` | `(rect, points, t, {t0,step,grow,markAt})` — `points:[{at:0..1,label,sub?,col?,up?}]` | Cloudflare's 2004 / 2010 / today timeline: dots pop onto the rule, a marker travels the line. |
| `progressiveCards` | `(rect, items, t, {at:[t0..],stateAt,stateOf,title,lang})` — `items:[{n,title,sub?,icon?,chip?}]` | **Mu'tah's core structure**: one card holds still while items accumulate (`at`), then every row's state flips at `stateAt`. Call it from consecutive beats with earlier `at` values already negative to keep the same screen growing. |
| `dotArmy` | `(rect, o, t)` — `o:{count,cols,pitch,r,col,label,to:{cols,pitch},morphAt,arrow:[x0,y0,x1,y1]}` | Mu'tah's dot blocks: a grid of dots *is* the number, it re-forms (`to`) and a dashed orange arrow shows retreat. |
| `personChips` | `(rect, people, t, {t0,step,cols,cards})` — `people:[{name,role,initials?,col?,chip?}]` | Mu'tah's leader rows: initials avatar, name, role, date chip. |
| `statCards` | `(rect, cards, t, {t0,step,cols})` — `cards:[{to,from?,fmt?,label,sub?,icon?,col?}]` | Colour-coded stat cards: big number counts up, icon on the left, label under. |

Small utilities also exported: `faces(lang)`, `fit(s,x,y,size,maxW,o)` (shrink to
fit), `layout(rect,'full'|'split'|'stacked')` (**the three card layouts**),
`shell(rect,{url,dark})` (browser window + body rect), `avatar`, `badge`,
`icons` (`phone,grid,bars,chip,globe,check`).

## Fixed geometry the components assume

| Thing | Value | Why |
|---|---|---|
| Canvas | 1080 × 1920, safe edge | 80 px clear on every side |
| Caption pill top | y = 1514 | nothing may be drawn below y = 1500 |
| Note line (source credit) | y = 1420, size 34–36 | sits under the content, above the pill |
| Headline | y = 262, size 74–88 | `Kufi` for Arabic headlines, `Inter` for Latin |
| Header chip | y = 150 | `chip(CX,150,...)` |
| Standard card box | `[80, 300, 920, 1080]` | leaves the note and pill clear |

## Provenance

Extracted from the two reference demos in `projects/`: `cloudflare` (20.8 s, 3
beats — real Chrome capture, browser window, cursor, product screens) and
`mutah` (41.1 s, 14 beats — map plate, dot blocks, person rows, progressive
cards). The components are re-implementations of *what made those frames read
well*, not copies of their scene code.
