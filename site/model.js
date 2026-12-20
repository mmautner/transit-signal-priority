// The model: no page code here, so test/ can run it under Node. Seconds, feet and people.
const Model = (() => {
  // ---------- the light: 100 seconds around. "main" is El Camino, "cross" is the side street ----------
  const T = { main: 55, cross: 37, clear: 4, yellow: 3, crossMin: 30 };
  // crossMin: 7 s of "walk" plus 80 ft at 3.5 ft/s, so people on foot always get time to cross
  const CYCLE = T.main + T.cross + 2 * T.clear;
  const RULES = [
    { key: 'none', hold: 0, early: false, share: 1, lane: false },
    { key: 'little', hold: 5, early: false, share: 0.19, lane: false },   // late buses only: 19% of El Camino arrivals
    { key: 'lot', hold: 15, early: true, share: 1, lane: false },
    { key: 'lane', hold: 15, early: true, share: 1, lane: true },
  ];
  const CAR = { people: 1.5, sat: 1800 / 3600, mainFlow: 1580 / 3600, mainLanes: 3, crossLanes: 1 };

  class Light {
    constructor(at = 0) {                       // at: seconds into the cycle; 0 = El Camino just turned green
      this.phase = 'main'; this.t = 0; this.debt = 0; this.held = 0;
      at = ((at % CYCLE) + CYCLE) % CYCLE;
      for (const p of ['main', 'clear1', 'cross', 'clear2']) {
        this.phase = p;
        const d = this.length();
        if (at < d) { this.t = at; break; }
        at -= d;
      }
    }
    length() { return this.phase === 'main' ? T.main - this.debt : this.phase === 'cross' ? T.cross : T.clear; }
    // eta: seconds until the bus reaches the light (0 = waiting at it), or null for no bus
    step(dt, eta, rule) {
      this.t += dt;
      const d = this.length(), bus = eta !== null && eta !== undefined;
      if (this.phase === 'main') {
        if (this.t < d - 1e-9) return;
        if (bus && rule.hold && this.t - d + eta <= rule.hold + 1e-9) { this.held = this.t - d; return; }
        this.debt = this.t - d; this.go('clear1');      // time borrowed comes out of El Camino's next green
      } else if (this.phase === 'cross') {
        const early = bus && rule.early && this.t >= T.crossMin - 1e-9 && eta <= d - this.t + T.clear;
        if (!early && this.t < d - 1e-9) return;
        this.debt -= Math.max(0, d - this.t); this.go('clear2');
      } else if (this.t >= d - 1e-9) {
        if (this.phase === 'clear1') this.go('cross'); else { this.held = 0; this.go('main'); }
      }
    }
    go(p) { this.phase = p; this.t = 0; }
    get main() { return this.phase === 'main' ? 'green' : this.phase === 'clear1' && this.t < T.yellow ? 'yellow' : 'red'; }
    get cross() { return this.phase === 'cross' ? 'green' : this.phase === 'clear2' && this.t < T.yellow ? 'yellow' : 'red'; }
  }

  // ---------- one bus, one light: cars are counted as a steady flow that queues at red and drains at green ----------
  const DT = 0.5, WARM = 2 * CYCLE, RUN = 12 * CYCLE;
  function pass(arrive, rule, crossFlow) {       // arrive: seconds into the cycle the bus would reach the light
    const light = new Light(0), busAt = WARM + arrive;
    let qm = 0, qc = 0, ahead = null, left = null, main = 0, cross = 0;
    const inM = CAR.mainFlow, outM = CAR.sat * CAR.mainLanes, inC = crossFlow / 3600, outC = CAR.sat * CAR.crossLanes;
    for (let t = 0; t < RUN; t += DT) {
      if (left === null && t >= busAt) {
        if (ahead === null) ahead = rule.lane ? 0 : qm / CAR.mainLanes;
        if (light.main === 'green') { if (ahead <= 1e-9) left = t; else ahead -= CAR.sat * DT; }
      }
      const eta = left !== null ? null : Math.max(0, busAt - t);
      light.step(DT, eta !== null && eta < 60 ? eta : null, rule);
      qm = Math.max(0, qm + (inM - (light.main === 'green' ? outM : 0)) * DT);
      qc = Math.max(0, qc + (inC - (light.cross === 'green' ? outC : 0)) * DT);
      if (t >= WARM) { main += 2 * qm * DT; cross += 2 * qc * DT; }    // both directions of both streets
    }
    return { wait: left - busAt, main: main * CAR.people, cross: cross * CAR.people };   // seconds the bus waits; person-seconds in cars
  }
  // Averaged over a bus turning up at any point in the cycle
  function rule(i, crossFlow) {
    const R = RULES[i], N = 50;
    let off = 0, on = 0, main = 0, cross = 0;
    for (let k = 0; k < N; k++) {
      const at = (k + 0.5) * CYCLE / N, a = pass(at, RULES[0], crossFlow), b = pass(at, R, crossFlow);
      off += a.wait / N; on += b.wait / N; main += (b.main - a.main) / N; cross += (b.cross - a.cross) / N;
    }
    const saved = (off - on) * R.share;
    main *= R.share; cross *= R.share;
    // break-even counts only what drivers lose, never what El Camino drivers gain by riding along on the bus's green
    const lost = Math.max(0, main) + Math.max(0, cross);
    return { off, on: off - saved, saved, main, cross, lost, even: saved > 0.01 ? lost / saved : null };
  }
  // The opening choice: the bus reaches the light `late` seconds after it would have turned red
  function choice(late, crossFlow) {
    const a = pass(T.main + late, RULES[0], crossFlow), b = pass(T.main + late, RULES[2], crossFlow);
    return { saved: a.wait - b.wait, main: b.main - a.main, cross: b.cross - a.cross };
  }

  // Each half of the rule alone: the share of buses it helps, and by how many seconds
  function alone(part, crossFlow) {
    const R = part === 'hold' ? { hold: 15, early: false } : { hold: 0, early: true }, N = 100; let helped = 0, secs = 0;
    for (let k = 0; k < N; k++) {
      const at = (k + 0.5) * CYCLE / N, d = pass(at, RULES[0], crossFlow).wait - pass(at, R, crossFlow).wait;
      if (d > 0.6) { helped++; secs += d; }
    }
    return { share: helped / N, secs: secs / helped };
  }
  // A bus stop just before the stoplight: the bus pulls up `at` seconds into the cycle, boards for `dwell` seconds, and only then can
  // the stoplight be told it's ready. Returns the wait after that.
  function nearSide(at, dwell, R) {
    const light = new Light(0), ready = 2 * CYCLE + at + dwell;
    for (let t = 0; ; t += DT) { light.step(DT, t >= ready ? 0 : null, R); if (t >= ready && light.main === 'green') return t - ready; }
  }

  // Along a whole street, where `near` of the stoplights have a bus stop just before them: how much of the red-light wait goes away
  function corridor(crossFlow, near) {
    const far = rule(2, crossFlow), none = { hold: 0, early: false }; let before = 0, after = 0;
    for (let k = 0; k < 100; k++) { before += nearSide(k + 0.5, 20, none); after += nearSide(k + 0.5, 20, RULES[2]); }
    return (1 - near) * far.saved / far.off + near * (1 - after / before);
  }

  // ---------- a year of the El Camino bus ----------
  const YEAR = { near: 0.25, riders: 8564, miles: 3.8, mph: 12, red: [0.2, 0.3], value: 20.10, elastic: [0.4, 0.6], drove: [0.24, 0.30] };
  function year(share) {                          // share: how much of the red-light wait a rule takes away, 0 to 1
    const Y = YEAR, ride = Y.riders * 365 * Y.miles / Y.mph, both = f => [f(0), f(1)];
    const hours = both(i => ride * Y.red[i]);
    const miles = both(i => Y.riders * 365 * Y.red[i] * share * Y.elastic[i] * Y.drove[i] * Y.miles / CAR.people);
    const cut = both(i => Y.red[i] * share);              // how much shorter the whole trip gets
    return { cut, riders: cut.map((c, i) => c * Y.elastic[i]), hours, dollars: hours.map(h => h * Y.value), back: hours.map(h => h * share), miles,
      minutes: both(i => Y.miles / Y.mph * 60 * Y.red[i]) };
  }
  return { T, CYCLE, RULES, CAR, YEAR, Light, pass, rule, choice, alone, nearSide, corridor, year };
})();
if (typeof module !== 'undefined') module.exports = Model;
