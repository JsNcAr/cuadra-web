# 0003. Filter in the browser, in a worker

Date: 2026-12-29. Status: accepted.

**Context.** The map must react at once and keep working when the API is down.

**Decision.** Download the release's map file and filter it in a web worker.
Advert links come from a second release file; other details from the API.

**Consequences.** Up to 1.5 MB before filtering. Data is as fresh as the release.
Without the API, price history and descriptions of the market are missing, but
adverts can still be opened.
