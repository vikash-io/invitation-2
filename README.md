# invitation-2

## Elaine with Joel

The animated English and Tamil invitation is at [elaine-and-joel](http://localhost:3000/elaine-and-joel). Open this route after starting the app.

### Preview

Use Node.js 22.18 or newer. From the repository root, run

```sh
cd web
npm ci
npm run dev
```

The invitation can be previewed without a database. RSVP requires a configured wedding record.

### RSVP

For the full stack, copy `.env.example` to `.env` in the repository root, configure the local credentials and origin, then run `docker compose up -d --build`. The web service uses PocketBase on the Compose network. Keep credentials and guest records out of Git.

To enable replies at `/elaine-and-joel`, publish the couple’s wedding with the
slug `elaine-and-joel` and enable RSVP. Configure the ceremony and reception
in Events so guests can answer for each one. Set `ELAINE_JOEL_WEDDING_ID`
in the deployment environment to that wedding’s PocketBase record ID and
recreate the web service with `docker compose up -d web`. Verify both events
and their times against the invitation before sharing it.

A blank or mismatched ID, an unpublished or expired wedding, or a disabled
RSVP section makes the custom form unavailable. The couple can see saved
replies under **View RSVPs** on their dashboard.
