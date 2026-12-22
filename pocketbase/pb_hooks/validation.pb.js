// Direct API clients may omit expiry. An explicit empty date opts out.
onRecordCreateRequest((e) => {
  const body = e.requestInfo().body;
  if (body.expires_at === undefined && body.event_date) {
    const expiry = require(`${__hooks}/expiry.js`);
    e.record.set("expires_at", expiry(e.record.getString("event_date").slice(0, 10)));
  }
  e.next();
}, "weddings");

onRecordValidate((e) => {
  const r = e.record;
  if (r.getBool("published") !== (r.getString("status") === "published")) {
    throw new BadRequestError("Publication flag and status must match.");
  }
  if (
    e.app.findRecordById("users", r.getString("owner")).getString("role") !==
    "couple"
  ) {
    throw new BadRequestError("A wedding must belong to a couple.");
  }
  e.next();
}, "weddings");

onRecordValidate((e) => {
  const count = e.record.getInt("guest_count");
  if (e.record.getString("attendance") === "no" ? count !== 0 : count < 1) {
    throw new BadRequestError("Check the number of guests.");
  }
  e.next();
}, "rsvps");

onRecordUpdate((e) => {
  const r = e.record;
  const old = r.original();
  if (old.getString("role") !== r.getString("role")) {
    if (e.app.countRecords("weddings", $dbx.hashExp({ owner: r.id })) > 0) {
      throw new BadRequestError("Transfer weddings before changing roles.");
    }
    r.refreshTokenKey();
  } else if (!r.getBool("active") && old.getBool("active")) {
    r.refreshTokenKey();
  }
  e.next();
}, "users");

onRecordEnrich((e) => {
  if (!e.requestInfo.auth) e.record.hide("owner");
  e.next();
}, "weddings");
