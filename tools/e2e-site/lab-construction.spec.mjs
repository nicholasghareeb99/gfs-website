import {test, expect} from '@playwright/test';

// Exercise the installed viewer's Three.js and finishes. Only the builder is
// unavailable, including when the customer changes a control after opening.
test('Wind keeps chain link open and Grade seats the kickboard without the fence builder', async ({page}) => {
  await page.route('**/x3d/gfs/fence-engine.mjs', route => route.fulfill({
    contentType: 'text/javascript',
    body: 'export function createFenceEngine() { throw Error("builder unavailable"); }',
  }));
  await page.goto('/showroom/viewer-files.mjs');
  const {chain, grade} = await page.evaluate(async () => {
    const {THREE, fence, settleOn, trimRailJoints} = await import('/showroom/lab3d.mjs');
    const {windModel} = await import('/showroom/wind3d.mjs');
    const {STYLE_ND} = await import('/showroom/dig-plan.mjs');
    const chain = [], grade = [];
    for (const name of [windModel('chain', 6).name, 'BLK Chain Link 4ft']) {
      const h = name.startsWith('BLK') ? 4 : 6;
      const F = fence(name, 0, 0, {h, pts: [0, 10, 20, 30].map(d => [0, 0, -d])});
      const parts = kind => F.parts.filter(p => p.kind === kind);
      // Measure real triangles. A white wall renamed "fabric" must fail too.
      let area = 0;
      for (const {mesh} of parts('fabric')) {
        const g = mesh.geometry, tri = new THREE.Triangle();
        const point = i => new THREE.Vector3().fromBufferAttribute(g.attributes.position, g.index ? g.index.getX(i) : i);
        for (let j = 0; j < (g.index || g.attributes.position).count; j += 3) {
          area += tri.set(point(j), point(j+1), point(j+2)).getArea();
        }
      }
      const posts = parts('post').filter(p => p.geo === 'CylinderGeometry');
      // Measure each transformed cylinder across the run, in inches.
      chain.push({posts: posts.length, diameters: posts.map(p => (p.box.max.x - p.box.min.x) * 12),
        rails: parts('rail').length, pickets: parts('picket').length, fabric: parts('fabric').length,
        coverage: area / (30 * h)});
      F.lib.dispose();
    }
    const pts = [[0, 0], [8, 0], [16, .5], [24, .25], [32, 0]];
    for (const kickIn of [0, 5.5, 0]) {
      const F = fence(STYLE_ND, 0, 0, {pts, noDig: true, extra: {kickIn}});
      trimRailJoints(F);
      if (kickIn) settleOn(F, 'picket', 'kick');
      const boards = F.parts.filter(p => p.kind === 'kick');
      const gaps = boards.flatMap(({mesh, i}) => {
        const matrix = new THREE.Matrix4();
        mesh.getMatrixAt(i, matrix);
        const position = mesh.geometry.attributes.position, result = [];
        for (let j = 0; j < position.count; j++) {
          const {x, y} = new THREE.Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix);
          const bay = Math.min(3, Math.max(0, Math.floor(x / 8)));
          const ground = pts[bay][1] + (pts[bay+1][1] - pts[bay][1]) * (x/8 - bay);
          result.push((y - ground) * 12);
        }
        return result;
      });
      const first = F.parts.find(p => p.kind === 'picket');
      grade.push({boards: boards.length, bottom: Math.min(...gaps), top: Math.max(...gaps), picket: first.box.min.y * 12});
      F.lib.dispose();
    }
    return {chain, grade};
  });
  for (const bay of chain) {
    expect.soft(bay).toMatchObject({posts: 4, rails: 3, pickets: 0, fabric: 3});
    [2.375, 1.625, 1.625, 2.375].forEach((inches, i) => {
      expect.soft(bay.diameters[i]).toBeCloseTo(inches, 3);
    });
    expect.soft(bay.coverage).toBeGreaterThan(.12);
    expect.soft(bay.coverage).toBeLessThan(.18);
  }
  expect(grade.map(g => g.boards)).toEqual([0, 4, 0]);
  expect(grade[1].bottom).toBeCloseTo(0, 2);
  expect(grade[1].top).toBeCloseTo(5.5, 2);
  expect(grade.map(g => Math.round(g.picket * 10))).toEqual([25, 55, 25]);
});

test('Fence Lab dig uses two regular bags per line post and rakes only the dug yard', async ({page}) => {
  await page.goto('/showroom/viewer-files.mjs');
  const replay = await page.evaluate(async () => {
    const {createDigScene} = await import('/showroom/dig3d.mjs');
    const host = document.body.appendChild(document.createElement('div'));
    const dig = createDigScene(host, {len: 150});
    try {
      function frame(p) {
        dig.set(p);
        const parts = {};
        dig.stage.root.traverseVisible(o => {
          const name = o.userData.what;
          if (name) (parts[name] ||= []).push(o.position.x);
        });
        return {bags: parts['concrete bags']?.length || 0, piles: parts['dirt pile']?.length || 0,
          tools: parts.rake || [], soil: parts['raked soil'] || [], text: host.textContent};
      }
      const conflicts = [];
      for (let pct = 0; pct <= 100; pct++) {
        dig.set(pct / 100);
        for (const pair of dig.check()) conflicts.push({pct, ...pair});
      }
      const operators = [];
      dig.set(.12);
      dig.stage.root.traverseVisible(o => {
        if (o.userData.what === 'auger operator') operators.push(o.position.x);
      });
      const start = frame(.36), second = frame(.45), rake = frame(.94), done = frame(1);
      dig.setLen(40);
      const rewind = frame(.36), finish = frame(1);
      return {start, second, rake, done, rewind, finish, conflicts, operators};
    } finally { dig.dispose(); }
  });
  const {start, second, rake, done, rewind, finish} = replay;
  expect(replay.conflicts).toEqual([]);
  expect(replay.operators).toHaveLength(2);
  expect(start.text).toContain('60 lb bags. 2 per line post, 3 per gate post');
  expect([start.bags, second.bags, rake.bags, done.bags]).toEqual([4, 2, 0, 0]);
  expect(rake.tools).toHaveLength(2);
  expect(done.soil).toHaveLength(2);
  // The two yards are centred at -20 and +20 ft.
  expect([...rake.tools, ...done.soil].every(x => x < 0)).toBe(true);
  expect(done).toMatchObject({piles: 0, tools: []});
  expect(done.text).toContain('20 line posts · 40 bags');
  expect(rewind).toMatchObject({bags: 4, piles: 2, tools: [], soil: []});
  expect(finish.soil).toEqual(done.soil);
  expect(finish.text).toContain('6 line posts · 12 bags');
});

test('Frost cameras show one true-scale lift through freeze, thaw and rewind', async ({page}) => {
  await page.goto('/showroom/viewer-files.mjs');
  const rows = await page.evaluate(async () => {
    const {createFrostScene} = await import('/showroom/frost3d.mjs');
    const scene = createFrostScene(document.body.appendChild(document.createElement('div')));
    try {
      return [[36,.5,1,3], [42,1,1,3], [42,1,10,5], [36,.5,1,0]].map(([frost,reach,winter,m]) => {
        scene.set({frost,reach,winter,m});
        return {
          views: scene.stage.views.map(v => v.id),
          inches: scene.posts.map(p => 12 * (p.lifted || p.g).position.y),
          conflicts: scene.check(),
        };
      });
    } finally { scene.dispose(); }
  });
  const expected = [[.375,0,0],[1.75,1.75,0],[6.125,6.125,0],[0,0,0]];
  rows.forEach(({views, inches, conflicts}, i) => {
    expect(views).toEqual(['main','detail']);
    expect(conflicts).toEqual([]);
    inches.forEach((value,j) => expect(value).toBeCloseTo(expected[i][j], 6));
  });
});

test('shared wood surfaces give different boards their own grain on the Lab fence', async ({page}) => {
  await page.goto('/showroom/viewer-files.mjs');
  const counts = await page.evaluate(async () => {
    const {fence} = await import('/showroom/lab3d.mjs');
    const {STYLE_ND} = await import('/showroom/dig-plan.mjs');
    const F = fence(STYLE_ND, 0, 8, {noDig:true});
    try {
      const boards = F.parts.filter(p => p.kind === 'picket');
      const seeds = boards.map(({mesh,i}) => mesh.geometry.getAttribute('gfsWoodSeed').getX(i));
      return [boards.length, new Set(seeds).size, boards.every(p => p.mesh.material.map?.isTexture)];
    } finally { F.lib.dispose(); }
  });
  expect(counts[0]).toBeGreaterThan(1);
  expect(counts[1]).toBe(counts[0]);
  expect(counts[2]).toBe(true);
});

test('Vinyl allows a board in the open channel but detects contact through the wall', async ({page}) => {
  await page.goto('/showroom/viewer-files.mjs');
  const result = await page.evaluate(async () => {
    const {createVinylScene} = await import('/showroom/vinyl3d.mjs');
    const scene = createVinylScene(document.body.appendChild(document.createElement('div')));
    try {
      const seated = scene.check();
      scene.stage.root.traverseVisible(o => {
        if (o.userData.parts?.[0]?.role === 'u-channel') o.position.z -= .25 / 12;
      });
      const through = scene.check().some(({a,b}) => [a,b].sort().join('/') === 'channel/picket');
      return {seated, through};
    } finally { scene.dispose(); }
  });
  expect(result).toEqual({seated:[], through:true});
});
