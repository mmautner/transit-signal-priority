// node --test test/
const test = require('node:test'), assert = require('node:assert');
const M = require('../site/model.js');
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('with no rule the light repeats every cycle', () => {
  const l = new M.Light(0); let greens = 0, t = 0;
  for (; t < 10 * M.CYCLE; t += 0.5) { l.step(0.5, 3, M.RULES[0]); if (l.main === 'green') greens += 0.5; }
  near(greens / 10, M.T.main, 1);
});
test('the side street always gets time to walk across, and El Camino never loses more than it borrowed', () => {
  for (const rule of M.RULES) for (let at = 0; at < 100; at++) {
    const l = new M.Light(0); let run = 0, was = l.phase;
    for (let t = 0; t < 600; t += 0.5) {
      const eta = t < 200 + at ? Math.min(60, 200 + at - t) : null;
      l.step(0.5, eta !== null && eta < 60 ? eta : null, rule);
      if (l.phase === was) run += 0.5; else { if (was === 'cross') assert.ok(run >= M.T.crossMin - 0.5); if (was === 'main') assert.ok(run >= M.T.main - rule.hold - 0.5); run = 0.5; was = l.phase; }
    }
  }
});
test('average wait matches the textbook formula with no queue', () => {
  const red = M.CYCLE - M.T.main;
  let w = 0; for (let k = 0; k < 100; k++) w += M.pass(k + 0.5, M.RULES[3].lane ? { ...M.RULES[0], lane: true } : M.RULES[0], 350).wait / 100;
  near(w, red * red / (2 * M.CYCLE), 0.6);
});
test('queue of cars matches the textbook formula', () => {
  const g = M.T.cross, r = M.CYCLE - g, q = 350 / 3600, s = M.CAR.sat;
  near(M.pass(0, M.RULES[0], 350).cross / M.CAR.people, 10 * 2 * q * r * r / (2 * (1 - q / s)), 400);
  // 12 cycles less 2 to warm up
});
test('stronger rules never make the bus wait longer', () => {
  const on = [0, 1, 2, 3].map(i => M.rule(i, 350).on);
  for (let i = 1; i < 4; i++) assert.ok(on[i] < on[i - 1]);
});
test('a nearly full side street turns the strong rule into a loss for a normal bus', () => {
  assert.ok(M.rule(2, 350).even < 15);
  assert.ok(M.rule(2, 650).even > 40);
});
test('shorter trips bring more riders, by the share the research gives', () => {
  const all = M.corridor(150, 0), y = M.year(M.corridor(150, 0.25)), r = M.rule(2, 150);
  assert.ok(Math.abs(all - r.saved / r.off) < 1e-9 && M.corridor(150, 0.25) < all);
  assert.ok(y.cut[0] > 0.1 && y.cut[1] < 0.2);
  assert.ok(Math.abs(y.riders[0] - y.cut[0] * 0.4) < 1e-9 && Math.abs(y.riders[1] - y.cut[1] * 0.6) < 1e-9);
});

test('a stop just before the stoplight: holding the green barely helps, ending the red early does', () => {
  const avg = R => { let w = 0; for (let k = 0; k < 100; k++) w += M.nearSide(k + 0.5, 20, R) / 100; return w; };
  const none = avg({ hold: 0, early: false }), hold = avg({ hold: 15, early: false }), early = avg({ hold: 0, early: true });
  assert.ok(none - hold < 0.5, `${none} to ${hold}`); assert.ok(none - early > 2, `${none} to ${early}`);
});

test('the page says: a held green saves 40 seconds for 1 bus in 7, ending the red early saves 7 for almost half', () => {
  const hold = M.alone('hold', 150), early = M.alone('early', 150);
  assert.equal(Math.round(hold.secs), 40); assert.equal(Math.round(1 / hold.share), 7);
  assert.equal(Math.round(early.secs), 7); assert.ok(early.share > 0.4 && early.share < 0.5);
});
