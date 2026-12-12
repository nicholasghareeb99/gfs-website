# Style name review

The catalog and Showroom use the same 254 IDs as the office. A customer sees the approved name. A saved plan, quote link or form continues to identify the original model. There are 241 changed labels. Six look-alike options and seven unchanged spellings keep their wording.

These screenshots use a local browser with network requests blocked or answered by synthetic fixtures. The first two columns compare the same bundled catalog. The last column shows a test edit fetched from a simulated public catalog containing all 254 offerings. No customer data or live edits were used.

| View | Before | After | Future edit |
| --- | --- | --- | --- |
| Website catalog | ![Before](catalog-before.png) | ![After](catalog-after.png) | ![Edited](catalog-edited.png) |
| Showroom | ![Before](showroom-before.png) | ![After](showroom-after.png) | ![Edited](showroom-edited.png) |

An approved website release ships these labels, the Showroom offline shell, the form and ballpark displays, and the email function and PDF. An approved office release supplies the editor and the shared 3D viewer. The public settings publisher must also be released before future name edits reach the catalog. No backfill or change to database rules is required.

## Estimate PDF recheck

These are the table sections from actual local PDFs with the same four synthetic runs. Both the download and email attachment use this builder. The first column reproduces the issue on the previous review head. The last column simulates one future Settings edit for the cedar row.

| Before | Approved names | Request with an edit |
| --- | --- | --- |
| ![Original PDF](estimate-before.png) | ![Corrected PDF](estimate-after.png) | ![PDF with My Cedar](estimate-edited.png) |

The tests read the generated text for all 254 IDs from both a list of parts and a single fence name. The four punctuation and spacing cases also exercise a browser edit, a separate request edit and a request with no edits. No email was sent.
