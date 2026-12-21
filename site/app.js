{
const $ = s => document.querySelector(s), { T, CYCLE, RULES, CAR } = Model;
const track = (name, params) => { if (typeof gtag === 'function') gtag('event', 'signal_priority_' + name, params || {}); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { car: '#aeb6bd', bus: '#2d7dd2', red: '#ff5a4c', amber: '#ffc933', green: '#3ddc84', ink: '#17181a', text: '#f3f2ee',
  sky: '#2b3138', street: '#17191c', window: '#dcebfa', off: '#454b52', walk: '#4a5158' };

// ---------- what the visitor has set; the address bar carries it so a setup can be shared ----------
const SIDE = 150;                                                              // cars an hour each way on the cross street: about 3 wait at each red
const SEATS = 40;

// ---------- one bus and one light from the side, twice ----------
// t: seconds after the bus would reach the stoplight. The green was due to end LATE seconds before that.
const LATE = 4, RIDERS = 9, TALL = 136, BACK = -LATE + 2 * T.clear + T.cross;      // BACK: when the next green comes
const WAIT = Math.round(Model.choice(LATE, SIDE).saved), FROM = -6.5, TO = WAIT + 22, SPEED = 3;
function size(c, h) { const r = window.devicePixelRatio || 1, w = c.clientWidth; c.style.height = h + 'px'; c.width = w * r; c.height = h * r; c.getContext('2d').setTransform(r, 0, 0, r, 0, 0); return w; }
const box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const secs = s => `${Math.round(s)} second${Math.round(s) === 1 ? '' : 's'}`;
const span = s => { s = Math.round(s); return s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`; };
// The held green ends as the bus crosses, so cross traffic starts exactly LATE seconds later than it would have.
const lampAt = (t, held) => { const end = held ? 0 : -LATE, back = BACK + (held ? LATE : 0); return t < end || t >= back ? 'green' : t < end + T.yellow ? 'yellow' : 'red'; };
// how far the bus's nose is past the stop line, in seconds of driving. Both buses end at a stop FAR seconds past it.
const FAR = 3.6, park = t => t < FAR - 1.5 ? t : t < FAR + 1.5 ? FAR - (FAR + 1.5 - t) ** 2 / 6 : FAR;
const LEAVE = 13.2;                                                            // seconds at the stop: doors open, people off and on, doors shut
const arrives = held => (held ? 0 : WAIT + 2) + FAR + 1.5;
const away = s => s < 0 ? 0 : s < 4 ? s * s / 8 : s - 2;                       // pulling away again
const noseAt = (t, held) => away(t - arrives(held) - LEAVE) + toStop(t, held);
const toStop = (t, held) => held || t < -3 ? park(t) : t < 3 ? -((3 - t) ** 2) / 12 : t < WAIT ? 0 : t < WAIT + 4 ? (t - WAIT) ** 2 / 8 : park(t - WAIT - 2);
const DOORS = [0.5, 0.88];                                                     // where the doors are along the bus, back to front
// Where riders sit: [column, row]. They keep clear of the doors and of each other. The last three are for people who get on.
const SEAT = [[13, 0], [16, 0], [16, 1], [0, 0], [3, 0], [6, 0], [1, 1], [4, 1], [7, 1], [11, 1], [13, 1], [11, 0]];
function drawBus(g, x, len, road, riders, open) {                              // riders: people, each with a seat. open: 0 doors shut, 1 doors open
  const top = road - 48 + open * 1.5, step = (len - 18) / 19;                  // the bus kneels a little at its stop
  box(g, x, top, len, 42, C.bus, 6); box(g, x + 5, top + 4, len - 10, 28, C.window, 3);
  for (let i = 0; i < SEATS; i++) box(g, x + 9 + step * (i % 20 - 0.3), top + (i < 20 ? 14 : 25), step * 0.6, 6, '#b4c8da', 1);
  const z = Math.max(1, Math.min(1.2, step / 7.5));
  for (const row of [0, 1]) for (const { who, seat } of riders) {
    if (SEAT[seat][1] !== row) continue;
    const kid = who.tall < 0.8;
    drawSeated(g, x + 9 + step * SEAT[seat][0], top + (row ? 22.5 : 11.5) + (kid ? 1.5 : 0), z * (kid ? 0.85 : 1), who, top + (row ? 32 : 20));
  }
  for (const a of [0.18, 0.69]) { dot(g, x + len * a, road - 6, 8, C.ink); dot(g, x + len * a, road - 6, 3, '#8d959d'); }
  box(g, x + 2, top + 34.5, len - 5, 1.2, '#7db4ea'); box(g, x + len - 3, top + 33, 3, 5, '#fff3c4', 1); box(g, x, top + 33, 2, 5, C.red, 1);
  for (const a of DOORS) {                                                     // two glass panels that slide apart
    const half = 6, mid = x + len * a, y = top + 5, h = 36, slide = open * half * 0.85;
    if (open) box(g, mid - half, y, 2 * half, h, '#ffe6ad', 1);
    g.lineWidth = 1.2; g.strokeStyle = '#1d5796';
    for (const side of [-1, 1]) {
      const px = mid + (side < 0 ? -half : 0) + side * slide;
      g.fillStyle = open ? '#c3dcf4' : 'rgba(195,220,244,.35)'; g.beginPath(); g.rect(px, y, half, h); g.fill(); g.stroke();
    }
  }
}
// One person, feet at (x, y), about the right size for the bus. walk: steps taken so far; the legs and arms swing with it.
const PEOPLE = [{ skin: '#8d5a3b', hair: '#1c1512', coat: '#ffb545', legs: '#6f97cc', tall: 1, bag: '#d9573f' }, { skin: '#f0c39e', hair: '#6b3f22', coat: '#3fc1a5', legs: '#a08cc0', tall: 0.92, long: true },
  { skin: '#c98d62', hair: '#d9d6d0', coat: '#e8706a', legs: '#9aa7b3', tall: 0.97 }];
// A parent and child waiting at the stop. They look back for the bus, then get on at the front door.
const WAITING = [{ skin: '#e3b48c', hair: '#2a1d17', coat: '#7fb3ff', legs: '#b9a27c', tall: 1, on: 3.2, from: 3, phone: true }, { skin: '#e3b48c', hair: '#4a2c1a', coat: '#ffd84d', legs: '#d98fb0', tall: 0.66, on: 2, from: -9 }];
// Everyone else: the other riders, and the people in cars.
const CROWD = [{ skin: '#f0c39e', hair: '#c9893f', coat: '#7a5bb0', bun: true }, { skin: '#6f432b', hair: '#1c1512', coat: '#e0913a', curly: true }, { skin: '#d9a679', hair: '#241914', coat: '#c94f5d' },
  { skin: '#c98d62', scarf: '#2f9c95', coat: '#35657f' }, { skin: '#e8b793', hair: '#8b8a88', coat: '#4d7a4a' }, { skin: '#8d5a3b', hair: '#1c1512', coat: '#d6588e', long: true }, { skin: '#f3cdb0', hair: '#a5482a', coat: '#3a6ea5', long: true },
  { skin: '#a86f48', hair: '#2a1d17', coat: '#6b7a2e', cap: '#c8453b' }, { skin: '#5b3623', hair: '#1c1512', coat: '#2e8b72', bun: true }, { skin: '#e3b48c', hair: '#1f1a18', coat: '#a3552f' }, { skin: '#eec4a2', hair: '#5b3a22', coat: '#556077', curly: true }];
// A head, its middle at (x, y), looking right, or at the viewer if front. z: 1 is the size of the people on the sidewalk.
function drawHead(g, x, y, z, who, front) {
  const hair = who.scarf || who.hair;
  if (who.curly) dot(g, x - (front ? 0 : 0.7) * z, y - 0.9 * z, 4.1 * z, hair);
  if (who.bun) dot(g, x - (front ? 0 : 3) * z, y - (front ? 4 : 2.6) * z, 1.7 * z, hair);
  if (who.scarf) { dot(g, x - (front ? 0 : 0.5) * z, y, 3.8 * z, hair); box(g, x - 3.4 * z, y + 0.5 * z, 6 * z, 4 * z, hair, 1.8 * z); }
  if (who.long) for (const side of front ? [-3.7, 1.3] : [-3.8]) box(g, x + side * z, y - z, (front ? 2.4 : 3.4) * z, 6 * z, hair, 1.2 * z);
  dot(g, x + (who.scarf && !front ? 0.7 : 0) * z, y + (who.scarf ? 0.3 : 0) * z, (who.scarf ? 2.5 : 3.1) * z, who.skin);
  if (!who.scarf) { g.fillStyle = who.cap || hair; g.beginPath(); if (front) g.arc(x, y - 0.3 * z, 3.3 * z, Math.PI * 1.04, Math.PI * 1.96); else g.arc(x - 0.4 * z, y - 0.3 * z, 3.4 * z, Math.PI * 0.8, Math.PI * 1.85); g.fill(); }
  if (who.cap) box(g, x - (front ? 3.2 : 0) * z, y - 1.9 * z, (front ? 6.4 : 4.8) * z, 1.2 * z, who.cap, 0.5 * z);
  for (const e of front ? [-1.2, 1.2] : [1.7]) dot(g, x + e * z, y + 0.4 * z, 0.5 * z, C.ink);
}
// Someone sitting behind a window: head and shoulders, down to `bottom`.
function drawSeated(g, x, y, z, who, bottom, front) {
  box(g, x - 1.2 * z, y + 2 * z, 2.4 * z, 2.5 * z, who.skin);
  box(g, x - 3.8 * z, y + 3.4 * z, 7.6 * z, Math.max(1, bottom - y - 3.4 * z), who.coat, [2.4 * z, 2.4 * z, 0, 0]);
  drawHead(g, x, y, z, who, front);
}
function drawPerson(g, x, y, who, walk, size = 1, left = false) {
  if (left) { g.save(); g.translate(2 * x, 0); g.scale(-1, 1); drawPerson(g, x, y, who, walk, size); g.restore(); return; }
  const z = who.tall * size, swing = Math.sin(walk * Math.PI), bob = Math.abs(Math.cos(walk * Math.PI)) * 0.8;
  const limb = (x1, y1, x2, y2, x3, y3, w, f) => { g.strokeStyle = f; g.lineWidth = w * z; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + x1 * z, y - (y1 + bob) * z); g.lineTo(x + x2 * z, y - (y2 + bob) * z); g.lineTo(x + x3 * z, y - y3 * z); g.stroke(); };
  limb(0, 11, -swing * 2.2 + 0.8, 6, -swing * 4.2, 1 + Math.max(0, swing) * 1.5, 2.6, who.legs);
  limb(0, 11, swing * 2.2 + 0.8, 6, swing * 4.2, 1 + Math.max(0, -swing) * 1.5, 2.6, who.legs);
  limb(0, 18.5, swing * 2 - 0.6, 14.5, swing * 4 + 0.6, 11.5, 1.9, who.skin);
  if (who.bag) box(g, x - 5.6 * z, y - (19 + bob) * z, 4.2 * z, 7.5 * z, who.bag, 1.6 * z);
  box(g, x - 3.1 * z, y - (20 + bob) * z, 6.2 * z, (who.long ? 12 : 10) * z, who.coat, 2.6 * z);
  limb(0, 18.5, -swing * 2 - 0.6, 14.5, -swing * 4 + 0.6, 11.5, 2.1, who.coat);
  drawHead(g, x + 0.2 * z, y - (23.4 + bob) * z, z, who);
}
// Riders getting off: each shows up in a doorway, steps down to the sidewalk, and walks off past the front of the bus.
// since: seconds since the bus pulled in, below zero before that. Doors open in 1.5 seconds and close behind the last rider.
const OFF = [{ at: 1.5, door: 0 }, { at: 4.5, door: 0 }, { at: 7.5, door: 0 }], SHUT = 11;
const doorsAt = since => Math.max(0, Math.min(1, since / 1.5, (SHUT + 1.5 - since) / 1.5));
const board = 1.8;                                                             // seconds from the sidewalk to inside
function drawWaiting(g, door, road, since, t) {                                // door: where the front door will be
  WAITING.forEach((who, i) => {
    const b = since - who.on; if (b > board) return;
    const go = Math.max(0, Math.min(1, b / (board - 0.5))), up = go * go * (3 - 2 * go), look = Math.sin(t / 5 + i * 2) > -0.6;
    g.globalAlpha = Math.max(0, Math.min(1, (board - b) / 0.5));
    const x = door + who.from * (1 - up) , y = road + 14 - up * 18, shift = 0.07 + 0.04 * Math.sin(t / 2 + i);      // shifting from foot to foot
    drawPerson(g, x, y, who, b > 0 ? up * 2 : shift, 1 - up * 0.06, b <= 0 && look);
    if (who.phone && b <= 0 && !look) box(g, x + 4.6, y - 14.5, 2.2, 3.6, '#eaf4ff', 0.6);
    g.globalAlpha = 1;
  });
}
function drawRiders(g, x, len, road, since) {
  OFF.forEach(({ at, door }, i) => {
    const t = since - at; if (t < 0) return;
    const down = Math.max(0, Math.min(1, (t - 0.9) / 1)), ease = down * down * (3 - 2 * down), gone = Math.max(0, t - 1.6) * 7;
    g.globalAlpha = Math.min(1, t / 0.6);
    drawPerson(g, x + len * DOORS[door] + ease * 2 + gone, road - 5 + ease * 18, PEOPLE[i], down < 1 && !gone ? ease : 1 + gone / 8.5, 0.94 + ease * 0.06);
    g.globalAlpha = 1;
  });
}
// Every car is this tall beside the bus or at the cross street's stop line, so no street's traffic looks bigger than the other's.
const CAR_TALL = 21;
// Cross traffic waits this far back, so cars passing on the bus's street never drive over it.
const STOP_BACK = 20;
// the cross street runs away from the viewer. cars: [{ d, people, paint }], d: places back from the stop line, below zero while crossing
function drawCross(g, x, road, cars, front) {
  if (!front) { g.fillStyle = C.street; g.beginPath(); g.moveTo(x - 25, road); g.lineTo(x - 8, road - 66); g.lineTo(x + 8, road - 66); g.lineTo(x + 25, road); g.fill(); }
  for (const { d, people, paint } of [...cars].sort((a, b) => b.d - a.d)) {
    if (d < 0 !== front) continue;
    const z = CAR_TALL / 24 * (d >= 0 ? 1 / (1 + 0.25 * d) : 1 - 0.08 * d), y = road - STOP_BACK - (d >= 0 ? 70 * (1 - 1 / (1 + 0.25 * d)) : 72 * d);
    box(g, x - 11.4 * z, y - 25.4 * z, 22.8 * z, 14 * z, C.street, 5 * z); box(g, x - 14.4 * z, y - 15.4 * z, 28.8 * z, 13.8 * z, C.street, 4 * z);      // a dark edge, so cars that overlap stay separate
    for (const i of [-1, 1]) box(g, x + i * 9 * z - 2.5 * z, y - 5 * z, 5 * z, 5 * z, C.ink, 1);
    box(g, x - 10 * z, y - 24 * z, 20 * z, 14 * z, paint, 4 * z); box(g, x - 8.8 * z, y - 23 * z, 17.6 * z, 10 * z, C.window, 2.4 * z);
    people.forEach((who, i) => drawSeated(g, x + (i ? -4.2 : 4.2) * z, y - 18.2 * z, z * 0.98, who, y - 13 * z, true));
    box(g, x - 13 * z, y - 14 * z, 26 * z, 11 * z, paint, 3 * z); box(g, x - 13 * z, y - 14 * z, 26 * z, 1, '#7d868e');
    for (const i of [-1, 1]) dot(g, x + i * 9 * z, y - 8.5 * z, 2 * z, '#fff3c4');
    box(g, x - 4.5 * z, y - 9.5 * z, 9 * z, 2.4 * z, '#59616a', z);
  }
}
// Cross traffic as the model has it, in one direction: SIDE cars an hour, so about 3 wait at the red. One leaves every 2 seconds
// once it's green, then only the cars still arriving come through. 1.5 people a car: one, then two, and so on.
const RED = CYCLE - T.cross, aboard = (k, from = 0) => Array.from({ length: 1 + k % 2 }, (_, i) => CROWD[(from + k * 3 + i * 5) % CROWD.length]);
const PAINT = ['#aeb6bd', '#c2b49b', '#93a6b3', '#bd9a90', '#a3b39d'];                 // quiet colors, so the bus still stands out
function crossCars(t, go, green = T.cross) {                                   // go: when the cross street's green starts; green: how long it lasts
  const every = 3600 / SIDE, out = []; let last = -Infinity, ahead = 0;
  for (let k = 0; k < 12; k++) {
    const here = 4 - RED + k * every;                                          // the first pulled up just after the last green
    let leaves = Math.max(here, go, last + 1 / CAR.sat); if (leaves > go + green) leaves = Infinity;
    const d = t > leaves ? -(t - leaves) / 3 : ahead + Math.max(0, here - t) * 0.8;
    if (d > -1 && here - t < 6) out.push({ d, people: aboard(k), paint: PAINT[k % PAINT.length] });
    ahead += 1 - Math.max(0, Math.min(1, (t - leaves) * CAR.sat)); last = leaves;
  }
  return out;
}
// a car from the side, its nose at x and its wheels on y
function drawCar(g, x, y, people, paint) {
  g.save(); g.translate(x, y); g.scale(CAR_TALL / 18, CAR_TALL / 18); x = y = 0;
  box(g, x - 24.3, y - 19.3, 19.6, 13, C.street, 5); box(g, x - 31.3, y - 11.3, 32.6, 10.6, C.street, 4);
  box(g, x - 23.5, y - 18, 18, 11, paint, 4); box(g, x - 22, y - 17, 15, 9, C.window, 2.4);
  people.forEach((who, i) => drawSeated(g, x - 11 - 7 * i, y - 12.5, 0.88, who, y - 8));
  box(g, x - 30, y - 9.5, 30, 7.5, paint, 3); dot(g, x - 1.5, y - 7, 1.5, '#fff3c4'); box(g, x - 30, y - 8, 1.5, 2.5, C.red, 0.5); box(g, x - 18, y - 7.8, 3, 0.9, '#59616a', 0.4);
  for (const a of [7, 23]) { dot(g, x - a, y - 2.5, 3, C.ink); dot(g, x - a, y - 2.5, 1.2, '#8d959d'); }
  g.restore();
}
// Traffic going the bus's way, as the model has it: 1,580 cars an hour over 3 lanes, of which two are drawn: the bus's own (lane 0) and the
// next one over. Each car drives up at speed v (pixels a second), queues if it's red, and leaves in turn. Returns noses, from the stop line.
const PITCH = 39;
// plan: when it stops being worth going (shut), the next green (back), when the bus came (bus), and, if it's stuck, when it leaves (off)
const topPlan = held => held ? { shut: 2, back: BACK + LATE, bus: 0, from: FROM } : { shut: 2 - LATE, back: BACK, bus: 0, off: WAIT, from: FROM, merge: true };
function mainCars(t, { shut, back, bus, off, from, merge }, v, len) {
  const every = CAR.mainLanes / CAR.mainFlow, out = [], taken = [];
  // merge: the bus is stopped past the stoplight, so cars in its lane move over, zipping into the gaps between cars in the next lane
  const apart = 41 / v, gap = 1.1 + PITCH / v, late = off === undefined ? 0 : off - back + 1 + (len + 6) / v, zip = merge ? ((0.5 - late / gap) % 1 + 1) % 1 * gap : 0;
  // when a car from the bus's lane can pass the line: not sooner than `at`, and clear of every car in the next lane
  const slot = at => { if (merge) for (const p of taken) if (Math.abs(at - p) < apart) at = p + apart; return at; };
  for (const lane of [1, 0]) {
    let q = 0, free = -Infinity;
    for (let k = 0; k < 12; k++) {
      const a = from - (lane ? 4 : 2.5) + k * every; if (!lane && Math.abs(a - bus) < 2.5) continue;      // that one is the bus
      const behind = !lane && off !== undefined && a > bus;
      let x;
      if (a < shut && !behind) x = v * (t - a);
      else if (a < back) {
        const stop = 5 + q * PITCH + (behind ? len + 6 : 0), lag = (behind ? 2 : 1) + stop / v; let go = (behind ? off : back) + 1 + q * 1.1 + (lane ? 0 : zip);
        if (!lane) go = slot(Math.max(go + lag, free + apart)) - lag;
        const b = v * 1.2, u = v * (t - a) + stop, m = t - go;
        x = -stop + (m > 0 ? v * (behind ? (m < 4 ? m * m / 8 : m - 2) : m < 2 ? m * m / 4 : m - 1) : u < -b ? u : u < b ? -((b - u) ** 2) / (4 * b) : 0);
        free = go + lag; if (lane) taken.push(free); q++;
      } else { let at = Math.max(a, free + 2); if (lane) taken.push(at); else at = slot(at);
        free = at; x = v * (t - at); }
      out.push({ x, lane: lane || (merge ? Math.max(0, Math.min(1, x / len * 1.2)) : 0), people: aboard(k + lane, 4 + lane * 3), paint: PAINT[(k * 2 + lane) % PAINT.length] });      // pulls out around the bus's stop
    }
  }
  return out;
}
// cars: cross traffic. along(v, len): cars going the bus's way. since: seconds since the bus reached its stop.
// The bus's nine riders. The first three get off at the stop past the stoplight.
const ABOARD = [...PEOPLE, ...CROWD.slice(0, RIDERS - OFF.length)].map((who, seat) => ({ who, seat }));
function drawStreet(cv, { on, nose, riders, big, color, sub, note, noteColor, cars, along, since, t, near }) {
  const g = cv.getContext('2d'), w = cv.clientWidth, len = Math.min(190, w * 0.3), line = w * (near ? 0.62 : 0.5), road = TALL - 22;
  const px = line + 6, street = px + 34, stopAt = w - 13;
  box(g, 0, 0, w, TALL, C.sky); box(g, 0, road - 10, w, 32, C.street); box(g, -9, road + 6, street - 24, 30, C.walk, 9); box(g, street + 33, road + 6, w, 30, C.walk, 9);
  g.textBaseline = 'alphabetic';
  drawCross(g, street, road, cars, false);                               // the street and its waiting cars are behind the bus
  box(g, px - 2, 50, 4, road - 60, '#59616a'); box(g, line, road - 10, 4, 16, on === 'green' ? C.green : on === 'yellow' ? C.amber : C.red);
  box(g, px - 12, 3, 24, 60, C.ink, 6);
  [['red', C.red], ['yellow', C.amber], ['green', C.green]].forEach(([n, f], i) => dot(g, px, 14 + 19 * i, 8, n === on ? f : C.off));
  const v = near ? w * 0.13 : (stopAt - line + 5) / FAR, x = line - 5 + nose * v - len;
  for (const c of along(v, len).sort((a, b) => b.lane - a.lane)) if (line + c.x > 0 && line + c.x < w + 36) drawCar(g, line + c.x, road + 4 - 11 * c.lane, c.people, c.paint);
  drawBus(g, x, len, road, riders, near ? Math.max(0, Math.min(1, since / 1.5, (NEAR.dwell - since) / 1.5)) : doorsAt(since));
  drawCross(g, street, road, cars, true);                                // a car crossing is in front of it
  if (near) drawBoarding(g, line - 5 - len + len * DOORS[1], road, since, t);
  else { drawWaiting(g, stopAt - len + len * DOORS[1], road, since, t); drawRiders(g, stopAt - len, len, road, since); }
  const sign = near ? line - 12 : w - 9;
  box(g, sign, 50, 3, road - 36, '#9aa3ab'); box(g, sign - 60, 46, 64, 16, C.text, 3);
  g.fillStyle = C.ink; g.font = '600 11px "IBM Plex Sans", sans-serif'; g.textAlign = 'center'; g.fillText('BUS STOP', sign - 28, 58); g.textAlign = 'left';
  const words = (big || '').split('\n'), room = line - 26; let size = 30;      // shrink the words to clear the stoplight
  do g.font = `600 ${size}px "IBM Plex Sans", sans-serif`; while (Math.max(...(words[1] ? ['Stoplight', 'changes'] : words).map(s => g.measureText(s).width)) > room && size-- > 16);
  g.fillStyle = color; words.forEach((s, i) => g.fillText(s, 14, (words[1] ? 28 : 34) + i * 27));
  g.fillStyle = C.text; g.font = '600 15px "IBM Plex Sans", sans-serif';
  if (sub) g.fillText(sub, 14, 56);
  if (note) { if (w < 330) g.font = '600 13px "IBM Plex Sans", sans-serif'; note.forEach((s, i) => { g.fillStyle = i ? noteColor : C.text; g.fillText(s, px + 18, 18 + 18 * i); }); }
}
function drawRow(cv, held, t) {
  const n = Math.max(0, Math.min(WAIT, Math.round(t))), early = t < 0.5, there = arrives(held);
  const since = t - there;
  drawStreet(cv, { on: lampAt(t, held), nose: noseAt(t, held), riders: [...ABOARD.filter((_, i) => !(since >= OFF[i]?.at)), ...WAITING.map((who, i) => ({ who, seat: RIDERS + i })).filter(r => since >= r.who.on + board)], since, t,
    cars: crossCars(t, held ? LATE : 0), along: (v, len) => mainCars(t, topPlan(held), v, len),
    big: early ? (held ? 'Stoplight\nwaits' : 'Stoplight\nchanges') : `${held ? 0 : n} sec`,
    color: early ? C.text : held ? C.green : C.red, sub: early ? '' : 'lost per rider', note: !early && (held ? since < LEAVE + 1 ? ['Cross traffic', `waits ${LATE} sec more`] : ['Bus is already', 'on its way'] : since < 0 ? ['Bus just missed', 'the green'] : ['Same stop,', `${WAIT} sec later`]), noteColor: since < (held ? LEAVE + 1 : 0) ? C.text : held ? C.green : C.red });
}
// ---------- a bus stop just before the stoplight: the red as it is, and ended early ----------
// t: seconds after the last rider is on. The bus pulled up during the green, which ended while people were
// boarding. The scene opens near the end of boarding, so the point comes within a few seconds.
const NEAR = { dwell: 33, red: -25, from: -6 };
for (const k of ['usual', 'sooner']) NEAR[k] = Math.round(Model.nearSide(T.main - NEAR.red - NEAR.dwell, NEAR.dwell, { hold: 0, early: k === 'sooner' }));
const BOARDERS = [{ ...WAITING[1], on: NEAR.dwell - 5.8 }, { ...WAITING[0], on: NEAR.dwell - 4.8 }, { skin: '#8d5a3b', hair: '#1c1512', coat: '#ff8fb1', legs: '#8fb7e8', tall: 0.98, bag: '#ffd166', on: NEAR.dwell - 3.2, run: true }];      // the last one is running late
function drawBoarding(g, door, road, since, t) {
  for (const who of BOARDERS) {
    const b = since - who.on; if (b > board) continue;
    const go = Math.max(0, Math.min(1, b / (board - 0.5))), up = go * go * (3 - 2 * go), left = who.run ? Math.max(0, -b) * 22 : 0;
    g.globalAlpha = Math.max(0, Math.min(1, (board - b) / 0.5));
    drawPerson(g, door + (who.run ? -2 : who.from) * (1 - up) - left, road + 14 - up * 18, who, b > 0 ? up * 2 : who.run ? left / 10 : 0.07 + 0.04 * Math.sin(t / 2), 1 - up * 0.06, !who.run && b <= 0 && since < -2);
    g.globalAlpha = 1;
  }
}
const lampNear = (t, back) => t < NEAR.red || t >= back ? 'green' : t < NEAR.red + T.yellow ? 'yellow' : 'red';
function drawNear(cv, early, t) {
  const back = early ? NEAR.sooner : NEAR.usual, came = -NEAR.dwell, since = t + NEAR.dwell, s = since + 3, n = Math.max(0, Math.min(back, Math.round(t)));
  const nose = since < -6 ? s - 3 : since < 0 ? -(since ** 2) / 12 : t < back ? 0 : t < back + 4 ? (t - back) ** 2 / 8 : t - back - 2;
  const go = NEAR.red + T.clear, green = T.cross - (early ? NEAR.usual - NEAR.sooner : 0);
  drawStreet(cv, { near: true, on: lampNear(t, back), nose, riders: [...ABOARD, ...BOARDERS.map((who, i) => ({ who, seat: RIDERS + i })).filter(r => since >= r.who.on + board)], since, t,
    cars: crossCars(t - go, 0, green), along: (v, len) => mainCars(t, { shut: NEAR.red + 2, back, bus: came, off: back, from: came - 3 }, v, len),
    big: t < 0 ? 'Riders\nboard' : `${n} sec`, color: t < 0 ? C.text : early && t >= back ? C.amber : C.red, sub: t < 0 ? '' : 'lost per rider',
    note: early && t >= back - T.clear ? ['Red ends', `${NEAR.usual - NEAR.sooner} sec sooner`] : t >= back ? ['Red ends', 'on schedule'] : ['Stoplight', 'turned red'], noteColor: early && t >= back - T.clear ? C.green : C.text });
}

// ---------- playing a pair of pictures: one clock, its own pause button, and it rests off screen ----------
const pairs = [];
function pair({ box: el, button, from, to, stillAt, draw }) {
  const bar = document.createElement('div'); bar.className = 'playbar'; bar.hidden = still; bar.setAttribute('aria-hidden', 'true'); bar.append(document.createElement('i')); $(el).append(bar);
  const p = { at: still ? stillAt : from, rest: 0, paused: false, seen: false,
    draw: () => { draw(p.at); bar.firstChild.style.transform = `scaleX(${Math.min(1, (p.at - from) / (to - from))})`; } };      // how far through the loop
  p.tick = real => {
    if (!p.seen || p.paused || still) return;
    if (p.rest > 0) { p.rest -= real; if (p.rest <= 0) p.at = from; } else { p.at += real * SPEED; if (p.at >= to) p.rest = 0.6; }      // one speed from start to end
    p.draw();
  };
  $(button).onclick = () => { p.paused = !p.paused; $(button).classList.toggle('paused', p.paused); $(button).setAttribute('aria-label', p.paused ? 'Play' : 'Pause'); };
  $(button).hidden = still;
  new IntersectionObserver(e => { p.seen = e[e.length - 1].isIntersecting; }).observe($(el));
  pairs.push(p);
}
pair({ box: '#scenes', button: '#pause', from: FROM, to: TO, stillAt: WAIT - 0.1, draw: t => { drawRow($('#ignores'), false, t); drawRow($('#waits'), true, still ? 14 : t); } });
pair({ box: '#near', button: '#pause2', from: NEAR.from, to: NEAR.usual + 9, stillAt: NEAR.sooner + 3, draw: t => { drawNear($('#usual'), false, t); drawNear($('#sooner'), true, t); } });
let prev = 0;
function frame(now) {
  const real = Math.min(0.05, (now - prev) / 1000); prev = now;
  for (const p of pairs) p.tick(real);
  requestAnimationFrame(frame);
}

// ---------- how many riders make it worth it ----------
function drawEven() {                                                         // a bar for each number of riders, against what drivers lose
  const r = Model.rule(2, SIDE), w = $('#even').clientWidth, L = 68, top = 30, row = 27, most = 9, h = top + most * row + 4;
  const X = s => L + s / (most * r.saved) * (w - L - 62), at = X(r.lost), n = Math.ceil(r.even), lose = `Cross-street drivers lose ${Math.round(r.lost)} sec`;
  const text = (x, y, t, c = '', end = 'start') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${end}">${t}</text>`;
  let bars = '';
  for (let k = 1; k <= most; k++) {
    const y = top + (k - 1) * row + 4, x = X(k * r.saved), ok = k >= n;
    bars += text(L - 8, y + 14, k === 1 ? '1 rider' : `${k} riders`, '', 'end') + `<path d="M${L} ${y}H${x - 4}q4 0 4 4v10q0 4 -4 4H${L}Z" fill="${ok ? '#2d7dd2' : '#8d959d'}"/>`
      + text(Math.max(x, k < n ? at : 0) + 8, y + 14, `${Math.round(k * r.saved)} sec` + (k === n - 1 ? ': not worth it' : k === n ? ': worth it' : ''), k === n ? 'name' : '');
  }
  $('#even').innerHTML = `<svg height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${bars}<line x1="${at}" x2="${at}" y1="${top - 8}" y2="${h}" class="mark"/>${text(Math.min(at - 4, w - 218), 14, lose, 'name')}</svg>`;
  $('#even').setAttribute('aria-label', `A bar chart of the time bus riders save, added up, for 1 to ${most} riders. Each rider saves about ${Math.round(r.saved)} seconds. ${lose}. From ${n} riders up, riders save more than drivers lose.`);
}

$('#next').onclick = () => track('speeds_clicked');
document.querySelectorAll('[data-tool]').forEach(a => { a.onclick = () => track('tool_clicked', { tool: a.dataset.tool }); });

// ---------- what it does to drivers: the page's usual setup, whatever the visitor has set ----------
{
  const r = Model.rule(2, SIDE);
  for (const c of [SIDE, 350]) $('#cars' + c).textContent = Math.round(c * RED / 3600);
  $('#need350').textContent = Math.ceil(Model.rule(2, 350).even);
  for (const c of [350, 500]) $('#even' + c).textContent = Math.ceil(Model.rule(2, c).even);
  $('#dMain').textContent = span(-r.main);
  $('#dCross').textContent = Math.round(r.cross / (2 * SIDE / 3600 * CYCLE * CAR.people));      // shared among everyone who crosses in one cycle
  $('#need').textContent = Math.ceil(r.even);
}

// ---------- a year ----------
{
  const y = Model.year(Model.corridor(SIDE, Model.YEAR.near)), near = (n, m) => (Math.round(n / m) * m).toLocaleString('en-US');
  const mil = n => (n / 1e6).toFixed(0);
  $('#hours').textContent = `${near(y.hours[0], 10000)}–${near(y.hours[1], 10000)} hours`;
  $('#dollars').textContent = `That’s $${mil(y.dollars[0])}–${mil(y.dollars[1])} million of their time, on one bus route.`;
  $('#back').textContent = `If every stoplight on El Camino waited for the bus, riders could get back ${near(y.back[0], 10000)}–${near(y.back[1], 10000)} of those hours.`;
  const trips = y.riders.map(f => near(f * Model.YEAR.riders, 100));
  const less = (mins, i) => Math.round(mins * (1 - y.cut[i])), week = Math.round((40 - less(40, 1)) * 10 / 5) * 5;      // ten rides a week
  $('#ride40').textContent = less(40, 1); $('#ride40low').textContent = less(40, 0);
  $('#every15').textContent = less(15, 1); $('#every15low').textContent = less(15, 0);
  $('#week').textContent = week === 60 ? 'an hour' : `${week} minutes`;
  $('#cut').textContent = `${Math.round(y.cut[1] * 100)}%`; $('#grow').textContent = `${Math.round(y.riders[1] * 100)}%`;
  $('#miles').textContent = `Faster trips could also bring ${trips[0]}–${trips[1]} more riders a day, and take roughly ${near(y.miles[0], 10000)}–${near(y.miles[1], 10000)} miles of driving off the road each year.`;
}

function layout() { size($('#ignores'), TALL); size($('#waits'), TALL); size($('#usual'), TALL); size($('#sooner'), TALL); for (const p of pairs) p.draw(); drawEven(); }
$('#side').textContent = Math.round(2 * SIDE / 3600 * (CYCLE - T.cross) * CAR.people);
$('#waits').setAttribute('aria-label', 'The same bus. The stoplight stays green and the bus drives through to its stop, where riders get off and a parent and child get on. Cross traffic waits 4 seconds longer.');
$('#usual').setAttribute('aria-label', `A bus stop just before a stoplight. People board during the green, and the stoplight turns red. The bus waits ${secs(NEAR.usual)}.`);
$('#sooner').setAttribute('aria-label', `The same bus. The red ends ${NEAR.usual - NEAR.sooner} seconds sooner, so the bus waits ${secs(NEAR.sooner)}.`);
$('#ignores').setAttribute('aria-label', `A bus with ${RIDERS} people. The bus just misses the green, and they wait ${secs(WAIT)}. A parent and child at the next stop wait that much longer too.`);
layout();
{ let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; layout(); } }); }
document.fonts.ready.then(layout);
requestAnimationFrame(t => { prev = t; frame(t); });
}
