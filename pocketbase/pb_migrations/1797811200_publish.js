migrate(
  (app) => {
    for (const name of ["weddings", "wedding_events"]) {
      const c = app.findCollectionByNameOrId(name);
      c.createRule = null;
      c.updateRule = null;
      if (name === "weddings") {
        c.fields.add(
          new FileField({
            name: "gallery",
            maxSelect: 10,
            maxSize: 5242880,
            mimeTypes: ["image/webp"],
            protected: true,
          }),
        );
        c.fields.add(
          new TextField({ name: "last_save", max: 64, hidden: true }),
        );
      }
      app.save(c);
    }
  },
  () => {
    throw new Error("Restore a pre-gallery backup to retain images.");
  },
);
