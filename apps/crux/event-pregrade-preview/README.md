# Local only: Event Pre-grade preview

This folder is **outside the deployed Next app**. Nothing in official Search,
the public grade routes, sharing, or the 1,500-letter target uses it.

On 10 December 2026 IST, an operator may start the local preview with:

```sh
CRUX_EVENT_PRE_GRADE_LOCAL=1 \
CRUX_EVENT_PRE_GRADE_FILE=/local/reviewed-engine-output.json \
node apps/crux/event-pregrade-preview/server.mjs
```

It is disabled without the explicit opt-in and only listens at
`http://127.0.0.1:4310/event-pregrade` during that day, then closes the socket.
It rejects forwarded requests. Do not run it behind a proxy, deploy it, or
tunnel it to a public URL. The view is responsive; a mobile viewport on the
same local device can be used to demonstrate the narrow screen layout.

The optional file contains the trusted local engine's `event_pregrade` JSON
result, or an array of such results. Only the exact Dec 10 event policy is
accepted, with seven named checks, Land not assessed, explicit
`publishable_as_official: false` and `counted_toward_1500: false`.
An assessed result requires all other six checks and pack/methodology hashes.
The schema does not verify that a local file truly came from the engine. Do not
supply mock data for demonstrations. Omitting the file, or an invalid file,
shows an unavailable result without project names, letters or scores.

Tests (no listener or network):

```sh
node --test apps/crux/event-pregrade-preview/preview.test.mjs
```
