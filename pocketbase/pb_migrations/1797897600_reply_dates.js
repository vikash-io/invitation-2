migrate(
  (app) => {
    for (const name of ["rsvps", "weddings"]) {
      const c = app.findCollectionByNameOrId(name);
      if (!c.fields.getByName("created")) {
        c.fields.add(new AutodateField({ name: "created", onCreate: true }));
        app.save(c);
      }
    }
  },
  () => {
    throw new Error("Restore a backup to preserve creation dates.");
  },
);
