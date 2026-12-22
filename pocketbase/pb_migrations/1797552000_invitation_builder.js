migrate(
  (app) => {
    const weddings = app.findCollectionByNameOrId("weddings");
    for (const name of ["partner_one", "partner_two", "city", "theme"]) {
      weddings.fields.add(new TextField({ name, max: 100 }));
    }
    weddings.fields.add(new JSONField({ name: "sections", maxSize: 180000 }));
    weddings.fields.add(
      new NumberField({ name: "revision", onlyInt: true, min: 0 }),
    );
    weddings.fields.add(
      new FileField({
        name: "cover",
        maxSelect: 1,
        maxSize: 5 * 1024 * 1024,
        mimeTypes: ["image/webp"],
        protected: true,
      }),
    );
    // WED-2 has no expiry column. Reuse it if the expiry migration lands first.
    if (!weddings.fields.getByName("expires_at")) {
      weddings.fields.add(new DateField({ name: "expires_at" }));
    }
    weddings.addIndex("idx_wedding_owner", false, "owner, status", "");
    app.save(weddings);
    const events = app.findCollectionByNameOrId("wedding_events");
    events.fields.add(
      new NumberField({ name: "position", onlyInt: true, min: 0 }),
    );
    events.addIndex("idx_event_order", false, "wedding, position", "");
    app.save(events);
  },
  () => {
    throw new Error(
      "Restore a pre-builder backup to avoid losing invitations.",
    );
  },
);
