# What would change if we published main today?

**WEB2 · November 29, 2026**

The public Showroom is serving an older Fence Lab. Main removes the two-day concrete wait and the Wood movement tool, changes all eight remaining Lab tools, and adds gate controls and a quote button to the iPhone yard preview. **Fence Lab is held until Nicholas approves it.** The separate Showroom AR change also asks for his go-ahead. GitHub records both as merged and shows no approval in their review histories. [Fence Lab #47](https://github.com/nicholasghareeb99/gfs-website/pull/47) · [Showroom AR #56](https://github.com/nicholasghareeb99/gfs-website/pull/56)

## What I compared

The last recorded production publish succeeded on November 28 at 1:39 a.m. ET. Its draft and publish logs identify the same Netlify deployment. The draft built 2,538 files and all five function bundles from website commit **b61576bbbdcb94ecd64c7f69ccd6c2f2da20d575**. GitHub confirmed today's main was **44d61456caac42cf8be88a14ef9665b256a26c46**. I ran `npm run build` for both public file sets using the shared build script and verified source blobs. The intermediate Git revision `b96f500b` has the same build inputs as the recorded production revision. Its intervening commits only removed unused source and changed tests. I also compared both builds with the direct live captures from November 29. [Production draft build](https://github.com/nicholasghareeb99/gfence-app/actions/runs/46117263497) · [Successful publish](https://github.com/nicholasghareeb99/gfence-app/actions/runs/46117626871) · [Git comparison](https://github.com/nicholasghareeb99/gfs-website/compare/b61576bbbdcb94ecd64c7f69ccd6c2f2da20d575...44d61456caac42cf8be88a14ef9665b256a26c46)

## Page by page

All 110 live HTML captures have a matching route in main. The 108 identical files cover every route except the two named below. [Public sitemap](https://ghareebfence.com/sitemap.xml)

| Page or group | What the comparison found |
| --- | --- |
| Home, all fence styles and comparison pages, About, FAQ, Why Us, Process and Financing | Exact HTML matches. Existing business facts, copy, photos and navigation references matched. Main still uses the existing 60-second price wording. |
| Service areas, blog posts, guides, permit pages, gallery and reviews | Exact HTML matches, including linked image paths. Both sitemap files also matched byte for byte. |
| Careers and Contact | Exact HTML matches. The public Careers page already displays the job interest form. |
| Quote hub, detailed quote, measurement booking and Ballpark | Exact HTML matches, including questions, choices and script paths. The earlier browser pass reached the final buttons with sample details and stopped there. |
| Public brochure landing page and standalone reader | Exact HTML matches. The public crawl reached all 92 Showroom page images and all 92 larger reading images. Image, PDF and catalog files match between the builds. |
| Public 3D Studio, legacy 3D links, branded missing page, and the public admin, portal and shared-page entrances | Exact HTML matches. The separate /x3d/ viewer also matches between the builds. Only the public entrances were compared for admin and portal. |
| Showroom at /showroom/ | The HTML loads new versions of the stylesheet and app script. The static shell copy matches. The changed scripts are what affect the brochure shortcuts, Lab and 3D · AR. |
| Hidden /_netlify-forms.html | All four form names and all field sets match. The downloaded HTML has Netlify's processed markup with registration and bot-trap attributes consumed and upload forms marked as multipart. |

The mobile-menu fix, smaller images, revised estimate wording and repairs to two case-sensitive AR paths are in WEB1 draft #57. The tables here describe main. [WEB1 draft #57](https://github.com/nicholasghareeb99/gfs-website/pull/57)

## What changes inside the Showroom

| Screen | What main would show |
| --- | --- |
| Fence Lab on a phone | A shorter header. The picture stays put above scrolling sliders and results. Two-view tools show both scenes together and let a visitor expand one. A “Why it matters” line moves below the picture and controls. In sideways iPad view, the 3D picture fits with its slider. |
| 3D yards | More detailed grass, trees, shadows, soil and equipment. The still image gets a sharper redraw. Wood grain and hardware are drawn differently, including smaller gray nail heads, rounded frame edges and new hinges. The sharper still view may cost more time or memory on a real phone. |
| No-dig vs dug | The install day starts by itself on a supported 3D device with normal motion. The concrete is shown three-quarters up the hole with soil packed over it. The illustrated 150 ft job changes from about 47 bags and 1.6 cubic yards of loose soil left over to 36 bags and 1.2 cubic yards. The two-day row, curing clock and 48-hour checklist sentence disappear. The note says the crew checks the ground before quoting. |
| Our build vs prefab | The demonstration goes from 15 to 25 years and starts automatically with supported 3D and normal motion. Store-panel posts are drawn leaning and breaking at the soil line at 19 years in dirt or 21 in concrete. GFS panels weather, and wood pickets may need replacing. The saved-picks summary still sayss 15 years. The breakup dates are assumptions to check. |
| Frost & posts | Wood footing movement is shown smaller. The typical winter now reaches about half the local code depth, down from about two-thirds, and uses ½ in of ground lift per frozen foot. Winters play in a sequence. The visitor keeps the area and typical/hard winter choices and loses the clay/sand switch. The scene exaggerates visible lift. The typical-depth assumption still lacks a Toledo measurement. |
| Gate sag | Shows two butterfly hinges and a dimensioned post latch with a close-up, plus a stop where a raised footing catches the gate. The display distinguishes a clean latch, one that needs adjustment, and one that will not catch using the revised latch clearances, about ¼ in and 0.6 in. Written stiffness is updated for the specified gate post and the revised frost calculation lowers predicted wood-post sag. Check clearances and claims against crew experience. |
| Grade Lab | Pick a sample yard, then choose “Build it the GFS way” to smooth the top line and show the bottom gap closing. Fine controls move under “More.” |
| Vinyl walls | The comparison uses the SS20 post GFS specifies inside its vinyl. The predicted amount of bend changes. It still models the unnamed store post as vinyl alone. Confirm what inserts are typical before using this comparison. |
| Wind | Visitors can choose a new 4×4, a rotted 4×4, or driven steel and switch which face the wind hits. The new scene shows footings turning, rotted posts snapping, or steel bending while intact. The open-fence load calculation now gives about 5 lb/ft for 6 ft chain link at 58 mph instead of 7. The old “80 lb concrete bags, same push” readout goes away. Chain link heights stay at 4, 5 and 6 ft. The post limits are illustrative and assume firm soil. |
| Lifespan | The same displayed ranges gain HUD comparison figures in the notes. Material controls move into one row on the phone and the 3D view shows one bay. |
| Wood movement | The moisture and gap calculator, including pine and cedar choices, disappears. Brochure pages 10 and 27 lose their quick links to it. An old direct link opens the Lab home; older shared picks drop the tool; an older pick stored only in the visitor’s browser still displays the old subtitle without a title. The Wood module drops out of the offline media list and build. |
| 3D · AR | The embedded preview offers Gate shut, Gate open and Gate swinging on gate models. The exported model carries that choice. iPhone Quick Look can keep true scale or allow pinch resizing, with a first-use move/turn/resize guide. The status shows dimensions, and the AR banner adds “Get a free quote.” The shell update brings in the new exporter. Real iPhone animation and quote-button behavior still need checking. |

**Live-only items that would go away.** Wood movement disappears from the tool list, brochure shortcuts, shared picks and offline downloads. Nicholas asked for the Wood removal in the held Lab work. The old concrete-wait display, Frost soil switch, Wind concrete-bag comparison and 15-year prefab playback also go away. [Public Showroom](https://ghareebfence.com/showroom/) · [Nicholas's Wood removal request in the Lab plan](https://github.com/nicholasghareeb99/gfs-website/blob/44d61456caac42cf8be88a14ef9665b256a26c46/docs/fence-lab-plan.md#L405)

## Ballpark, prices and form delivery

- **Ballpark pricing.** The recorded live build and main have identical browser pricing files, price function source and Netlify configuration. Both already include #52's spacing and line-rounding policy. That change rounds eligible runs using the Executive App's spacing rules and rounds individual line amounts to cents. It keeps the 95% to 105% price band rounded to $100 and reuses saved ranges on prior receipts. The original PR explicitly requested Nicholas's approval. The production record establishes which code shipped. Live price data and current settings are separate and were outside the comparison. [Pricing #52](https://github.com/nicholasghareeb99/gfs-website/pull/52) · [Price and email setup](https://github.com/nicholasghareeb99/gfs-website/blob/44d61456caac42cf8be88a14ef9665b256a26c46/docs/BALLPARK-SERVER-PRICE.md)
- **Quotes, contact and booking.** Form field and submission-handler code match between the builds. Showroom shared picks may omit the retired Wood item before a visitor opens the quote form. This audit did not submit a request or verify office delivery. Automatic estimate email still requires provider configuration and customer opt-in. [Price and email setup](https://github.com/nicholasghareeb99/gfs-website/blob/44d61456caac42cf8be88a14ef9665b256a26c46/docs/BALLPARK-SERVER-PRICE.md)
- **Careers.** The Careers files and handler already shipped in the recorded production build. The rollout notes call for the Executive App update on office devices, checking live access rules and verifying office receipt before enabling intake. The public page and deploy record do not show whether the office completed those checks. Job posting metadata was deferred pending the job facts. [Careers #50](https://github.com/nicholasghareeb99/gfs-website/pull/50)

## Held or unfinished work on main

- **Fence Lab.** Nicholas's approval is the release gate. The plan calls for checking the 150-foot material and spoil example against a real job, finding evidence for the exact prefab aging dates and store vinyl inserts, getting local frost measurements and checking the latch clearances in the field. It also lists photographed wood and lighting, real iPhone and iPad speed and memory, the Grade gap label and the Wind takeaway. The proposed all-tools audit script is absent. The stale 15-year recap and old on-device Wood pick are visible issues I reproduced or saw in the built UI. [Lab plan and outstanding checks](https://github.com/nicholasghareeb99/gfs-website/blob/44d61456caac42cf8be88a14ef9665b256a26c46/docs/fence-lab-plan.md)
- **Showroom AR.** The gate and resize controls worked at 390 × 844 in a local browser. A physical iPhone still needs to verify Quick Look gate animation and the quote button. #56 separately asked for Nicholas's go-ahead. [AR #56](https://github.com/nicholasghareeb99/gfs-website/pull/56)
- **Earlier approval notes.** The brochure controls in #44 and offline work in #46 also asked for Nicholas's go-ahead. Those features appear on the current public site. Their public discussions do not record approval or the physical-device checks. The separate 3D viewer release notes call for trying a real saved design link on mobile. [Brochure #44](https://github.com/nicholasghareeb99/gfs-website/pull/44) · [Offline #46](https://github.com/nicholasghareeb99/gfs-website/pull/46) · [3D viewer #43](https://github.com/nicholasghareeb99/gfs-website/pull/43)
- **Older AR exporter.** The separate exporter under `/gfs/` imports two mixed-case names while the build contains lowercase filenames. Fresh public requests for both spellings returned matching cache validators and extracted JavaScript. The case-sensitive local server rejected the mixed-case requests. WEB1 proposes matching the imports to the files. The two production URL spellings are aliases for the same content and do not add a second pair of changed files.
- **Other open work.** Map accessibility work in #42 and form contract tests in #51 are open. The pricing approval and office delivery checks above apply to code already recorded in production. [Map #42](https://github.com/nicholasghareeb99/gfs-website/pull/42) · [Form tests #51](https://github.com/nicholasghareeb99/gfs-website/pull/51)

## File fingerprints

Each build contains 2,538 files. Using the release script's file fingerprint, the reconstructed production package is `4733980662e343c0`, exactly as recorded in the draft build log. Main is `a7a1e992205fd3ad`. Of the two builds, 2,513 files match byte for byte at the same path. The 26 changed paths include 24 edits, one addition and one removal. All 26 are in the Showroom. The other 53 changed Git paths are the Lab plan, three test files and 49 removed source files from an older site build. The current build reads from public/ and those 53 paths do not appear in its output. [Full Git comparison](https://github.com/nicholasghareeb99/gfs-website/compare/b61576bbbdcb94ecd64c7f69ccd6c2f2da20d575...44d61456caac42cf8be88a14ef9665b256a26c46)

The direct public comparison fingerprinted 114 downloaded files. Main matched 110, including 108 HTML pages and both sitemaps. The production build matched 113, including all three downloaded Showroom files. The hidden form shell, processed by Netlify during publication, is the only direct capture that differs from the reconstructed production files. All 245 main tests passed using the locked dependencies. The earlier public crawl also returned 200 for 2,069 file paths from the main build, and captured live HTML referenced all 27 of main's content-hashed stylesheet bundle names. A successful URL establishes presence. A matching body fingerprint establishes exact bytes.

Fresh bulk raw downloads through the workspace returned proxy errors. A separate public fetch reconfirmed the older Showroom scripts and the Wood module. Extracted public Showroom catalog text agreed with main after undoing the fetcher's text encoding. The direct public crawl recorded an HTTP 404 for the new exporter and HTTP 200 for the retired Wood module. The deployment log and the two builds provide the full file-set comparison. I could not independently enumerate the public server's complete file inventory or fingerprint its private running function binaries. [Production publish](https://github.com/nicholasghareeb99/gfence-app/actions/runs/46117626871)

The table uses the first 12 characters of SHA-256. “Live bytes” means a saved public response body was checked. A status confirms the URL only. The other fingerprints come from the two builds.

| Path | Production build | Main build | Extra live check |
| --- | --- | --- | --- |
| `/showroom/app.css` | 5fa260ee36f1 | 51755489c74a | Fresh extracted text |
| `/showroom/app.js` | 52f21814cde2 | 3d60260b10c2 | Live bytes |
| `/showroom/ar-export.mjs` | Absent | 9a842f0cb52f | HTTP 404 |
| `/showroom/ar.mjs` | b5ed8d85d44c | f616d3ff3e04 |  |
| `/showroom/brochure.mjs` | 22d7f070539c | 59652ee21482 |  |
| `/showroom/build-plan.mjs` | 6fa01d76382a | be6fa240fadc | Fresh extracted text |
| `/showroom/build3d.mjs` | 055b22277f31 | d8cc6131ec9b | Fresh extracted text |
| `/showroom/dig-plan.mjs` | 70bd3bb74a32 | cd714805795e | Fresh extracted text |
| `/showroom/dig3d.mjs` | 805b3420f94f | 5339e750f314 |  |
| `/showroom/frost-plan.mjs` | c11b404a91b0 | 172f1aaf255a | Fresh extracted text |
| `/showroom/frost3d.mjs` | b74a077dcc14 | 40277dbeb9d5 |  |
| `/showroom/gate-plan.mjs` | 89d93cf0f68c | 772982524650 | Fresh extracted text |
| `/showroom/gate3d.mjs` | b03a43537b97 | 67f7f9d225c7 | Fresh extracted text |
| `/showroom/gradelab.mjs` | d73ed11ef683 | 26e121f75a4d |  |
| `/showroom/index.html` | f30d6b2eb275 | b89fa36f9f3f | Live bytes |
| `/showroom/lab.mjs` | 3527294ff838 | 41b457419d7c | Live bytes |
| `/showroom/lab3d.mjs` | d1922ac7f4b3 | b56b6f5bbfe8 |  |
| `/showroom/life3d.mjs` | f64b961ea08d | 125e66a16dfe | Fresh extracted text |
| `/showroom/sw.js` | bfa470e63840 | e435060324c5 | Fresh cache version |
| `/showroom/ui.mjs` | 17d6777219a6 | e3f462322953 |  |
| `/showroom/vinyl-plan.mjs` | 06734ff43fd1 | 765bc0d0a060 | Fresh extracted text |
| `/showroom/vinyl3d.mjs` | 06e801b104d8 | d62b3c7a03a6 |  |
| `/showroom/visit.mjs` | 0b771d6687e7 | bfcfafcdb3ab |  |
| `/showroom/wind-plan.mjs` | a465a9381f1a | 1a2b8e9d0c2c | Fresh extracted text |
| `/showroom/wind3d.mjs` | 51cd45966bf8 | a7a322bdc8a7 |  |
| `/showroom/wood3d.mjs` | 544939b05dde | Absent | HTTP 200 and extracted text |

For the Netlify-generated form shell, the live body fingerprint starts with `2e39daf68925` and both locally built bodies start with `9cd8ce5c8a9c`. [Release fingerprint method](https://github.com/nicholasghareeb99/gfence-app/blob/a18f3c8/scripts/pipeline/website-deploy.mjs#L124-L149)
