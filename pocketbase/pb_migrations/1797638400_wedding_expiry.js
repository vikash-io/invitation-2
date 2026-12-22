// WED-3 already added expires_at. Existing blank dates mean never expire.
migrate(
  (app) => {
    const admin =
      '(@request.auth.collectionName = "users" && @request.auth.active = true && @request.auth.role = "super_user")';
    // Preserve WED-2 ownership and publication checks. Only guests need
    // the additional time restriction on public reads and submissions.
    const unexpired = (rule, field) => {
      // A null rule locks the operation to PocketBase superusers.
      if (rule === null || rule.includes("expires_at")) return rule;
      const prefix = rule ? "(" + rule + ") && " : "";
      return prefix + '(@request.auth.id != "" || ' + field + ' = "" || ' + field + " > @now)";
    };
    for (const name of ["weddings", "wedding_events"]) {
      const collection = app.findCollectionByNameOrId(name);
      const field = name === "weddings" ? "expires_at" : "wedding.expires_at";
      collection.listRule = unexpired(collection.listRule, field);
      collection.viewRule = unexpired(collection.viewRule, field);
      collection.deleteRule = admin;
      app.save(collection);
    }
    const replies = app.findCollectionByNameOrId("rsvps");
    replies.createRule = unexpired(replies.createRule, "wedding.expires_at");
    app.save(replies);
  },
  () => {
    throw new Error("Restore a backup to avoid exposing expired invitations.");
  },
);
