import {viewerTarget} from '../tools/e2e-site/viewer-rules.mjs';
// Fence Lab math: checked against hand calculations from ASCE 7-16 and the USDA Wood Handbook.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia ||= () => ({ matches: false });
const { windLoad, windAdvice, spoilPile, lifeEstimate, digNumbers, postLimit, failGust, WPOSTS } = await import('../public/showroom/lab.mjs');
const solid = { eps: () => 1, bay: 8 }, chain = { eps: () => .15, bay: 10 };
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} not within ${tol} of ${b}`);

test('wind: 6 ft solid privacy, 90 mph, suburban yard', () => {
  const r = windLoad({ V: 90, h: 6, exposure: 'B', style: solid });
  near(r.q, 0.00256 * 0.57 * 0.85 * 8100, 1e-9);           // 10.05 psf
  near(r.p, r.q * 0.85 * 1.3, 1e-9);
  near(r.perPost, 533, 1);                                   // lb on one 8 ft section
  near(r.moment, r.perPost * 0.55 * 6, 1e-9);
});
test('wind: a fence 70% solid or more is a wall with the ASCE 7 allowance 1 - (1 - e)^1.5', () => {
  const r = windLoad({ V: 90, h: 6, exposure: 'B', style: { eps: () => .74, bay: 8 } });
  assert.equal(r.open, false);
  near(r.red, 1 - Math.pow(0.26, 1.5), 1e-12);
  near(r.p, r.q * 0.85 * 1.3 * r.red, 1e-9);
  near(r.moment, r.perPost * 0.55 * 6, 1e-9);
});
test('wind: a fence under 70% solid is an open framework (ASCE 7 Fig. 29.4-1), force on the solid area', () => {
  const flat = windLoad({ V: 90, h: 6, exposure: 'B', style: { eps: () => .2, bay: 6 } });
  assert.equal(flat.open, true);
  near(flat.p, flat.q * 0.85 * 1.8 * .2, 1e-9);              // flat-sided, 10 to 29% solid
  near(flat.moment, flat.perPost * 0.5 * 6, 1e-9);           // acts at mid-height
  const round = windLoad({ V: 90, h: 6, exposure: 'B', style: { ...chain, members: 'round' } });
  near(round.p, round.q * 0.85 * 1.3 * .15, 1e-9);           // small round parts: wire and pipe
  const mid = windLoad({ V: 90, h: 6, exposure: 'B', style: { eps: () => .5, bay: 8 } });
  near(mid.p, mid.q * 0.85 * 1.6 * .5, 1e-9);                // 30 to 70% solid
  assert.ok(round.perFt < windLoad({ V: 90, h: 6, exposure: 'B', style: solid }).perFt / 4);
  // the two methods agree where they meet, at 70% solid
  const lo = windLoad({ V: 90, h: 6, exposure: 'B', style: { eps: () => .699, bay: 8 } }), hi = windLoad({ V: 90, h: 6, exposure: 'B', style: { eps: () => .7, bay: 8 } });
  assert.ok(Math.abs(lo.p / hi.p - 1) < .05, `${lo.p} vs ${hi.p}`);
});
test('wind: a typical 4×4 two feet deep gives in the ground first; steel driven 4 ft holds until the pipe bends', () => {
  const arm = .55 * 6, store = postLimit(WPOSTS.store, arm), gfs = postLimit(WPOSTS.gfs, arm);
  assert.equal(store.mode, 'tips'); assert.equal(gfs.mode, 'bends');
  near(store.lb, 320, 15);                                   // Broms, 10 in footing 2 ft deep, 1,500 psf ground
  near(gfs.lb, 556, 15);                                     // 2⅜ in SS20 (0.095 in wall) at 50 ksi, plastic section
  near(WPOSTS.gfs.breakLbFt, 50000 * 0.494 / 12, 5);         // SS20: Z = (D³ − d³) / 6 = 0.494 in³
  // check the ground balance by hand at the tipping load: P (e + 1.5b + f/2) = 2.25 su b g²
  { const b = 10 / 12, P = store.lb, f = P / (9 * 1500 * b), g = 2 - 1.5 * b - f; near(P * (arm + 1.5 * b + f / 2), 2.25 * 1500 * b * g * g, 1); }
  // the same post with half its wood gone at the soil line snaps before it tips, in a much lighter wind
  const rot = postLimit(WPOSTS.rot, arm); assert.equal(rot.mode, 'snaps'); assert.ok(rot.lb < store.lb * .75, String(rot.lb));
  near(WPOSTS.rot.breakLbFt / WPOSTS.store.breakLbFt, Math.SQRT1_2 ** 3, 1e-12);
  { const v = failGust({ h: 6, exposure: 'B', style: solid }, WPOSTS.rot).V; assert.ok(v > 50 && v < 62, String(v)); }   // about a severe-thunderstorm gust
  // 6 ft solid privacy among houses: the typical post goes over in a derecho, the steel post stands
  const o = { h: 6, exposure: 'B', style: solid }, s = failGust(o, WPOSTS.store), g = failGust(o, WPOSTS.gfs);
  assert.ok(s.V > 62 && s.V < 78, String(s.V)); assert.ok(g.V > 88 && g.V < 96, String(g.V));
  // the push at the failing gust is the limit
  near(windLoad({ ...o, V: g.V }).perPost, g.lb, .5);
  // open country pushes harder, so both go sooner; a deeper, stronger post never goes first
  for (const exposure of ['B', 'C']) for (const h of [4, 6, 8]) assert.ok(failGust({ h, exposure, style: solid }, WPOSTS.gfs).V > failGust({ h, exposure, style: solid }, WPOSTS.store).V);
});
test('wind: open field (Exposure C) pushes 0.85/0.57 times harder', () => {
  const b = windLoad({ V: 70, h: 6, exposure: 'B', style: solid }), c = windLoad({ V: 70, h: 6, exposure: 'C', style: solid });
  near(c.p / b.p, 0.85 / 0.57, 1e-9);
});
test('lifespan never leaves the published range', () => {
  const m = { id: 'wrc', wood: true, range: [15, 30] };
  for (const on of [new Set(), new Set(['seal', 'steel', 'clear']), new Set(['sprink', 'damp', 'trim'])]) {
    const { years } = lifeEstimate(m, on); assert.ok(years >= 15 && years <= 30, String(years));
  }
});
test('vinyl: a 5 in post at .150 wall is about 10% stiffer than at .135', async () => {
  const { tube } = await import('../public/showroom/lab.mjs');
  const a = tube(5, .150), b = tube(5, .135);
  near(a.A, 25 - 4.7 * 4.7, 1e-9);
  near(a.I / b.I, 1.101, 0.001);
});

test('no-dig: dirt and concrete from a dug 150 ft fence (10 in × 36 in holes, posts every 8 ft)', () => {
  const n = digNumbers(150);
  assert.equal(n.posts, 20);                                   // ceil(150/8) + 1
  near(n.hole, Math.PI * (5 / 12) ** 2 * 3, 1e-9);             // 1.636 cu ft a hole
  // GFS fills the hole three-quarters with concrete (27 in) and tamps dirt over it (the top 9 in)
  near(n.capIn, 9, 1e-9);
  near(n.backFt3, Math.PI * (5 / 12) ** 2 * .75 - (3.5 / 12) ** 2 * .75, 1e-9);   // 0.345 cu ft a hole goes back in
  near(n.dirtFt3, (1.6362 - 0.3453) * 20, 0.01);              // 25.8 cu ft left over, measured in the ground
  near(n.looseYd3, 25.82 * 1.3 / 27, 0.01);                   // 1.24 cu yd once dug
  near(n.lb, 25.82 * 110, 2);                                 // about 2,840 lb
  near(n.concFt3, Math.PI * (5 / 12) ** 2 * 2.25 - (3.5 / 12) ** 2 * (23 / 12), 1e-9);   // 1.064 cu ft: 27 in of hole less 23 in of post
  // GFS crew count is independent of the ideal cylinder above. The last
  // 6 ft bay still needs its end post. No gates or corners in this example.
  assert.equal(n.bags, 20 * 2);
  assert.equal(n.concLb, 40 * 60);
  assert.equal(n.mixFt3, 18);
  assert.equal((n.hole * n.posts).toFixed(1), '32.7');
  assert.equal((n.backFt3 * n.posts).toFixed(1), '6.9');
  assert.equal(n.looseYd3.toFixed(2), '1.24');
  assert.equal(Math.ceil(n.barrows), 6);
  const {radius, height} = spoilPile(n.looseFt3);
  near(Math.PI * radius ** 2 * height / 3, n.looseFt3, 1e-9);
  near(Math.atan(height / radius) * 180 / Math.PI, 35, .02);
});

test('our build vs prefab: the store fence leans as its posts rot and goes down; nothing here moves the GFS fence', async () => {
  const B = await import('../public/showroom/build-plan.mjs');
  assert.equal(B.YEARS, 25);
  for (const set of Object.values(B.SETS)) {
    assert.equal(B.lean(set, 5), 0);                                     // sound for the first years
    let last = 0; for (let y = 0; y <= 25; y += .05) { const a = B.lean(set, y); assert.ok(a >= last - 1e-9, `lean goes back at ${y}`); last = a; }
    assert.ok(B.lean(set, B.FALL_AT[set.id] - .01) < 12, 'still up, leaning, the day before');
    assert.equal(B.fallen(set, B.FALL_AT[set.id] - .01), false); assert.equal(B.fallen(set, B.FALL_AT[set.id] + .3), true);
    assert.equal(B.snapped(set, B.FALL_AT[set.id] - .01), false); assert.equal(B.snapped(set, B.FALL_AT[set.id]), true);   // it breaks all at once
    near(B.lean(set, 25), B.DOWN_DEG, 1e-9);
    assert.ok(B.FALL_AT[set.id] >= 15 && B.FALL_AT[set.id] >= set.decayFrom + 8, 'not before the published 15 year life, nor before the rot is through');
  }
  assert.ok(B.FALL_AT.dirt < B.FALL_AT.concrete);
  assert.equal(B.lean(B.VINYL_SET, 25), 0); assert.equal(B.fallen(B.VINYL_SET, 25), false);
});
test('no-dig vs dug: the 3D install day runs in order, with no wait on concrete, and no-dig is done first', async () => {
  const { DUG, ND, DUR } = await import('../public/showroom/dig-plan.mjs');
  const flat = o => Object.values(o).flatMap(v => Array.isArray(v[0]) ? v : [v]);
  for (const w of [...flat(DUG), ...flat(ND)]) assert.ok(w[0] < w[1] && w[0] >= 0 && w[1] <= 1, `window ${w}`);
  const steps = o => ['dig', 'drive', 'exit', 'lower', 'pour', 'tamp', 'box', 'rails', 'pickets', 'clean'].filter(k => o[k]).flatMap(k => Array.isArray(o[k][0]) ? o[k] : [o[k]]);
  for (const o of [DUG, ND]) { const s = steps(o).sort((a, b) => a[0] - b[0]); for (let i = 1; i < s.length; i++) assert.ok(s[i][0] >= s[i - 1][1] - 1e-9 || s[i - 1] === o.lower?.[0], `steps overlap: ${s[i - 1]} / ${s[i]}`); }
  assert.equal(DUG.cure, undefined, 'GFS does not wait on concrete: the fence goes on the same day');
  assert.ok(DUG.rails[0] >= DUG.tamp[1][1], 'rails go on once both posts are set and tamped');
  assert.ok(ND.pickets[1] < DUG.pickets[1], 'the no-dig fence is done first');
  assert.ok(DUR >= 15000 && DUR <= 40000);
});
test('Fence Lab loads its engine and surfaces from the shared viewer', async () => {
  const {readFileSync, existsSync} = await import('node:fs');
  const lab = readFileSync(new URL('../public/showroom/lab3d.mjs', import.meta.url), 'utf8');
  for (const file of ['fence-engine.mjs', 'real-surfaces.mjs', 'vendor/three.module.js']) {
    assert.ok(lab.includes("from '/x3d/gfs/" + file + "'"), file);
  }
  assert.equal(existsSync(new URL('../public/showroom/vendor/exec', import.meta.url)), false);
});
test('frost: driven steel past the frost line never lifts; footings at or above it do, and creep up each winter', async () => {
  const F = await import('../public/showroom/frost-plan.mjs');
  const [shallow, frostline, steel] = F.POSTS, typical = F.WINTERS[0].reach, hard = F.WINTERS[1].reach;
  for (const pl of F.PLACES) for (const soil of ['clay', 'sand']) for (const reach of [typical, hard]) for (let m = 0; m <= 5; m += .25) for (const w of [1, 5, 10])
    assert.equal(F.lift(steel, m, w, pl.frost, soil, reach).lift, 0, `steel moved: ${pl.id} ${soil} m${m} w${w}`);
  // a typical winter freezes about half the code depth: 18 in in Toledo
  near(typical, .5, 1e-12); near(F.frozenAt(3, 36 * typical).depth, 18, 1e-9);
  // the ground lifts half an inch for each foot that freezes (freezing expansion alone, the least)
  near(F.groundLift(36, 'clay'), 1.5, 1e-12); near(F.groundLift(18, 'clay'), .75, 1e-12);
  // a footing takes none of it until half its length is frozen, all of it once frozen to the bottom
  near(F.grip(12, shallow, 36), 0, 1e-12); near(F.grip(18, shallow, 36), .5, 1e-12); near(F.grip(24, shallow, 36), 1, 1e-12); near(F.grip(36, shallow, 36), 1, 1e-12);
  // Toledo, clay, a typical winter: the 24 in footing lifts 3/8 in, the 36 in one holds
  near(F.lift(shallow, 3, 1, 36, 'clay', typical).lift, .375, 1e-9);
  assert.equal(F.lift(frostline, 3, 1, 36, 'clay', typical).lift, 0);
  // a hard winter reaches the frost line, so a footing that stops right at it lifts with the ground
  near(F.lift(frostline, 3, 1, 36, 'clay', hard).lift, 1.5, 1e-9);
  // Michigan's 42 in frost line: a typical winter freezes 21 in, more than half of a 36 in footing
  assert.ok(F.lift(frostline, 3, 1, 42, 'clay', typical).lift > .1);
  // sand heaves about a fifth as much
  near(F.lift(shallow, 3, 1, 36, 'sand', hard).lift, F.lift(shallow, 3, 1, 36, 'clay', hard).lift * .2, 1e-9);
  // each spring leaves some behind, and the next winter starts from there
  const one = F.lift(shallow, 5, 1, 36, 'clay', hard).lift, two = F.lift(shallow, 0, 2, 36, 'clay', hard).lift;
  assert.ok(one > 0); near(one, two, 1e-9); near(F.lift(shallow, 5, 10, 36, 'clay', hard).lift, one * 10, 1e-9);
  // no jumps from month to month, and the gap under a footing is never negative
  for (let m = 0; m < 5; m += .01) { const a = F.lift(frostline, m, 3, 36, 'clay', hard), b = F.lift(frostline, m + .01, 3, 36, 'clay', hard); assert.ok(Math.abs(a.lift - b.lift) < .1 && a.gap >= 0); }
});

test('gate sag: the numbers behind the Gate sag tool', async () => {
  const G = await import('../public/showroom/gate-plan.mjs');
  const run = (w, brace, post, y) => G.sag(G.gateGeom(w, brace), { brace, post, y });
  // Eurocode 5 slip modulus for a .131 in nail in southern pine (ρm 570 kg/m³): about 1,190 N/mm
  near(G.kSer(.131) / 5.7101, 570 ** 1.5 * 3.3274 ** .8 / 30, 1e-9);
  // GFS's 3 in gate post, 2⅞ in SS20 (.110 wall), is about 1½ times stiffer than a new 4×4, and doesn't creep
  const ratio = G.POSTS.steel.EI / G.POSTS.wood.EI; assert.ok(ratio > 1.4 && ratio < 1.6, ratio);
  // NDS: four toe-nailed .131 nails, 1½ in into wood that dried after it was built, permanent load: about 37 lb
  assert.ok(Math.abs(G.braceHoldLb() - 36.5) < .5, G.braceHoldLb());
  for (const w of [3, 4, 5, 6]) for (const brace of ['none', 'wrong', 'right', 'steel']) for (const post of ['wood', 'steel']) {
    const z = run(w, brace, post, 0);
    // everything is the change since the gate was hung
    for (const k of ['drop', 'frame', 'lean', 'offset', 'liftH', 'liftL']) assert.ok(Math.abs(z[k]) < 1e-9, `${w} ${brace} ${post} day one ${k}=${z[k]}`);
    let prev = -1;
    for (let y = 0; y <= 15; y += .25) { const r = run(w, brace, post, y); assert.ok(r.drop >= prev - 1e-9, 'sag never undoes itself'); prev = r.drop; assert.ok(r.clear > 0, 'never drags'); }
    // the wrong-way brace asks more of its nails than the NDS gives them, for every width here
    assert.ok(z.braceLb > G.braceHoldLb());
  }
  // a welded frame on a driven steel post doesn't move
  for (const w of [3, 6]) assert.ok(run(w, 'steel', 'steel', 15).offset < 1e-3);
  // a right-way wood brace still settles by the opened-up pockets (about 5/16 in), then holds
  const right = run(6, 'right', 'steel', 15); assert.ok(Math.abs(right.drop - G.pocketGrowIn(G.gateGeom(6), 15)) < .02, right.drop);
  // on the same post at 15 years: steel frame < right-way brace < no brace < wrong-way brace (it let go)
  const d = b => run(6, b, 'steel', 15).drop;
  assert.ok(d('steel') < d('right') && d('right') < d('none') && d('none') < d('wrong'), [d('steel'), d('right'), d('none'), d('wrong')].join());
  // wider gates pull harder on the top hinge: about width squared
  const pull = w => run(w, 'right', 'steel', 0).pullLb; assert.ok(pull(6) / pull(4) > 1.8 && pull(6) / pull(4) < 2.4);
  // 4×4s in concrete: the latch post heaves more than the hinge post, so the latch ends up further off than the gate dropped
  const wd = run(4, 'right', 'wood', 15); assert.ok(wd.liftL > wd.liftH && wd.offset > wd.drop);
  // the gate as measured off the 3D model (77 lb for a 4 ft gate with a brace)
  assert.ok(Math.abs(G.gateGeom(4, 'right').weightLb - 77) < 2);
  // the post latch: a 0.71 in rod in a 1.2 in slot has about ¼ in of room. A right-way brace's settling
  // takes the rod past that (it needs adjusting) but not below the slot's lip (it still latches);
  // 4×4s in concrete end up below the lip. Two hinges on the gate.
  assert.ok(Math.abs(G.LATCH.cleanIn - .245) < 1e-9 && Math.abs(G.LATCH.maxIn - .6) < 1e-9);
  const offR = run(4, 'right', 'steel', 15).offset; assert.ok(offR > G.LATCH.cleanIn && offR < G.LATCH.maxIn, offR);
  assert.ok(run(4, 'right', 'wood', 15).offset > G.LATCH.maxIn);
  assert.equal(G.gateGeom(4).hingeYs.length, 2);
});

test('vinyl bend: the beam numbers behind Vinyl walls', async () => {
  const P = await import('../public/showroom/vinyl-plan.mjs');
  const K = P.KINGSTON;
  // the push is split between the rails so it centres at 0.55 of the 6 ft height
  for (const lb of [26, 221, 533]) {
    const L = P.railLoads(lb, K.hIn, K.botY, K.topY);
    near(L[0].lb + L[1].lb, lb, 1e-9); near((L[0].lb * L[0].y + L[1].lb * L[1].y) / lb, .55 * K.hIn, 1e-9);
  }
  // vinyl alone matches the textbook cantilever: a load P at height a bends the top P·a²(3L − a)/(6EI)
  const loads = P.railLoads(533, K.hIn, K.botY, K.topY), EI = P.PVC.E * P.tube(P.BOX_IN, .135).I;
  const exact = loads.reduce((s, { y, lb }) => s + lb * y * y * (3 * K.postTop - y) / (6 * EI), 0);
  const r = P.bends(533);
  assert.ok(Math.abs(r.big.top / exact - 1) < .001, `${r.big.top} vs ${exact}`);
  // what the Lab shows at 90 mph: big-box about 9.3 in, GFS (vinyl over SS20) about 2.4 in; the steel carries about 3/4 at the ground, still under its 50 ksi yield
  near(r.big.top, 9.3, .05); near(r.gfs.top, 2.41, .05);
  assert.ok(r.gfs.steelShare > .72 && r.gfs.steelShare < .77, r.gfs.steelShare); assert.ok(r.gfs.steelPsi < 50000, r.gfs.steelPsi);
  // the slider stops at 90 mph, where the big-box vinyl is still under its yield stress and the SS20 steel under its 50 ksi yield
  assert.ok(r.big.vinylPsi < P.PVC.yieldPsi, r.big.vinylPsi); assert.ok(r.gfs.steelPsi < 50000, r.gfs.steelPsi);
  // the GFS post bends less at every height
  for (let y = 6; y <= K.postTop; y += 6) assert.ok(r.gfs.at(y) < r.big.at(y), `at ${y} in`);
});

test('wind flow: the average flow behind the Wind tool\'s picture', async () => {
  const W = await import('../public/showroom/wind-plan.mjs');
  // Idelchik's perforated-plate loss at 50% open is about 4.0 dynamic heads; actuator-disc momentum lets 1/(1 + ζ/4) through
  const b = W.bleed(.5); near(b.zeta, (1 + .707 * Math.sqrt(.5) - .5) ** 2 / .25, 1e-12); near(b.through, 1 / (1 + b.zeta / 4), 1e-12);
  assert.equal(W.bleed(1).through, 0);
  for (const eps of [1, .91, .74, .24, .19]) for (const exposure of ['B', 'C']) {
    const F = W.flowField({ eps, hFt: 6, exposure });
    // no air is made or lost: the same flow passes every station
    const q0 = F.psi(-4, 4.99);
    for (const x of [-2, 0, .5, 3, 8, 15, 25]) assert.ok(Math.abs(F.psi(x, 4.99) / q0 - 1) < .005, `eps ${eps} ${exposure} at x=${x}: ${F.psi(x, 4.99)} vs ${q0}`);
    // under 30% open the air near the ground behind the fence runs back toward it; above that it doesn't
    const back = F.vel(3, .1)[0];
    if (1 - eps < W.CRITICAL_OPEN - .05) assert.ok(back < 0, `eps ${eps}: u = ${back}`); else if (1 - eps > W.CRITICAL_OPEN) assert.ok(back > 0, `eps ${eps}: u = ${back}`);
    // far downstream the wind comes back
    assert.ok(F.vel(25, .5)[0] > .6 * F.U0(.5), `eps ${eps} recovers`);
    // smoke lines start upwind, and the open ones reach past the fence
    const L = W.streamlines(F);
    assert.equal(L.filter(l => l.kind === 'open').length, 14);
    for (const l of L.filter(l => l.kind === 'open')) assert.ok(l.pts.at(-1)[0] > 13.9, 'open line reaches the end');
    if (eps === 1) assert.ok(L.some(l => l.kind === 'swirl'), 'a solid fence shows the swirl');
  }
  // Perera's far wake: 10 fence heights behind a 50% open fence the slowest air is about 25% down
  const F = W.flowField({ eps: .5, hFt: 6 });
  let worst = 1; for (let z = .05; z < 2; z += .01) worst = Math.min(worst, F.vel(10, z)[0] / F.U0(z));
  assert.ok(worst > .65 && worst < .85, worst);
});

test('the background download covers local Lab imports and every shared import has a proxy rule', async () => {
  const fs = await import('node:fs'), path = await import('node:path');
  const dir = new URL('../public/showroom/', import.meta.url).pathname, pub = path.join(dir, '..');
  const src = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
  const list = [...src.match(/export const LAB3D_FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  const have = new Set(list.map(u => path.normalize(u.startsWith('/') ? path.join(pub, u) : path.join(dir, u))));
  for (const f of have) assert.ok(fs.existsSync(f), `listed file exists: ${f}`);
  const rules = fs.readFileSync(path.join(pub, '_redirects'), 'utf8').trim().split('\n').map(line => line.split(/\s+/));
  const seen = new Set();
  const walk = f => {
    if (seen.has(f)) return; seen.add(f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
      const u = m[1]; if (!/^[./]/.test(u)) continue;
      const t = path.normalize(u.startsWith('/') ? path.join(pub, u) : path.join(path.dirname(f), u));
      const route = '/' + path.relative(pub, t);
      if (route.startsWith('/x3d/')) assert.ok(viewerTarget(rules, route), route);
      else { assert.ok(fs.existsSync(t), route); walk(t); }
    }
  };
  for (const f of fs.readdirSync(dir).filter(x => /3d\.mjs$/.test(x))) walk(path.join(dir, f));
  // every imported file is either in the list or already in the service worker's core list
  for (const f of seen) assert.ok(have.has(f) || sw.includes(`'${path.basename(f)}'`), `covered: ${path.relative(dir, f)}`);
});

test('wind: a footing that gives turns in place and the fence leans, it does not fall flat', async () => {
  const { footingLean } = await import('../public/showroom/wind-plan.mjs');
  const deg = x => x * 180 / Math.PI;
  assert.equal(footingLean(.9, .39), 0);                       // under the limit: no lean
  near(deg(footingLean((72 / 69.8) ** 2, .39)), 29, 2);       // just past it
  near(deg(footingLean((90 / 69.8) ** 2, .39)), 49, 2);
  assert.ok(deg(footingLean((115 / 69.8) ** 2, .39)) < 65);   // even at Ohio's design gust it is leaning, not down
  // the balance holds where it stops: r·cos²θ + c·sinθ = 1
  const r = 1.6, c = .39, t = footingLean(r, c); near(r * Math.cos(t) ** 2 + c * Math.sin(t), 1, 1e-6);
});

test('wind: steel bends and leans less than a footing that gives, because it hardens', async () => {
  const { leanAt } = await import('../public/showroom/wind-plan.mjs');
  const style = { eps: () => 1, bay: 8 }, o = { h: 6, exposure: 'B', style }, arm = windLoad({ ...o, V: 100 }).arm * 6, deg = x => x * 180 / Math.PI;
  const at = (post, V) => { const g = failGust(o, WPOSTS[post]); return deg(leanAt({ V, Vf: g.V, lbAtLimit: g.lb, armFt: arm, h: 6, bay: 8, style: 'privacy', mode: g.mode })); };
  near(at('gfs', 100), 13, 2); near(at('gfs', 115), 34, 2); near(at('store', 90), 49, 2);
  assert.equal(at('gfs', 85), 0); assert.equal(at('rot', 80), 0);      // under its limit; a snapped post goes down instead of leaning
  assert.ok(at('gfs', 115) < at('store', 90));
});

test('wind: fences over 6 ft get 2⅞ in SS20 posts', async () => {
  const L = await import('../public/showroom/lab.mjs');
  const style = { eps: () => 1, bay: 8 };
  assert.equal(L.postFor('gfs', 6).wFt * 12, 2.375); assert.equal(L.postFor('gfs', 8).wFt * 12, 2.875); assert.equal(L.postFor('store', 8), L.WPOSTS.store);
  near(L.GFS_BIG.breakLbFt, 50000 * (2.875 ** 3 - 2.655 ** 3) / 6 / 12, 1e-9);
  const g8 = L.failGust({ h: 8, exposure: 'B', style }, L.postFor('gfs', 8)).V, s8 = L.failGust({ h: 8, exposure: 'B', style }, L.WPOSTS.store).V;
  assert.ok(g8 > 86 && g8 < 96, String(g8)); assert.ok(s8 < 60, String(s8));
});

test('wind advice follows the actual solidity and post outcome', () => {
  const load = eps => windLoad({ V: 58, h: 6, exposure: 'B', style: { eps: () => eps, bay: 8 } });
  assert.match(windAdvice(load(1), false), /post size and depth/);
  assert.match(windAdvice(load(.91), false), /Small gaps/);
  assert.match(windAdvice(load(.2), false), /openings/);
  assert.match(windAdvice(load(1), true), /post moves/);
});

test('local frost depths and the first February close-up follow the same lift rule', async () => {
  const {PLACES, POSTS, lift, KEEP, LIFT_PER_FT} = await import('../public/showroom/frost-plan.mjs');
  assert.deepEqual(PLACES.map(p => p.frost), [36,42]);
  assert.deepEqual(POSTS.map(p => p.depthIn), [24,36,48]);
  assert.deepEqual([LIFT_PER_FT, KEEP], [.5,.35]);
  assert.equal(lift(POSTS[0],3,1,36,'clay',.5).lift, .375);
  assert.equal(lift(POSTS[1],3,1,42,'clay',1).lift, 1.75);
});

test('crew dimensions in the explanations agree with the install and gate examples', async () => {
  const {readFile} = await import('node:fs/promises');
  const copy = await readFile(new URL('../public/showroom/lab.mjs', import.meta.url), 'utf8');
  const {DIG} = await import('../public/showroom/ui.mjs');
  const {LATCH} = await import('../public/showroom/gate-plan.mjs');
  assert.deepEqual([DIG.holeIn, DIG.depthIn, DIG.postIn, DIG.concShare], [10,36,3.5,.75]);
  assert.deepEqual([DIG.pipeOdIn, DIG.drivenIn, DIG.spacingFt], [2.375,48,8]);
  assert.match(copy, /12 in across and 36 in deep/);
  assert.match(copy, /2⅜ in across on the line and 2⅞ in at gates/);
  assert.match(copy, /pressure-treated 2×6 kickboard/);
  assert.match(copy, /adjusts a gate that sags ¼ in/);
  assert.ok(.25 > LATCH.cleanIn && .25 <= LATCH.maxIn);
});
