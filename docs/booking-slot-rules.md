# Keep website booking times under office control

## What changes

Customers can still see available times and send a preferred visit window from `/quote/book/`. A request goes through Netlify Forms to the office's `bookings` list. The website does not change the calendar when it sends the request. The office confirms the appointment.

The [one-block change](../firebase/review/booking-slots.rules) lets active owners and office staff mark a published time taken or free. It keeps public reads and the existing staff permissions to create and delete slots. Changing an existing slot is still limited to its taken/free flag, now a true-or-false value. The Executive scheduling settings, booking receipts, Lite and customer portal paths, and Storage rules are outside this edit.

## Where the rules live

The Firebase console for project `ghareeb-fencing` holds the active rules for the `(default)` Firestore database. The website repo's `firebase/firestore.rules` is an intentionally invalid note. The old rules in Git are retired. The Executive App repo has review proposals and no live Firestore rules file tied to a deployment. Leave both the website placeholder and Firebase deployment configuration alone. [Website rules history](https://github.com/nicholasghareeb99/gfs-website/commit/93e417f) · [Executive App review](https://github.com/nicholasghareeb99/gfence-app/blob/e77e3628c98b0d81b2ad47a7e8c39a553c549011/docs/firebase-audit/rules-review.md)

The Nov 27 console readout records a Sep 16, 2026 release. It shows public slot reads, public updates to the taken/free flag, and active owner/office permissions for creating and deleting slots. The current console editor requires a signed-in account. This review used the recorded readout for the comparison. It could not re-read the current production rules or verify the full text. [Nov 27 console readout](https://github.com/nicholasghareeb99/gfence-app/blob/0f4fb5f6d27dd00a7af322faec3bfb0e95d4c7ea/docs/firebase-audit/live-rules-reference.md)

## What could break

An older page or tool that still sets a slot's taken/free flag as a visitor will lose that ability. A tool that updates other slot fields or sends a blank or text flag cannot use the staff update. Today's website booking form and website admin have no such slot writes. The Executive App manages its schedule in `settings/bookingAvailability`. This change uses the console's existing active owner/office check, so a staff account without that access cannot update a slot. The emulator tests use synthetic rules for the surrounding paths and cannot certify unreviewed older deployments or the exact live booking validation.

## How Nicholas applies it

1. After you approve the change, open **Firebase Console → ghareeb-fencing → Firestore Database → Rules** for the **(default)** database. Save a private copy of the current rules and note the current release in Rules history.
2. Compare the existing `match /availableSlots/{…}` with the Nov 27 readout. It should allow public reads and an update limited to the `booked` field. Create and delete should already use `fullExecutive()`. Confirm that check still means active owner or office staff, and that no other match grants writes to the same slots. If any of those checks differ, stop and have the new rules reviewed before publishing.
3. Replace only that one match with [the reviewed block](../firebase/review/booking-slots.rules). Keep the rest of the active console rules exactly as they are. Check the diff before pressing **Publish** in the **Firestore Rules** tab.
4. Check that the public page still shows visit windows and that the office can still see and manage requests. If an existing workflow loses access, paste the saved previous rules back into the same editor, check them against **Rules history**, then press **Publish** to restore that version. Have the affected workflow reviewed before trying the change again.

This repository change does not publish anything. The Firebase rules change takes effect only when Nicholas applies it in the console.

## Run the local test again

With Node 24 and Java 21, run this command from the website checkout. The Firebase CLI starts only the Firestore emulator on loopback and uses a demo project. The suite never calls production or submits a real form.

```sh
npm exec --yes --package=firebase-tools@15.37.0 -- firebase emulators:exec --project demo-gfs-booking-slots --only firestore --config tests/firestore-booking/firebase.json 'node --test tests/firestore-booking/rules.test.mjs'
```

The test configuration starts only the local emulator. The tests install the exact proposed slot block alongside synthetic surrounding rules based on the audit before sending test data. They use the real website availability reader and submit helper and send the real intake function's receipt request to the emulator.
