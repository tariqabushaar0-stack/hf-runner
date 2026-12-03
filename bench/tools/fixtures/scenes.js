// One scene per component in src/lib/catalog.md, with parameters that never change.
// scene_regress.mjs renders the middle of each of these ten beats and compares a pixel
// hash + the drawing signature against tools/refs/scene_hashes.json: any edit to
// src/clean.js, src/lib/motion.js or src/lib/ui.js that moves a pixel fails the check.
// Text is Latin on purpose — an Arabic string would pull a different face and make the
// reference depend on the font file too.
const SCENES = [];
const U = LIB.ui;

function label(s, n) {
  T(s, 540, 180, { size: 58, c: C.ink, font: 'Inter', w: 700 });
  T(n, 540, 250, { size: 30, c: C.mut, font: 'Inter', w: 400 });
}
const R = [80, 340, 920, 1060];

SCENES.push((t) => {
  label('uiList', '01');
  U.uiList(R, [
    { name: 'Quarterly brief', subj: 'Finance', time: '09:41', initials: 'QB', col: C.blue, badge: { text: 'SPAM', fg: '#fff', bg: C.red } },
    { name: 'Invoice 4471', subj: 'Ops', time: '09:42', initials: 'I4', col: '#8b5cf6', badge: { text: 'SPAM', fg: '#fff', bg: C.red } },
    { name: 'Deploy notes', subj: 'Eng', time: '09:44', initials: 'DN', col: C.green },
    { name: 'Site visit', subj: 'Field', time: '09:47', initials: 'SV', col: C.org }
  ], t, { url: 'inbox.example.com', title: 'Inbox', subtitle: '4 of 40', t0: 0.06, step: 0.13 });
});

SCENES.push((t) => {
  label('planPicker', '02');
  U.planPicker(R, [
    { name: 'Basic', price: '9', per: '/mo', feats: ['1 seat', '5 GB'] },
    { name: 'Team', price: '29', per: '/mo', feats: ['5 seats', '50 GB'], best: true },
    { name: 'Scale', price: '99', per: '/mo', feats: ['20 seats', '500 GB'] }
  ], t, { url: 'plans.example.com', clickAt: 1.0, doneAt: 1.4, barLabel: 'Setting up' });
});

SCENES.push((t) => {
  label('codeTyping', '03');
  U.codeTyping(R, [
    { toks: [['const ', 'kw'], ['code ', 'id'], ['= ', 'op'], ['build', 'fn'], ['(', 'op'], ['text', 'id'], [')', 'op']] },
    { toks: [['if ', 'kw'], ['(!', 'op'], ['code', 'id'], [') ', 'op'], ['return', 'kw'], [' null', 'kw']] },
    { toks: [['scan', 'fn'], ['(', 'op'], ['code', 'id'], [', ', 'op'], ['64', 'num'], [')', 'op']] },
    { toks: [['// ', 'com'], ['read both directions', 'com']] }
  ], t, { url: 'scanner.ts', tab: 'index.ts', cps: 34, t0: 0.15 });
});

SCENES.push((t) => {
  label('tableEvents', '04');
  U.tableEvents(R, [
    { time: '09:41', rule: 'login-fail x12', ip: '203.0.113.9', action: { text: 'Blocked', fg: '#fff', bg: C.red } },
    { time: '09:42', rule: 'sql-inject', ip: '198.51.100.4', action: { text: 'Blocked', fg: '#fff', bg: C.red } },
    { time: '09:44', rule: 'bot-crawl', ip: '192.0.2.77', action: { text: 'Allowed', fg: '#fff', bg: C.green } },
    { time: '09:47', rule: 'cred-stuff', ip: '203.0.113.51', action: { text: 'Blocked', fg: '#fff', bg: C.red } }
  ], t, { url: 'security.example.com/events', t0: 0.1, step: 0.2 });
});

SCENES.push((t) => {
  label('mapCard', '05');
  U.mapCard(R, {
    title: 'Route', subtitle: 'A → B',
    pins: [{ x: 0.18, y: 0.62, label: 'A', col: C.blue }, { x: 0.72, y: 0.34, label: 'B', col: C.org, side: 'left' }],
    route: [[0.18, 0.62], [0.42, 0.44], [0.72, 0.34]]
  }, t);
});

SCENES.push((t) => {
  label('timelineDots', '06');
  U.timelineDots(R, [
    { at: 0.05, label: '2004' },
    { at: 0.45, label: '2010' },
    { at: 0.95, label: 'today' }
  ], t, { t0: 0.1, step: 0.2, grow: 0.4, markAt: 1.1 });
});

SCENES.push((t) => {
  label('progressiveCards', '07');
  U.progressiveCards(R, [
    { n: 1, title: 'Faster reads', sub: 'scanner finds it instantly', icon: 'bars' },
    { n: 2, title: 'More capacity', sub: 'twenty chars was not enough', icon: 'grid' },
    { n: 3, title: 'Smaller area', sub: 'parts got smaller', icon: 'chip' }
  ], t, { at: [-1, -1, 0.22], rowH: 280, title: 'Goals', size: 46, stateAt: 0.95, stateOf: () => ({ text: 'met · 1994', fg: C.green, bg: '#e8f8ee' }) });
});

SCENES.push((t) => {
  label('dotArmy', '08');
  U.dotArmy(R, { count: 1000, maxCount: 1000, cols: 40, pitch: 23, r: 7.2, col: C.org, label: '1,000 / day', t0: 0.08 }, t);
});

SCENES.push((t) => {
  label('personChips', '09');
  U.personChips(R, [
    { name: 'Masahiro Hara', role: 'Denso — barcode scanners', initials: 'MH', col: C.org, chip: '1992' },
    { name: 'Second engineer', role: 'the whole team: two people', initials: '+1', col: C.blue, chip: 'two' }
  ], t, { t0: 0.04, step: 0.12 });
});

SCENES.push((t) => {
  label('statCards', '10');
  U.statCards(R, [
    { to: 30, label: 'recoverable', sub: 'level H', icon: 'grid', col: C.org },
    { to: 10, fmt: (v) => v.toFixed(0) + 'x', label: 'read speed', sub: "Denso's target", icon: 'bars', col: C.blue }
  ], t, { t0: 0.08, step: 0.14, cols: 1 });
});
