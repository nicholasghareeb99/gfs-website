# Reading fence requests in siteHits

Use the existing Firestore collection `siteHits`. The names in the first column are reporting names. Count each matching document once.

| Fencebot name | Existing fields | Meaning |
| --- | --- | --- |
| call_tapped | `t=cta`, `label=call` | A visitor tapped a phone link. The site cannot tell if anyone answered. |
| ballpark_completed | `t=lead`, `label=ballpark-quote-tool` | The site received a new Ballpark form, including requests that need review. |
| estimate_requested | `t=lead`, `label=website`, `path=/quote/form/` | The site received a detailed estimate request. Keep messages from `/contact/` separate. |
| visit_requested | `t=booking` | The site received a visit request, either on its own or linked to a project. The office still confirms the time. |

The existing `tool` hit with label `bp:unlocked` measures the unlock step once per page. It can fire before the price server answers. Do not add it to the Ballpark receipt count or treat it as proof that a range appeared. The CTA labels `ballpark`, `estimate-request` and `book` measure navigation only.

The browser uses a receipt document ID for accepted requests. A linked visit counts here without another Google lead. Email copies, reused receipts, edits and failed sends do not count as new requests. A phone tap waiting for Firebase stays in memory only. Leaving the page before startup or blocking scripts can reduce these counts.

All four require analytics permission in a public context. Unchanged defaults qualify unless GPC applies. An explicit choice controls each purpose separately. Owner mode, marked tests, previews and private pages are excluded. No contact fields, phone destinations, form text or prices are added to these events. Use aggregate counts. These browser records cannot establish verified advertising consent or prove a sale.

Run `node --test tests/measurement.test.mjs` for offline checks with fake form replies, tags and database writes.

## Campaign privacy and returning to a page

The event filter in `tracking-policy.js` accepts only source, medium and campaign identifiers made from its short list of channel, location and fence words. They may use hyphens or underscores and end with a four-digit year, up to 40 characters total. For example, `google`, `cpc` and `Toledo_Fence-2026` pass. Other names lose campaign credit. Search terms and creative content always stay out. Google’s page location uses only the filtered campaign fields and its referrer uses only the origin. Staff intake keeps its existing attribution.

Back can restore an older copy of a page. Before delivering pending conversions the page reads the current tab’s saved attempts again. A queued or uncertain attempt counts as used for that platform. This prevents repeat calls while the tab retains those records. A cached policy without the receipt check can verify only an explicit saved choice and supplies no campaign fields.
