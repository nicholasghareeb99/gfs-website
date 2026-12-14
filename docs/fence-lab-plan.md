# Fence Lab: quality plan

Written 2026-11-27 for Nick. This is the working plan for getting every Fence Lab tool
(ghareebfence.com/showroom, Lab tab) to the point where it is realistic, correct, and
makes one clear point about why a GFS fence is better, without overselling.

Any agent working on the Lab (Claude, Codex, Antigravity) should read this first.

## Ground rules

1. **One point per tool.** Each tool exists to make one point a customer can repeat.
2. **True size, real numbers.** Movement is drawn at true size wherever it can be seen at
   true size. Where it has to be drawn bigger, the screen says so in plain words.
3. **Every number has a source** in the tool's "The math" section, and a unit test.
4. **Compare like with like.** The other fence is a real, common way to build (store panel,
   concrete-set post), built to its own normal spec. It is never drawn broken on day one.
5. **Say what isn't drawn.** If something is left out (cupping, rust), the tool says so.
6. **No colliding parts.** Every 3D scene has a `check()` that must return no overlaps.
7. **GFS's real build.** Parts, sizes and hardware match what GFS installs. When the
   Executive App's model is wrong, report it to the app team and keep the shared model.
8. Customer copy is plain-spoken. No supplier names. Per-foot prices never reach the browser.
9. **Don't dwell on soil type** (Nick, 2026-11-28). The Lab no longer names clay or sand. One
   line, in No-dig vs dug's math, says driven posts suit most yards around Toledo and that where
   the ground calls for it GFS sets posts in concrete and checks before quoting. Don't add more.

## The point each tool makes, and what still needs work

| Tool | The point | Honest basis | Still to do |
|---|---|---|---|
| No-dig vs dug | Driven steel is in the same day with no holes, spoil or concrete to cure | Install steps and volumes from the dig plan | Compare the estimate below with anonymous field totals for a matching job. The replay now has a two-person auger crew. |
| Frost & posts | A shallow footing can lift more than a deep post | Frost depth by county; lift of ½ in per frozen foot (the least, from freezing alone) in `frost-plan.mjs` | The overview and ground close-up now show the same true-size movement |
| Our build vs prefab | More wood and steel in the same 8 ft, and it stays straight | Part counts and sizes from the models; ageing model | Ageing (grey, rot band, lean) needs a year-by-year source check; rot timing is the weakest claim |
| Gate sag | A gate drops at the latch because joints creep and posts lean; steel posts and a steel frame hold | Eurocode 5 joint creep, NDS nail values, beam bending | Hinges and post latch redrawn from the maker's drawing and photos; latch limits now come from the latch's own slot. Open: Nick to confirm the ¼ in and ⅝ in limits |
| Grade Lab | We follow the ground, keep the top line clean and close the gaps | Geometry only | The close-up now puts the gap on a dark label clear of the grass |
| Vinyl walls | Same-size post, thicker wall, steel inside: it bends far less | Beam math, ASCE 7 wind, PVC and steel properties | The big-box post is modelled as bare vinyl in concrete. Confirm that is what the common store kit is; if store kits use an insert, the comparison must change |
| Wind | Solid fences take the most push; that is why posts and depth matter | ASCE 7; flow from published wind-tunnel work | The result now explains the effect of openings and post support in one line |
| Wood movement | Retired by request (see below) | Remaining wood scenes use shared board finishes | Keep old links pointing to the Lab home |
| Lifespan | What wears out first on each material, and what steel posts change | Published ranges | Nothing is aged, on purpose. Keep it that way unless there is data |

## Realism work (shared by every tool)

Done in this round (`lab3d.mjs`): clouds and sun glow in the sky, a tree line at the back of
the yard (bare and grey in the Frost tool), grass blades in the strip near the fence, softer
shadows, a lawn on the near side for views that look from behind the fence.

Done in the definition round (2026-11-27, `lab3d.mjs`):

- **Fine picture at rest.** While something moves the picture is drawn at the screen's own
  pixels. A quarter second after it stops it is drawn once more, finer (every pixel on a
  phone, more than the screen's pixels on an iPad or laptop), capped at 4.5 million pixels.
  If a device ever drops the 3D picture while doing this, the fine pass turns itself off.
- **Sharper wood.** The app's own grain at twice the size (512 × 2048), swapped in about a
  third of a second after the first picture, and the sharpest texture filtering the device has.
- **Finer shadows** on screens 700 points wide and up (4096 map, the app's own top setting),
  and more sky light in the shade so shadows are deep but not black.
- **Smooth curved hardware** (`creased()`): the pull handle, hinge barrels and striker rod.
- **Trees that read as trees**: ragged leafy outlines, sunlit and shaded clumps, leaf dapple
  that keeps its size on screen at any distance.
- **Soil face** no longer shows the texture repeating as a grid.
- **Far ground** below the horizon is hazy green (or snow), not a dark band.
- **Lumber the right colour** (`trueToLumber()`): the app's models draw rails and gate frames
  dark brown and nail heads as black ⅜ in dots. In the Lab the rails take the pickets' colour
  and the nail heads are ¼ in and galvanized grey.

Done in the second definition round (2026-11-27):

- **Eased framing lumber** (`easedBox()`): 2×4s, 4×4s and 4×6s have their four long edges
  rounded about ¼ in, as milled. Cut ends stay square. Pickets and 1× boards are left
  square, as sawn.
- **Shadows start at the thing that casts them.** The shadow depth is now measured over just
  the slice of yard in view, with a fixed 1/10 in of slack. Before, a gate brace's shadow
  started most of an inch away from the brace.
- **Gate frame grain** runs along each piece: up the stiles and along the brace. It was
  running sideways on both (see "App model issues" below for why).
- **Bare winter trees** in Frost heave: twigs with sky between them, not grey leaf shapes.

Done in the third definition round (2026-11-28):

- **Soil cut face.** Fine pale grass roots hang from the sod into the topsoil, and a few
  round pebbles sit in the soil below. Both are drawn by the soil shader, so they cost
  nothing extra and stay sharp close up. Stones are sparse on purpose: this is Toledo clay,
  not gravel.
- **Auger, post driver and concrete bags** in No-dig vs dug are modelled as the real tools:
  a spiral flight with a worn bright edge, fishtail tip, gearbox, engine, fuel tank and a
  handle frame with rubber grips; a gas post driver with its barrel, engine and two handles;
  kraft paper bags printed "CONCRETE MIX, 60 LB" with sewn ends. No brand names.
- **Contact shade** (`contactShade()`): a soft darkening where two surfaces meet within about
  3½ in, such as pickets on rails, rails on posts, and posts at the ground. It is drawn only
  on the fine resting picture, never while something moves. Grass, trees and labels are
  left out of it.

Next, in order of how much they change the picture:

1. **Real wood textures.** The app's procedural grain reads as drawn. Use photographed
   board textures (colour, normal, roughness) for treated pine and cedar, with per-board
   variation so no two pickets match. Needs CC0 or GFS's own photos.
2. **Real sky lighting.** Light the scene from a photographed sky (HDRI) so steel, vinyl
   and wet soil pick up real reflections.
3. **Check on a real iPhone and iPad** for speed, now also with the fine picture, the
   bigger wood texture and the contact shade (about a one-second pause once per page on a
   phone). The grass uses up to 46,000 tufts on an iPad and 26,000 on a phone; if it drops
   frames, lower the count. If the contact shade is what slows it, set `AO_STRENGTH` to 0.
## From Nick, 2026-11-28 (second round)

- **Dug posts, the GFS way.** Concrete to three-quarters of the hole (27 in of 36), dirt tamped
  over it to the lawn, and **no wait**: the fence goes on the same day. No-dig vs dug now shows
  that. See the updated 150 ft check below for bag counts and dirt volume. The "wait 2 days"
  row, the curing clock and the 48-hour line are gone. Note: the Executive App's production
  checklist still has "Concrete cured (48hr)"; that should be changed there.
- **Frost & posts plays by itself**: ten winters, one after another. Touching a slider or Pause
  takes over.
- **Our build vs prefab runs 25 years** (was 15). The store fence leans as its posts rot at the
  soil line, pickets work loose, and it goes down at 19 years (posts in dirt) or 21 (in concrete).
  Basis: Fannie Mae's 15-year useful life for a wood privacy fence, 10 to 20 at the outside; the
  store fence is given longer than that. Ours is shown gray, with "a picket or two may need
  replacing", still standing on steel. Numbers in `build-plan.mjs` (`lean`, `fallen`, `LOOSE`).
- **Wind shows posts giving way.** A choice of post under the picture, each with the gust it
  holds to for the fence and yard chosen: a typical 4×4 two feet deep gives in the ground
  (about 70 mph for 6 ft privacy among houses); GFS steel driven 4 ft holds until the pipe bends
  (about 90 mph). Past its limit the 3D fence goes down, or bends over. Method and assumptions
  are in the tool's math section and in `lab.mjs` above `postLimit()`.
  **Confirmed by Nick:** the line post is 2⅜ in SS20 pipe (0.095 in wall, 50,000 psi yield); earlier assumption was Schedule 40 at 30,000 psi
  (the minimum for regular-grade fence pipe). If GFS buys high-strength pipe (50,000 psi) the
  steel limit is higher, about 105 to 115 mph. Ground strength is taken as 1,500 psf (firm).
  The wood box and the flat 2×4 are not counted as adding strength.
- **Grade Lab is two steps**: pick a yard, tap "Build it the GFS way" (smooths the top line, then
  rakes dirt in). The finger modes, kickboard, grading and undo are under "More".

## Getting the point across (2026-11-28, third round)

- **The takeaway sits under the picture.** Each tool's "Why it matters" line used to be at the
  very bottom, after the lists and the math. It is now right under the picture and its controls
  (`.lab-point`, added by `liveWrap()`).
- **No-dig vs dug and Our build vs prefab play by themselves** when opened, like Frost & posts.
  Touching the slider or the button takes over. Gate sag does not: its opening state is our own
  braced gate, which is not the comparison.
- **Status lines are short**: the worst thing first and at most one more, so they fit a
  half-width phone view.
- **Wind on a phone** frames the fence closer.
- Fixed in this round: a loose picket in the ageing run was drawn pointing up into the sky.

## Nick, 2026-11-28: "the box and metal post should remain intact"

- **Wind never draws GFS's box or steel post failing.** Past its estimated limit the GFS fence is
  drawn leaning a few degrees (2° to 6°), labelled "Leaning. Steel posts and boxes intact". Steel
  yields, it doesn't snap, so a lean is what the math describes. It used to fold to 40°.
- **The fence that goes over is no longer drawn as ours.** With "Typical 4×4, 2 ft deep" chosen,
  solid privacy is drawn on plain 4×4 posts (the app's dug-post model), and its concrete footings
  come out of the lawn with it.
- **The ageing run has a real break.** At 19 or 21 years the store posts snap at the soil line all
  at once: the stubs stay in the ground with splintered tops and the fence drops, faster as it
  falls. Before that it only leans.
- Still open: the 90 mph figure for GFS steel uses minimum-grade pipe. Nick to confirm wall and grade.

## Wind from either side (Nick, 2026-11-28)

- The Wind tool has a choice of which face the wind hits: the picket side or the rail side. The
  fence is turned end for end to face the wind, so it goes over the other way.
- **What is and isn't worked out.** The push and the load on the posts are the same from either
  side, so the posts' limit is the same. On the rail side the boards and rails are pulled off
  their nails. By NDS smooth-nail pull-out values, the nails of a new fence outlast its posts, so
  the tool does **not** show boards blowing off: it has no honest number for that yet.
- **From Nick (2026-11-28):** GFS nails are ring shank, 2 per picket at each rail and 3 where a
  rail crosses a box. Store panels are hung with nails or screws and their pickets are nailed.
  After storms he sees posts snap once they have started to rot, and sometimes rails pulled out of
  the post next to a broken one.
- **So the tool now has a third post: "Typical 4×4, rotted".** Assumption, stated in the math: rot
  has taken half the wood at the soil line, and a square core with half the area has (1/√2)³ = 35%
  of the bending strength. That post snaps before its footing gives, at about 55 mph for 6 ft privacy among
  houses (the new post's footing gives at about 70).
- **The two sides fail differently with rotted posts.** Rail side: the panel is blown away from its
  posts, so the two end posts are left standing with the rails pulled out and the run between them
  down. Picket side: boards and rails are pressed onto the posts and can't pull away, so the whole
  run goes over. Which posts hold is a picture, not a calculation.
- GFS's ring-shank nailing is stated in the math. By NDS values it holds past any gust on the
  slider, so nothing is drawn pulling off a GFS fence.

## Math check (2026-11-28)

Every tool's numbers were recomputed by hand and against sources. What changed:

- **Wind, open fences.** ASCE 7's allowance for openings, 1 − (1 − ε)^1.5, is only for walls at
  least 70% solid. Split rail, aluminum and chain link are under that, and the code treats them as
  open frameworks (Fig. 29.4-1): force on the solid area, C_f 1.8 for flat-sided parts, 1.3 for
  small round ones, acting at mid-height. Split rail and aluminum barely moved. **Chain link came
  down about 30%** (7 → 5 lb per ft at 58 mph, 6 ft). Picket, lattice top and solid are unchanged.
- **Frost.** Two numbers had no source: "a typical winter freezes two-thirds of the code depth"
  and "1¼ in of lift". Now: a typical winter freezes about **half** the code depth (18 in in
  Toledo), and the ground lifts **½ in per frozen foot**, which is freezing expansion alone and so
  the least it can be (North Dakota Geological Survey, 2011). A footing takes none of that until
  half its length is frozen and all of it once frozen to the bottom. Effect: a store post in
  concrete now rises about ¾ in in 15 years (was 3⅜ in); in dirt about 2 in (was 6½ in). In Gate
  sag, frost adds about 5⁄16 in between wood posts at 15 years (was 1⅜ in).
  The "typical winter" depth rests on frost-tube records from around the lower Great Lakes, not a
  Toledo record. A Toledo source would be better.
- **Gate sag** copy now says the frost share is an estimate, and that "the least a gate moves"
  applies to the frame and post numbers.
- **Lifespan** ranges match what is published (Lowe's, Angi, Fannie Mae). HUD's capital-needs
  table is now quoted beside them where it differs: vinyl 15 to 20, steel or aluminum 20 to 25,
  wood board 20 to 25, chain link 40.
- Checked and left alone: velocity pressure and wall coefficients (ASCE 7-16), wood shrinkage
  (Wood Handbook Table 4-3), vinyl post bending (beam formulas, Schedule 40 pipe section), dirt and
  concrete volumes, gate weights, nail slip and creep factors.

Still open:
- No-post-is-frost-proof: the Frost tool holds a 4 ft driven post at zero lift in every winter (the
  building-code rule: bottom below the frost line). The tool now says in words that no post is
  frost-proof in every yard. If GFS has ever had a driven post lift, the tool should show it.
- Line posts: SS20 confirmed by Nick. Gate posts and posts for fences over 6 ft: 2⅞ in (3 in nominal), per Nick; SS20 wall (0.110 in) assumed.

## Phones (2026-11-28)

Nick: touch works, but it is tight and clunky on an iPhone. What was wrong: the heading block took
about a third of the screen before the picture; two-view tools stacked their views 730 px tall, so
only one could be seen at a time; the slider bar floated over the picture; and choices sat far below
the picture, so you could not see what a tap did. Two notes were also printed on top of the
readouts in Frost and Gate sag.

Now, under 700 px wide:
- One slim bar: All tools, the tool's name, previous and next.
- The picture is 43% of the screen's height and **stays in view** while its sliders, choices and
  readouts scroll under it (`.lab-live`, made by `liveWrap()` in `lab.mjs`).
- Two-view tools show both views **side by side**; a button on each makes that side full width
  and back (`solo` in `lab3d.mjs`).
- Labels wrap inside a narrow view; depth ticks are hidden there.
- Lifespan: the materials are one row to swipe under the picture, and the picture frames one
  section instead of three.
- "How to use" moved below the tool (the ? in the top bar opens the same steps).
- Grade Lab is pinned too; its two views stay stacked (the long run over its close-up).
- Frost & posts lost its Soil switch: one fewer choice, and no clay-or-sand talk.
- iPad and wider are unchanged, except the Lifespan materials now sit under the picture there too.

## Hardware (from Nick, 2026-11-27)

- Wood gates hang on **butterfly hinges** and close on **post-mount latches**. Both are
  Nationwide Industries parts.
- **Two hinges** on a 6 ft single gate (Nick). The maker's sheet says three on 6 ft and up;
  GFS fits two.
- **The hardware goes on the side the gate swings to**, so it depends on the job (Nick). The
  Lab shows a gate that swings to the picket side. The app's model has the same rule
  (`gSwing`).
- Sources for the shapes and sizes, all checked by eye against the product itself:
  - Butterfly hinge NW38943: the maker's two tape-measure photos. About 5¼ in wide open and
    7 in tall at the outer corners, a 5 in barrel, two kite cut-outs and three lag holes per leaf.
  - Standard post latch NW38308: the maker's dimensioned drawing (`NW38308Q-specs.pdf`), its
    instructions and product photos. The receiver (5.47 in tall, 2.72 in flanges, 4.53 in
    front plate, with the arm turning between the two) is lagged to the side of the latch post that faces the gate, so it sits **in the
    gap** with its arm square to the fence. The arm is 10.63 in long: the hooked end stands
    out on the swing side, the tail comes out the other side so the gate opens from both. The
    striker rod (0.71 in round, 6.42 in long, pressed flat with two square holes) is lagged to
    the gate's face and reaches across the gap into the hook. A spring holds the hook down.
  - Pull handle: `public/assets/img/work/pt-shadowbox-gate-detail.jpg`, where the rod passes
    under the handle. In that photo the latch is seen edge-on between the two leaves.
- **How much sag the latch takes** now comes from the latch itself instead of a guessed ¾ in:
  the 0.71 in rod comes into the receiver over a lip about 0.6 in below the middle of the
  hook, so the rod can be about ¼ in low and still go straight in. Lower than that it has to
  ride up over the lip (latches with a push, needs adjusting). Once the rod's centre is below
  the lip, 0.6 in low, it won't latch. The lip's height is scaled off the maker's drawing,
  which doesn't dimension it: good to about 1/16 in.
  Nick confirmed about ¼ in as the point a gate needs a fix. The ⅝ in "won't latch" point
  still rests on the drawing alone.
- Still to draw better: the receiver's back side and the spring are simple; the lag heads are
  plain hex.

## App model issues found from the Lab (for the Executive App)

- **Wood grain direction on gate frames.** The app's wood material reads each part's box
  (`boxHook` in `real-surfaces.mjs`) to run the grain along the part's longest side, and asks
  for the new box to be sent to the graphics card with `material.uniformsNeedUpdate`. In
  three.js r160 that flag is only honoured for `ShaderMaterial`. So when parts that share one
  material are drawn one after another (a gate's rails, stiles and brace), they all get the
  first part's grain direction. Fix in the app: give such parts their own material, or pass
  the box per object another way (per-instance attribute, or `onBeforeRender` writing to the
  program's uniforms directly). The Lab works around it with `woodLike()`.
- **Diagonal braces** get their grain along the longest side of an upright box, not along
  the brace. Build the brace lying flat and turn the mesh.
- Rails and gate frames a different colour from the pickets; black ⅜ in nail heads; sharp
  edges on framing lumber; single-wing hinge and box latch on wood gates; three hinges where
  GFS fits two.

## Settled with Nick

- **Rails and gate frames** are the pickets' colour, a little darker (`RAIL_TONE` in
  `lab3d.mjs`, 2026-11-27).
- **A gate needs a fix once it has sagged about ¼ in** (Nick wrote "1-4 in", read as ¼ in,
  2026-11-27; check with him if he meant 1 to 4 in). That matches the latch: the rod has about
  ¼ in of room before it has to ride up over the lip. Past that the tool says the gate needs
  adjusting.

- **Line posts** are 2½ in nominal, 2.375 in actual (2026-11-27). The Lab and the app's models
  already draw 2.375 in, and the customer copy says "2⅜ in across". The brochure calls the same
  post 2½ in. Both are right; nothing to change.

## How to check work

- `npm test` : unit tests, including the math behind each tool.
- Each 3D scene exposes `check()`; a hook on the tool's body element (`__wind`, `__vinyl`,
  `__wood`, `__life`, `__gate`, `__grade`) lets a browser test call it. It must return `[]`.
- Look at every tool at 390×844 (iPhone), 820×1180 and 1180×820 (iPad) before sending
  anything for review.
- Never push to `main`. Open a pull request; Nick approves merges, which publish the site.

## Jobs that can be handed to another agent

Each is self-contained and has a clear finish line.

1. **Browser check script in the repo.** Add `tools/lab-check.mjs` (Playwright) that opens
   each Lab tool at the three screen sizes, calls its `check()`, fails on any overlap or
   page error, and saves a screenshot per tool. Wire it into the existing site check.
2. **Photographed wood textures.** Source CC0 treated-pine and cedar board textures (or
   use GFS's photos), build 1K colour/normal/roughness sets, and load them in `lab3d.mjs`
   in place of the procedural grain, with per-board offsets. Finish line: no visible
   repeat across a 32 ft run, and the Showroom still loads under 3 MB on first visit.
3. **Real-device speed pass.** On an iPhone and an iPad, record frames per second in each
   tool while dragging; tune grass count and shadow size until every tool holds 50+.
4. **Source audit.** For each row in the table above, re-derive the headline number from
   the cited source and report any mismatch. No code changes without a failing test first.

## Damage physics (Wind and 25 years)

What the research says, and what the Lab now draws:

- Decayed wood fails "brash": short and square across the grain, where sound wood splinters. Rotted
  posts in Wind and in the 25-year tool now break flat and crumbly, no long splinters.
- Field reports: posts rotted at the soil line snap in wind; rails pull loose from the posts next to a
  broken one; pickets come loose from rails. Matches what Nick sees.

How the fall is worked out (wind3d.mjs, `stepOnce`), every frame in 1/240 s steps:

- One 6×8 ft bay of wood privacy ≈ 62 kg; each post's run turns about the ground line (or the break,
  2 in up, when snapped). Push from the wind falls off as cos²θ as the panel tips; weight takes over.
- A snapped post holds nothing; only snapped (rotted) fences fall.
- Three 2×4 rails tie each post to the next: ≈9,000 N·m per radian of twist between them, so a post
  that lets go drags the next one. Posts let go a beat apart (closer together in harder gusts).
- One small bounce on landing, then the run lies on its own posts and stubs, a degree or two uneven.
  Rotted fences shed a few pickets when they land. Grass under the run is pressed flat.
- Results: a section takes about 0.3–0.6 s to go over; the top edge lands at 24–35 mph; the most two
  neighbouring posts differ on the way down is 2–8°.
- Standing fences sway with one gust for the whole run (gusts are longer than the fence).
- Footings stay in the ground (see below).

Picture versus calculation: fall time, landing speed and when each fence gives way are calculated;
which pickets come loose, the exact lie on the ground and the dirt on the footings are drawn to look
right, not calculated. GFS steel posts are never drawn failing: past their limit they lean 2–6°, box
and post intact.

## Footings stay in the ground (Nick: "Footings almost never come out of ground")

The earlier picture pulled the concrete footings out of the ground. Wrong, and fixed:

- Past the ground's limit (Broms, 1,500 psf firm ground: 321 lb per post for 6 ft privacy, about
  70 mph among houses) a footing turns in place about a point roughly 0.7 of its depth down. Soil
  heaves up on the downwind side and a gap opens on the upwind side. The footing never leaves.
- The ground keeps pushing back about as hard as it turns (its ultimate resistance), while a leaning
  fence catches less wind (cos²θ) and its weight pulls it further over (sin θ). It stops where
  r·cos²θ + c·sin θ = 1 (r = (gust ÷ limit gust)², c = panel weight moment ÷ the ground's limit,
  0.39 for 6 ft privacy). Lean: 29° at 72 mph, 35° at 75, 41° at 80, 49° at 90, 60° at 115.
  It stays leaning after the gust (`footingLean` in wind-plan.mjs, tested).
- Checks on the limits: the wood would need about 830 lb per post to snap (4,600 psi average No. 2
  southern pine bending strength), so a new post gives in the ground long before it breaks. In
  sandier ground Broms gives a higher limit (600–700 lb), still under the wood's. The IBC pole
  formula (1807.3.2.1) gives far less (about 35–50 lb allowable): it is a design formula with big
  margins and half an inch of movement, not a failure load, so it isn't used for "when it gives".
- Only a rotted post that snaps lets a fence fall flat.

## Steel leans by the same physics

The GFS steel post was drawn leaning 2–6° at any gust past its limit, which didn't match the footing
physics. Now one calculation (`leanAt` in wind-plan.mjs) sets both, and the readout and the picture use
it. Steel differs in one way: it gets stronger as it bends (F1083 pipe: 48 ksi tensile for 30 ksi
yield; a stocky 2⅜ Sch 40 pipe, D/t ≈ 15, carries about 1.3 × its plastic moment by 15° of turn).
6 ft privacy among houses, minimum-grade pipe: 2° at 90 mph, 13° at 100, 22° at 105, 34° at 115 —
leaning, pipe and box in one piece. The 4×4 in concrete: 35° at 75, 49° at 90, 60° at 115.
Section weights per style are in `PANEL_KG`. Open question for Nick: what yield grade the line posts
are (a 40 ksi pipe would hold to about 100 mph).

## Nick: line posts are SS20 pipe

SS20 (Allied Flo-Coat): 2⅜ in OD, 0.095 in wall, 50,000 psi minimum yield, cold-formed from ASTM A1011
steel. Plastic modulus (2.375³ − 2.185³)/6 = 0.494 in³ → 24,700 lb·in, about 8% more than the
Schedule 40 at 30 ksi we had assumed. Hardening taken as 1.2 × by 15° (was 1.3: SS20 has less margin
between yield and tensile). 6 ft privacy among houses: holds straight to about 92 mph (was 88); leans
13° at 100, 34° at 115. Vinyl insert stiffness uses the SS20 wall too (I = 0.443 in⁴, was 0.666).
Open: does GFS use bigger pipe for 7–8 ft privacy? On 2⅜ in SS20 an 8 ft privacy fence gives at
about 70 mph by this math.

## Nick: 2⅞ in (3 in nominal) on gates and taller fences

"We would use a 2-7/8 (3" nominal) on both gates and bigger posts." Taken as 2⅞ in SS20, 0.110 in wall,
50,000 psi (Allied's SS-20 table), driven 4 ft. Wind: privacy over 6 ft uses it (`postFor`).
8 ft privacy: GFS holds straight to about 91 mph (leans 15° at 100, 36° at 115); a 4×4 in a 2 ft
footing gives at about 55 mph. 7 ft: GFS to about 103 mph, 4×4 about 61. Gate sag: the SS20 post is
about 1½ times stiffer than a new 4×4 (Schedule 40 would have been 2½) and doesn't creep; the
"since it was hung" numbers don't change, because the steel post doesn't creep either way.

## Frost: do driven posts lift? (Nick: "Never seen it lift")

Textbook check (adfreeze 30–60 kPa on steel and concrete, Tsytovich 60–80 kPa; skin friction in firm
clay about 750 psf below the frost; post weight): a 24 in concrete footing starts to lift at about
10–15 in of frost, a 36 in one at about 15–21 in. A 4 ft driven 2⅜ in pipe holds through a typical
winter (about 18 in) and could feel enough pull to move past roughly 20–28 in of frost. Nick has never
seen a driven post lift, so the Lab keeps GFS steel holding in both winters, and the math note says
so and gives the reason (a quarter of the side area per foot of a 10 in plug). Penner & Burn (CBD-128):
a footing below the frost line is not by itself proof against heave, so this rests on field record.

## Wood movement tool removed (Nick: "Eliminate the wood gap lab")

Taken out of the Lab: list entry, home card drawing, tool code, `wood3d.mjs`, offline file list,
brochure page links (pp. 10 and 27) and its tests. Old `#lab-wood` links land on the Lab home.
The Lab is now 8 tools. The Gate sag tool still uses Wood Handbook shrinkage for brace pockets.


## Straight 150 ft run, checked December 13

A straight run without gates has 18 spans of 8 ft and a 6 ft end span. Including both ends
gives 20 posts. GFS uses two regular 60 lb bags per line post, so the crew brings 40 bags
(2,400 lb). A gate post gets three bags in a 12 in hole. The cutaway shows the approximate
fill height. The crew counts bags by post, independent of that illustration.

Twenty holes 10 in across and 36 in deep displace 32.7 cu ft. Tamping the top 9 in around
each 3½ in square post puts back 6.9 cu ft. That leaves 25.8 cu ft before loosening.
Allowing 30% expansion gives about 1.24 cu yd, or six trips with a 6 cu ft wheelbarrow.
The crew rakes it out across the yard. Driven posts leave no hole dirt.

This checks the estimate against GFS installation practice. A field comparison still needs
totals from an actual job with matching post counts and an estimate of the dirt spread.
