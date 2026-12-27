# Open visit times on the booking page

The booking page (`/quote/book/`) lists only the days and hours that are still open. A request is still a request: the office confirms every visit.

## Where the times come from

The page asks the website's own server (`POST /.netlify/functions/ballpark-price` with `{"openTimes":true}`). The server reads and never writes. The rule is in one file, `netlify/lib/open-times.mjs`:

his weekday hours, minus blocked dates, minus the hours in his schedule (all three from the staff app, `settings/bookingAvailability`), minus the hours of website bookings the office has not handled yet (`bookings`, status not `converted`, `lost` or cancelled).

- Tomorrow to 90 days ahead, in Toledo days and times.
- One booking holds one hour. A request for a part of the day ("Morning") holds nothing.
- The answer is `{hoursSet, weekdays, days:[{date, times}]}`: days and times, no names, no reasons. A phone assistant can ask the same question.
- The answer is kept for a minute. One caller can ask 20 times a minute.

## What the page shows when there is no list

Morning, afternoon and evening with a plain date field, as before: when the hours were never saved, cannot be read, or nothing is open. "Ask for another day or time" leads to the same fields at any time. If only the website bookings cannot be read, the list is still shown from the hours and the schedule.

## Checking it (read only)

```sh
curl -si -X POST -H 'Content-Type: application/json' -d '{"openTimes":true}' https://<address>/.netlify/functions/ballpark-price
```

The `X-Open-Times` header says what was read:

| Header | Meaning |
| --- | --- |
| `full` | Hours, schedule and website bookings. |
| `hours-only` | The website bookings could not be read. With "HTTP 403" in the function log, the server key (`GFS_PRICING_SERVICE_ACCOUNT`) has no right to search: it needs `datastore.entities.list` added to its role. |
| `not-set` | No hours saved in the staff app. |

An answer 503 means that the hours could not be read at all.

## Turning it off

Publish the website release before it. Nothing is stored, so there is nothing to clean up.
