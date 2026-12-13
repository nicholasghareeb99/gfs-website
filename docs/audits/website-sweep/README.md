# Public website walkthrough • December 13, 2026

**Fix the wood FAQ first.** It invites homeowners to ask for staining as part of a fence installation. The next priorities are getting visitors back from a bad link, keeping quote controls visible and correcting the product and warranty wording.

Local build of [7df7c1ff](https://github.com/nicholasghareeb99/gfs-website/tree/7df7c1ff9c4b38a6b0d535952084794c9de6f5d7). Report only. No live forms, leads, messages or changes to the site. Open any picture to see the full screen. Source paths below start at `public/`.

## P1 · A service the company does not offer

**1. The wood FAQ says yes to staining.** At 390 × 844, open `/fences/wood/`, scroll to “Good questions. Clearer answers.” and expand “Can staining be included without promising an exact date?” The answer starts “Yes. The scope can name the finish, surfaces and preparation”. The same offer appears in the FAQ data for search engines. Remove the offer in both places. Advice homeowners can follow themselves is useful.

[Phone picture](stain.jpg) · [Wood FAQ, line 232](../../../public/fences/wood/index.html#L232) · [Search copy, line 121](../../../public/fences/wood/index.html#L121)

## P2 · Wrong destination, missed taps or misleading product information

**2. A bad link can lead to a second missing page.** At any tested size, request `/fences/old-style/` and serve the site's 404 page at that address. Tap **Fence Guides** in the footer. The next request is for `/fences/old-style/guides/` and returns another 404. The FAQ, Why Choose Us, Privacy, Terms and motion script have the same relative-path problem. Opening `/404.html` directly masks it. Use site-root paths for these links and the script.

[Footer](nested-footer.jpg) · [After the tap](nested-error.jpg) · [404.html, line 222](../../../public/404.html#L222), [336–338](../../../public/404.html#L336), [355](../../../public/404.html#L355), [380](../../../public/404.html#L380)

**3. The center fold cuts across the quote buttons.** Open `/fences/chainlink/` or `/fences/split-rail/` at 626 × 890 without scrolling. Both **Request a free quote** and **Plan a ballpark** span y 429–485. The simulated hinge hides rows 437–452. Fence Studio's **Catalog details & refresh** is split too. Turn to 890 × 626 and open `/fences/cedar/`. The vertical hinge splits the heading and **See our project photos** link. Scrolling can move controls past a horizontal gap. It cannot move a centered label out of a vertical gap. Keep a whole action and its label in one pane.

[Chain link](hinge-chain.jpg) · [Fence Studio](studio-tall.jpg) · [Cedar](hinge-cedar.jpg) · [Chain link, line 279](../../../public/fences/chainlink/index.html#L279) · [Split rail, line 279](../../../public/fences/split-rail/index.html#L279) · [Studio, line 272](../../../public/fence-studio/index.html#L272) · [Cedar, line 269](../../../public/fences/cedar/index.html#L269)

**4. The phone bar receives taps meant for project photos.** Start at the top of `/fences/pet-fencing/` at 390 × 844. **Explore our work** starts at y 760. Its center at (195, 788) falls in the fixed quick actions bar, which starts at y 780. At 466 × 678 on `/fences/cedar/`, **See our project photos** has the same problem near (126, 621). The browser identified the bar at both points. No call was placed. Scroll down a little to expose the links. Hide the bar while it covers the main actions or reserve space for it.

[Pet fencing](bar-phone.jpg) · [Cedar](bar-fold.jpg) · [Pet fencing, line 268](../../../public/fences/pet-fencing/index.html#L268) · [Cedar, line 269](../../../public/fences/cedar/index.html#L269) · [Fixed position, lines 387–395](../../../public/assets/css/site.css#L387) · [Bar height, lines 19–22](../../../public/assets/css/header-quote-chooser.css#L19)

**5. Showroom Back covers part of the yard button.** At 390 × 844, open Showroom → Styles → Vinyl → Kingston Privacy. Scroll until the Brand value is centered in the screen. **Place it in the yard** spans x 18–204 and y 17–63. Tap its left icon at (38, 33). **Back to styles** gets the tap and closes the detail. Moving the page a little or tapping the words works. Give Back its own strip above the scrolling content.

[Overlap at upper left](brands-phone.jpg) · [styles.mjs, lines 168–173](../../../public/showroom/styles.mjs#L168) · [app.css, lines 284–291](../../../public/showroom/app.css#L284)

**6. Brand names are visible and warranty wording varies.** At 390 × 844, open `/fences/compare/` and read Ornamental aluminum. It says “Elite lifetime + our 3-year workmanship”. Open FAQ → “Does every job include a workmanship warranty?” It describes **limited** lifetime warranties. In Showroom → Vinyl → Kingston Privacy → Build specs, the Brand and Warranty rows both name Homeland. Use generic material names and the confirmed limits of coverage wherever the same offer appears.

[Comparison](warranty.jpg) · [FAQ](faq.jpg) · [Showroom](brands-phone.jpg) · [Compare, lines 282–283 and 297–298](../../../public/fences/compare/index.html#L282) · [FAQ, lines 308 and 334](../../../public/faq/index.html#L308) · [Showroom data, line 1](../../../public/showroom/data.json#L1) and [specs, line 183](../../../public/showroom/styles.mjs#L183)

Other places to check in the same edit include the following.

- [Home 671](../../../public/index.html#L671), [aluminum 276–277](../../../public/fences/aluminum/index.html#L276), [brochure 281](../../../public/brochure/index.html#L281), [reader 281](../../../public/brochure/read/index.html#L281) and [cedar versus vinyl 329–331](../../../public/blog/cedar-vs-vinyl-fence-ohio/index.html#L329) name product lines. Extracted text also contains brand names in the main brochure and the aluminum, vinyl privacy, open styles and privacy styles booklets.
- [Vinyl 278](../../../public/fences/vinyl/index.html#L278) and [wood 232](../../../public/fences/wood/index.html#L232) name manufacturers in source links. Showroom's Horizontal style names Slipfence posts. [Why Us 294](../../../public/why-us/index.html#L294) names Trex while **declining** composite work. [Picture of that distinction](trex.jpg)

**7. Three Showroom taps do nothing on a folded phone.** At 466 × 678 in Chromium and WebKit, enter `/showroom/#styles`, dismiss the introduction, select Vinyl and let the first card settle. Tap **Kingston Privacy** at (233, 353), **3D** at (233, 501) and **Blueprint** at (351, 501). All six taps across the two browsers landed on the scrolling strip behind the card. The URL stayed at `#styles` with no details or viewer. The same title opened at 390 × 844, 820 × 1180 and 1440 × 960 in Chromium. This happens even with normal motion, without a simulated hinge.

The centered card was still shifted 0.169492 pixels behind the strip in depth. The strip's click handler exits when the target has no enclosing card. Check the centered tile's depth and verify the actual tap target at fractional widths.

[Screen after the three taps](tap-fold.jpg) · [styles.mjs, lines 36–44](../../../public/showroom/styles.mjs#L36) and [133–138](../../../public/showroom/styles.mjs#L133) · [app.css, lines 252–257](../../../public/showroom/app.css#L252)

## P3 · Expectations and first load

**8. Some lines promise a result without supporting it.** At 390 × 844 read the first slide on Home, the introduction to Fence Care and “Why it does not stop us” in Winter Fence Installation. “The fence doesn’t heave” sounds absolute. The care guide credits twenty minutes per season with a 15-to-30-year difference without evidence. The winter guide says “temperature stops mattering” before explaining how hard cold affects vinyl. Describe reduced risk, routine upkeep and weather limits without promising a lifespan or a weatherproof schedule.

[Home](heave.jpg) · [Care](life.jpg) · [Winter](winter.jpg) · [Home, line 233](../../../public/index.html#L233) · [Care, line 277](../../../public/guides/fence-care/index.html#L277) · [Winter, lines 289–291 and 387](../../../public/guides/winter-fence-installation/index.html#L289)

**9. The largest height disappears from the style card.** At 390 × 844, choose Showroom → Styles → Vinyl. Kingston Privacy shows “4 · 5 ·…” on the card. The full “4 · 5 · 6 ft” takes 101 pixels and gets 69. At 466 × 678 the cell gets 90 pixels and still loses the unit. The full list is in Build specs when the card opens. Allow a second line or shorten the separators.

[390 wide](tile-phone.jpg) · [466 wide](tap-fold.jpg) · [Height entry, line 91](../../../public/showroom/styles.mjs#L91) · [Clipping, lines 271–274](../../../public/showroom/app.css#L271)

**10. Ballpark has the slowest first screen of the three lead pages tested.** Open each page three times, each in a fresh Chromium context at 390 × 844 with 750 kbps down, 256 kbps up, 300 ms latency and no CPU slowdown. Median time to paint the largest visible element was **4.96 s** on `/quote/ballpark/`, **2.80 s** on `/quote/form/` and **2.44 s** on Home. The measured element on Ballpark was the heading in all three runs. Inspect the font and initial resource timing before attributing this to any one script. Local timings cannot predict a particular visitor's wait.

[Measured runs](timing.jpg) · [First screen](3g-price.jpg) · [Ballpark heading, line 238](../../../public/quote/ballpark/index.html#L238) · [Length control, line 266](../../../public/quote/ballpark/index.html#L266) · [Script, line 726](../../../public/quote/ballpark/index.html#L726)

## What passed and what was simulated

- **245 page views.** Chromium at 390 × 844, 820 × 1180, 466 × 678, 890 × 626, 626 × 890, 844 × 390 and 1440 × 960. The two open Duo views used a simulated 16-pixel gap starting at 437 on the long axis. The dark band in pictures marks the gap. No page was wider than its viewport. All sizes were simulated in a browser.
- **35 destinations per size.** Home, fence index and all 11 fence subpages, quote landing, detailed quote, visit booking, ballpark, gallery, reviews, service areas and Toledo, financing, permits, FAQ, about, careers, contact, blog and Ohio cost article, guides and fence care, 404, Showroom Styles, Fence Lab and Fence Studio. The gallery's aluminum filter and photo, Lab's vinyl tool and Studio's 3D scene opened at each size. The open Duo book view turned to page two. The shared viewer was served locally from the app's customer build at `0735e45c`. Catalog and map responses were simulated. An empty sample photo slot does not establish that a live photo is missing.
- **35 successful mock submissions.** Detailed quote, visit, contact, ballpark and careers each produced one local record per size. Quote, visit, contact and ballpark used WebKit at 390, 820 and 844 wide and Chromium elsewhere. Careers used Chromium. Blank required fields and a malformed phone produced errors. A Sunday visit was rejected with a clear message. On the detailed quote, Chain Link disabled 8 ft and accepted 6 ft. Pool fencing was selectable. The simulated 100 ft Cedar Privacy 6 ft Dug price matched the mock service's $4,000–$4,400 range at all sizes. This checks display consistency only. No external submission or email.
- **Business facts.** The public text and structured-data checks found no private number, obsolete address or old mailbox. The listed business number is (419) 214-2107 with a text link. The email is nick@ghareebfence.com and the office is 5242 Tractor Rd Suite C, Toledo, OH 43612. The published schedule, founding year and service region agree with Monday through Saturday 8 AM–6 PM, closed Sunday, 2022, Toledo metro, Northwest Ohio and Southeast Michigan.
- **Scope and prices.** Beyond the staining offer above, no other requested exclusion appeared as a service offer in the pages checked. The scan included locust, barbed and razor wire, chain link over 6 ft, sealing, automatic openers, snow fence, electric and invisible dog fences, wrought iron, composite and farm fencing. Homeowner care tips, local restrictions and explicit refusals were counted separately. No 48-hour concrete wait or internal cost, margin or labor breakdown surfaced in the customer walkthrough.
- **Reviews.** All 115 sampled quote elements outside the reviews page matched passages on that page after normalizing spaces and quotation marks. All 26 Showroom entries passed the repository's wording and attribution check. No independent original review export was available to certify the source page.
- **Links, media and search.** Scanned 108 built HTML files. All 100 sitemap pages had distinct titles and descriptions and exactly one main heading. The four shells without a description or heading are excluded from the sitemap and either marked noindex or under the blocked Showroom path. Checked 2,002 same-site path and fragment combinations against local files and page IDs at their normal addresses, excluding the proxied viewer. All 1,589 referenced image files read successfully in an image metadata check. External destinations and production-only redirects remain unverified. The 404 failure required serving the page at a missing nested address.
- **25 of 25 focused tests passed.** Business facts, SEO, Showroom review wording and website form contracts. No production accounts, analytics, lead deliveries or live forms were used.
