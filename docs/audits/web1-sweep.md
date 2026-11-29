# Website sweep

**November 29, 2026** · [Live site](https://ghareebfence.com/) · [Source reviewed](https://github.com/nicholasghareeb99/gfs-website/tree/44d61456caac42cf8be88a14ef9665b256a26c46)

## What Nicholas should know

The business phone, address, hours and founding year checked out. One important difference needs Nicholas’s review before the site is released. The live Fence Lab’s **No-dig vs dug** tool says GFS waits about two days for concrete. GFS does not require that wait. The repository already omits it. The live Lab also has a **Wood movement** tool missing from the repository. Publishing the repository as it stands could remove that tool.

## Pages and links

The sweep covered the 100 sitemap pages and ten additional HTML routes on the live site and the local Netlify build. These included the Showroom, review page, 3D viewer and its entry links, branded 404, form-registration page, and the public front doors for admin, portal and shared pages. The local build command is `npm run build`. It copies the editable `public/` pages into `dist/`, applies the shared navigation and page corrections, and bundles the stylesheets. The wording, photo sizes and initial estimate buttons are applied in this build step so the pull request can leave the existing marketing templates with embedded browser configuration untouched.

| Check | Result |
| --- | --- |
| Live pages | All 110 routes returned HTTP 200. A made-up URL returned HTTP 404 and displayed the branded missing-page screen. |
| Same-site links and assets in live HTML | All 2,140 distinct URLs returned 200. All 228 links to a named part of a page reached an existing target. |
| Older links | All 56 tested legacy page addresses redirected to the intended page. The slashless Showroom, brochure and quote addresses also worked. |
| Final build | 2,144 distinct same-site HTTP URLs in the HTML. All 1,795 distinct served paths checked, including the repaired AR dependencies, returned 200. All 228 fragment targets and all 104 canonical page addresses matched. |
| Brochures | All seven PDFs opened, 324 pages in total. Both versions of every one of the reader’s 92 page images loaded on live and locally. The PDFs contain the public office number. |
| Links to other sites | 162 of 201 destinations returned 200. The other 39 are listed below by cause. |

**Links that need another check.** Google Maps rate-limited 28 requests. Facebook rejected two and the proxy could not open two YouTube destinations. Five government or permitting links denied access. The Rockwood permit office timed out and Lake Township zoning returned a temporary server error. None of the 201 returned a confirmed missing-page response. Those 39 links retain their original destinations.

The Showroom’s offline startup list differs between live and source. All 31 entries in the live list returned 200. All 32 entries in the build exist locally, including its newer AR module.

The public 3D viewer also requests an optional staff diagnostic module. The website catches its absence. The viewer is shared with the Executive app and pinned by file hash. The two filename fixes in this PR are in the separate, cached AR exporter under `/gfs/`. Their letter case now matches the shipped files. A test exports a sample post to a USDZ archive on a case-sensitive filesystem.

## Business facts and wording

The live HTML, structured business records and published page-text overrides agreed with the source on the details below.

- **Phone** — (419) 214-2107. All 518 telephone links and 103 structured phone entries used this number.
- **Address** — 5242 Tractor Rd Suite C, Toledo, OH 43612. All 88 structured address entries matched. Neither retired address appeared in visible site copy.
- **Hours** — Monday through Saturday, 8 AM to 6 PM. Closed Sunday. All 54 structured hours records matched.
- **Founded** — 2022, including the home page’s business record and the About page.

The site offers chain link up to 6 feet. The prohibited wood species and barbed wire did not appear as products for sale. Where a local rule prohibits wire, the site describes the rule.

The estimate buttons now say “Start a fence estimate” or “Start estimate.” Some jobs need review before GFS can give a price, so the former 60-second price promise did not fit every customer. The old wording appeared in the repeated navigation across 103 HTML files. Contact, About, Why Us and two guides also made promises about response times, reviews, other contractors or future fence performance that the site could not substantiate. The revised copy tells customers what they can ask for and what GFS will do.

## Quote and Showroom

The responsive pass covered 110 routes at each size on live and on the local build, 660 page visits in total. Phone WebKit ran at 390 × 844, tablet WebKit at 820 × 1180, and desktop Chromium at 1440 × 960. No page made the whole document scroll sideways, and no primary control label was clipped. A few direct browser visits needed a retry. All 660 eventually returned 200. The hidden Netlify form-registration page was intentionally blank.

- **Navigation.** With ordinary motion settings, mobile WebKit opened the menu and locked the page, but left the drawer offscreen. The touch menu now appears immediately. On the final build, a tap opened it, expanded eight fence-style links and closed it, returning focus to the menu button. Desktop retained its slide.
- **Detailed quote.** Switching from an 8-foot fence to chain link cleared the height and disabled 8 feet. Selecting 6 feet made the form valid. The booking form rejected Sunday and accepted a weekday.
- **Ballpark.** We opened the map and switched back to manual length. The calculator warned at 2,300 feet, accepted 120 feet and offered chain link at 4, 5 or 6 feet. With no published price available it offered a quote request. We reached the enabled final action in all three flows on all six site/device combinations. We stopped before submitting. No live lead, email, or price transaction was created.
- **Brochure.** On phone, we turned to page 2, jumped through Contents to Wood and cedar on page 7, saved and removed a pick, and searched “cedar,” which returned 37 pages. This PR fixes the misspelled confirmation when a pick is removed. The QR codes checked led to the public quote page or customer portal. The printed brochures use the public business phone and contain no claim about a required concrete wait. The separate “Send my picks” form also reached its final button locally. A later live check of that form was blocked by a network proxy error.
- **Fence Lab.** The eight tools available in the build opened on the phone. All nine live tools opened, including Wood movement. The Wind tool offered chain link at 4, 5 and 6 feet. Opening and using the controls in an emulator does not measure fence strength or prove a model’s assumptions.

## Page speed, images and movement

Largest contentful paint (LCP) measures when the largest visible text or image appeared. Cumulative layout shift (CLS) measures how much content moved without the visitor doing anything. Lower is better for both.

These cold Chromium readings show **live / local candidate** LCP in seconds. Performance profiles were 390 × 844, 820 × 1180 and 1440 × 900. Each cell comes from one visit per version on a shared test machine. A public connection and a local file server have different delivery times, so use the repeat tests below to compare the edits.

| Page | Phone | Tablet | Desktop |
| --- | ---: | ---: | ---: |
| Home | 0.68 / 2.78 | 3.50 / 2.05 | 2.33 / 4.10 |
| Quote hub | 1.37 / 2.70 | 1.39 / 0.98 | 1.46 / 2.50 |
| Ballpark | 2.57 / 1.51 | 1.82 / 4.52 | 1.79 / 2.87 |
| Wood fencing | 1.99 / 0.95 | 3.72 / 0.94 | 1.82 / 1.76 |
| Leave a review | 1.84 / 0.92 | 2.90 / 0.94 | 2.58 / 1.42 |
| Public brochure reader | 1.71 / 0.88 | 1.48 / 0.74 | 2.52 / 0.68 |
| Showroom | 1.40 / 1.02 | 6.22 / 0.71 | 11.98 / 0.33 |

**Repeat tests.** On the same local server with a 10 Mbps connection and 50 ms latency, the median of three cold visits on each build went from 1.61 to 1.47 seconds for the tablet home page and from 1.24 to 1.14 seconds for the phone quote hub. Runs alternated between original and candidate. These are browser measurements. Customer traffic and physical-device timings were outside the test.

**Movement.** The desktop ballpark step buttons appeared late and pushed the form down. Delaying the script reproduced an 84-pixel jump. Including the buttons in the initial page reduced that jump to zero. The highest live CLS observed across the representative tests was 0.026 on the desktop ballpark page. The local candidate peaked at 0.007 in those tests. The review page now reserves space for its lead image, and the Showroom splash logo keeps its proportions.

| Download | Before | After |
| --- | ---: | ---: |
| Home hero on tablet/desktop | 529 KB | 211 KB |
| Wood page hero on tablet/desktop | 630 KB | 261 KB |
| Quote hero on phone | 422 KB | 188 KB |
| Public brochure hero on phone | 531 KB | 249 KB |
| Narrow cedar and vinyl cards, four checked on phone | 192–320 KB each | 52–79 KB each |

Sizes are decimal KB. The PR also replaces the review page’s 628 KB logo request with a small existing logo. In six fence families the browser now knows the actual width of paired photo cards. On a 390-pixel phone with a 3× display, a 155-pixel card requests the existing 480-pixel picture.

**Images still worth watching.** The original build contained 2,191 raster images, including 291 over 500 KB. Three of the biggest source JPEGs (two 2.44 MB files and one 1.59 MB strip) had no references in the published HTML, scripts, JSON or XML. The Showroom’s 92 normal pages total 8.61 MB. The separate zoom pages total 14.80 MB. Those images remain available for reading and zooming.

On the phone, one original brochure search downloaded 3.65 MiB for 43 small previews. Search, Contents, style details and saved pages now request smaller images as they come into view. A 54-pixel search tile requests 162 pixels on a 3× screen. Tests checked the requested size, the display in all four places, recovery after an image request failed, and offline reading from the cache. A proxy error blocked the direct check of the live Netlify image service, so the production byte savings for these previews are unknown.

**Full-build speed check.** We also measured the opening view of every local page in Chromium, with reduced motion and no network or CPU throttling. Of 110 routes, 107 displayed measurable content. Two redirected immediately and one registers a hidden form. In this short test, the time by which 95% of pages showed their largest item was 0.39 seconds on phone, 0.43 on iPad and 0.45 on desktop. The slowest readings were 1.06 seconds on phone (Fence replacement), 0.96 on iPad (Home) and 1.18 on desktop (Pool fencing). The largest shift was 0 on phone and iPad and 0.020 on desktop (Fence comparison). Measurements ended 750 milliseconds after load.

The full live layout sweep had already finished when the test network began returning HTTP 503 for several unrelated sites, including GitHub. This blocked the later all-page live speed run. The earlier live measurements above are available, including 6.22 seconds on iPad and 11.98 seconds on desktop for the Showroom. Those two readings merit a repeat on a physical device.

## Fence Lab items for Nicholas

- **No-dig vs dug.** Correct the live-only two-day concrete wait. Decide which version of the Lab to keep, including the live-only Wood movement tool, before the next release.
- **Gate posts.** Review the claim that a driven gate post “doesn’t lean or heave.” Soil, installation and site conditions matter to that claim.
- **Frost and vinyl displays.** Confirm the ground-depth assumptions and the basis for the comparison with unnamed store-bought vinyl. A homeowner should be able to tell which figures are examples for a particular yard.

These findings are for Nicholas’s review. This PR contains no Fence Lab content edits.

## Verification

We compared all 2,542 build files with the version used in the final browser checks. Every file matched byte for byte except a line ending in the admin entrance page. Its HTML content matched. The candidate was built from source, the internal link and fragment checks were rerun on its served output, and all 247 Node tests passed. Browser geometry and pre-submit interaction checks used synthetic inputs. Private admin and customer records, physical AR placement, live submission and message delivery were outside the sweep.
