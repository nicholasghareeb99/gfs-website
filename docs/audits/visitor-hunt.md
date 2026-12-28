# Visitor hunt · December 27, 2026

**Fix the length field first.** On a slow start, a customer can type 151 feet, still see 151, then get stopped at Send because Ballpark thinks the length is zero. A returning visitor can also bring in a new measurement and get an old one. Both reproduced at all five sizes.

**20 of 20 ordinary journeys finished.** Each saved one estimate and one linked visit request. No duplicated office record or conflicting range surfaced. One simulated service fault produced a false confirmation. There is no evidence that fault has happened to a live customer.

Report only. Tested [the reviewed #93 build](https://github.com/nicholasghareeb99/gfs-website/tree/08a093879bc332757a333ebd801c8aba95094218) locally. File and line numbers below refer to that revision under `public/`. Pictures show local tests at 390 × 844. Gray blocks hide test references.

**How to read “live”** — I compared public files served by ghareebfence.com with this build. “Live code” means the relevant script, rule or markup matched. All interactions and timings came from the local build. Booking availability and tracking files differ online. The test hours were made up.

## Where a request can go wrong

### 1. A length entered early can block Send

[151 visible](visitor-hunt/390-length.png) · [Error at Send](visitor-hunt/390-length-error.png)

1. Open Ballpark with the calculator script delayed. Type 151 in the visible length box before the controls finish loading.
2. Choose Cedar, fill in the contact details and tap **Unlock My Price**.
3. The form asks for a length greater than zero. In 5/5 runs the display held 151, the calculator held 0 and nothing was sent. Editing the last digit restored 151 internally and allowed one request.

**Live code.** `quote/ballpark/index.html:271`, `assets/js/ballpark.js:1535–1545, 5419–5429`. The listener misses an earlier edit. On startup, feed an already typed value through the same validation and update as a keystroke. Keep an older draft from replacing it.

### 2. The saved project wins over a new measurement or photo

[New measurement](visitor-hunt/390-new-feet.png) · [Old length](visitor-hunt/390-stale-feet.png) · [Vinyl selection](visitor-hunt/390-vinyl.png) · [Cedar restored](visitor-hunt/390-material.png)

1. Leave a 255-foot Cedar draft in the same tab. Go home and choose **Estimate this length** in Quick measure.
2. The link carried 140 or 143 feet. Ballpark showed 255 in 5/5 runs.
3. From Gallery, filter to Vinyl and follow the estimate link. Cedar and 255 feet came back in 5/5. A brief resume notice appears, but there is no choice between projects. With a fresh tab both entry points worked.

**Live code.** `assets/js/mini-tools.mjs:66–67`, `assets/js/project-gallery.js:15–19`, `assets/js/ballpark.js:4675–4678, 4694–4706, 5181–5189, 5419–5429`. Restoring the draft is intentional. When the two disagree, offer **Use new measurement** or **Continue saved project**, with the equivalent choice for material. Preserve any drawing until the customer chooses.

### 3. A generic success page can look like a receipt

[Confirmation with zero saved requests](visitor-hunt/receipt.png) · [Ordinary connection loss for comparison](visitor-hunt/390-offline.png)

Complete the detailed quote form and send during a simulated service fault that returns a generic success page without accepting the form. All five screens said the request was received. The test intake had zero records. A single tap also reproduced it. Ordinary connection loss showed a useful retry message.

**Live success check, simulated fault only.** `assets/js/leads.js:385–389, 815–824`. The deployed file differs elsewhere but uses the same success check at lines 381–385. Confirm a recognizable provider acceptance or verify the existing reference before showing “received.” If acceptance is uncertain, keep the reference and show “Waiting for confirmation” with a safe retry. Office processing may finish later.

### 4. Back asks the customer to unlock an estimate again

[Unlock button and receipt together](visitor-hunt/390-back-clear.png)

Send Ballpark, open **Request a visit for this project**, then go Back. The old answers and receipt return with **Unlock My Price**. In five settled runs tapping it again unchanged left the total at one submission. Back after sending the visit also left the original two records intact in 20/20 journeys.

**Live code.** `assets/js/ballpark.js:2230–2234, 2259, 5151–5170, 5419`, `assets/js/request-flow.js:70`. The saved inputs come back without the matching result view. Restore the received state for that same unchanged reference and offer **View range** and **Edit project**.

### 5. An unsent change still says the range is ready

[Two conflicting instructions](visitor-hunt/390-amend.png)

After receiving a range for 150 feet, change to 200. In 5/5 runs the page said both “Your price range is ready” and “Send your project update to see its range.” The original was received. The change needed another send. Explicitly sending the update produced the revised range.

**Live code.** `assets/js/ballpark.js:1258, 2280–2294`. When the answers differ from the accepted version, replace the ready message with “Changes not sent yet” until the update succeeds.

### 6. A distant address gets no heads-up

[Example location in the address field](visitor-hunt/seattle.png)

Enter a made-up Seattle, WA 98101 street address. The detailed quote accepted it by keyboard at all five sizes. Five Ballpark journeys also proceeded to a visit request for that location. A visit request still requires staff confirmation.

**Live fields, coverage decision for the owner.** `quote/form/index.html:334`, `assets/js/leads.js:317–332, 886`. If travel is limited, tell visitors that the office will check coverage before confirming a trip. Avoid rejecting a ZIP until the owner confirms the boundary.

## Reading and using the site

### 7. Two sliders have no spoken name

[Quick measure](visitor-hunt/390-sliders.png)

Tab to the two home Quick measure sliders and inspect their accessible names. Chromium exposed a slider and number but no Width or Depth name in 5/5 sizes. A keyboard user can change the number without knowing which dimension it controls.

**Live code.** `assets/js/mini-tools.mjs:22–24, 37`. Point each label explicitly at its input, move the output beside the label and expose the current value in feet.

### 8. Large text clips the heading and estimate button

[Home at double text size](visitor-hunt/390-promise.png)

Double the computed text sizes and scroll to “Local care.” At 390 and 430 pixels wide, “communication” runs past the screen. At 390 the fixed bottom row also cuts off **Start estimate**.

**Live CSS rules.** `index.html:509`, `assets/css/home-experience.css:89`, `assets/css/header-quote-chooser.css:21–24`. Allow long words to break, let button text wrap, use a minimum height and reserve the actual row height below the page.

## Slow phone

Medians of three cold starts per page. LCP measures when the largest visible content appeared. Lab INP estimates the slowest response to input. CLS measures unexpected layout movement. Lower is better. Useful targets are 2,500 ms, 200 ms and 0.1 respectively.

| Page | LCP (ms) | Lab INP (ms) | CLS |
| --- | ---: | ---: | ---: |
| Home | 1,800 | 120 | 0 |
| Wood | 1,676 | 88 | 0 |
| Gallery | **3,632** | 80 | 0 |
| Ballpark | 1,240 | **464** | 0.021 |
| Book a visit | **2,584** | 64 | 0 |

### 9. Gallery and booking wait for the top photo

[Gallery](visitor-hunt/photos-loaded.jpg) · [Booking](visitor-hunt/book-loaded.jpg)

Open each page cold and wait before touching it. Gallery took 3,544–3,760 ms and booking took 2,560–2,584 ms. The header image was the largest element each time. No large layout jump appeared.

**Same live image candidates, local timings.** `gallery/index.html:275`, `quote/book/index.html:243`. Give the first visible image high fetch priority, check the selected mobile file size and defer competing offscreen photos. Remeasure before changing other images.

### 10. Opening all fence styles feels slow

[Style chooser](visitor-hunt/390-all-picker.png)

Open Ballpark fresh, open and close the menu, type 151 and open the unfiltered chooser. The slowest responses in these runs were 328, 464 and 544 ms. The chooser builds the whole grid together.

**Live code, local timings.** `assets/js/ballpark.js:1796–1808, 1913–1942`. Paint the dialog and first visible cards first, then fill in the rest. Profile the tap again to check how much the grid contributes.

## What held up

- **Four ways in, five sizes each.** A simulated Google ad opened Home, Maps opened Contact, Facebook opened Gallery and an untagged text link opened Wood. At 390 × 844, 430 × 932, 466 × 678, 820 × 1180 and 1440 × 900 each route reached the wood page, photos, Ballpark, visit request and intercepted call. Some transitions used direct local navigation. Five additional runs followed the actual Home → Wood → Gallery → estimate links.
- **Changing answers.** Switched 90 to 151 feet, Cedar to Wood Privacy, height, both gate counts, removal and old material, yard notes, name, phone, address, email, contact method, best time, timeline and free text. Changed the visit day and hour. All four contact fields carried through in 20/20. The call action targeted (419) 214-2107 every time.
- **Range consistency.** The displayed range matched the test pricing response and saved value in 20/20. Five emailed-copy tests matched the screen and stored copy, and the attachment had a PDF header. No discrepancy appeared for those inputs. Rates were synthetic.
- **Mistakes and retries.** A malformed phone stopped all 20 sends and marked the field invalid. An [oversized test photo](visitor-hunt/390-photo.png) was removed with a clear explanation and sending without it worked at every size. Two early 466 × 678 runs hit finding 1, so Back and photo were repeated once the controls were ready.
- **No signal and double taps.** Disconnecting before Send preserved the details. Reconnecting and retrying saved one request in 5/5. Dropping the reply after the office mock saved, double tapping and retrying led to two or three attempts with one ID and one stored record in each run. Repeat delivery of external notifications remains unverified.
- **Keyboard and links.** Completed the detailed quote using only the keyboard at every size. Tested menu and chooser dismissal, focus return and photo navigation. Inspected Chromium names and roles on seven pages at five sizes. The two sliders above were the unnamed controls found. No dead button surfaced in the journeys.
- **Site sweep.** 110 built HTML pages at five widths gave 550 default-size checks without page-width overflow. All 600 local paths from 10,443 link occurrences resolved. All 1,657 local image references had files. The showroom handles its AR shortcut in script. This checks local destinations, not every external link or device action.
- **Business details.** No contradiction found in the checked pages and business-fact tests for Monday–Saturday 8 am–6 pm, 5242 Tractor Rd Suite C, Toledo, OH 43612, (419) 214-2107, nick@ghareebfence.com or since 2022. No private customer details seen in the inspected public views.

## Test conditions and limits

Local production build, Chromium 156, repository service mocks, fictional visitors and test schedules. The existing unit suite passed 350/350. Slow runs used 390 × 844 at double pixel density, 4× CPU slowdown, 150 ms latency, 1.6 Mbps down and 0.75 Mbps up. Browser performance observers recorded LCP before interaction, the largest shift session excluding recent input, and the longest Event Timing duration grouped by interaction ID in short sessions. These are lab samples, not real visitors’ 75th percentiles. Pictures show the screens, not elapsed time.

Large text was simulated by doubling computed font sizes. Accessibility checks used the browser tree and keyboard. Physical phones, spoken VoiceOver or TalkBack, OS text settings, live ad attribution, real map drawing, actual delivery, owner availability, production prices and live calls remain unchecked. No live form, calendar, email or telephone action was taken.
