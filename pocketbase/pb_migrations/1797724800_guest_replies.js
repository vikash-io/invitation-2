migrate(
  (app) => {
    // Keep public reads closed on installations awaiting the expiry migration.
    for (const name of ["weddings", "wedding_events", "rsvps"]) {
      const c = app.findCollectionByNameOrId(name);
      const field = name === "weddings" ? "expires_at" : "wedding.expires_at";
      const rules =
        name === "rsvps" ? ["createRule"] : ["listRule", "viewRule"];
      for (const key of rules) {
        if (c[key] !== null && !c[key].includes("expires_at")) {
          c[key] =
            (c[key] ? "(" + c[key] + ") && " : "") +
            '(@request.auth.id != "" || ' +
            field +
            ' = "" || ' +
            field +
            " > @now)";
        }
      }
      if (name === "rsvps") {
        c.fields.add(new JSONField({ name: "event_answers", maxSize: 8192 }));
        c.fields.add(
          new SelectField({
            name: "food_preference",
            values: ["veg", "non-veg", "none"],
            maxSelect: 1,
          }),
        );
        // Keep old replies intact. Only new structured submissions participate.
        c.addIndex(
          "idx_rsvp_phone",
          true,
          "wedding, guest_phone",
          "food_preference != ''",
        );
      }
      app.save(c);
    }
  },
  () => {
    throw new Error("Restore a backup to avoid dropping guest replies.");
  },
);
