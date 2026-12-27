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
