migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const active =
      '(@request.auth.collectionName = "users" && @request.auth.active = true)';
    const admin = "(" + active + ' && @request.auth.role = "super_user")';
    const couple = "(" + active + ' && @request.auth.role = "couple")';
    const guest = '@request.auth.id = ""';
    const self = "(" + couple + " && id = @request.auth.id)";
    const absent = (field) => "@request.body." + field + ":isset = false";
    const unchanged = (field) => "@request.body." + field + ":changed = false";
    const text = (name, max, required = true, pattern = "") => ({
      name,
      type: "text",
      max,
      required,
      pattern,
    });
    const phone = (name) => text(name, 16, true, "^\\+?[0-9]{7,15}$");
    const select = (name, values) => ({
      name,
      values,
      type: "select",
      required: true,
      maxSelect: 1,
    });
    const relation = (name, target) => ({
      name,
      type: "relation",
      collectionId: target.id,
      required: true,
      maxSelect: 1,
    });
    const date = { name: "event_date", type: "date", required: true };
    users.fields.getByName("name").required = true;
    users.fields.getByName("name").max = 100;
    users.fields.add(new TextField(phone("phone")));
    users.fields.add(new SelectField(select("role", ["super_user", "couple"])));
    users.fields.add(new BoolField({ name: "active" }));
    users.fields.getByName("password").min = 12;
    users.passwordAuth.enabled = true;
    users.authRule = "active = true";
    users.authToken.duration = 3600;
    users.resetPasswordTemplate.body =
      '<p>To choose a new password, <a href="{APP_URL}/reset#token={TOKEN}">reset your password</a>.</p>';
    users.listRule = users.viewRule = admin + " || " + self;
    users.createRule =
      admin +
      " || (" +
      guest +
      ' && @request.body.role = "couple" && @request.body.active = true && ' +
      ["verified", "emailVisibility", "id", "tokenKey"]
        .map(absent)
        .join(" && ") +
      ")";
    users.updateRule =
      admin +
      " || (" +
      self +
      " && " +
      ["role", "active", "verified", "emailVisibility"]
        .map(unchanged)
        .join(" && ") +
      ")";
    users.deleteRule = admin;
    users.manageRule = null;
    app.save(users);

    function collection(
      name,
      fields,
      read,
      create,
      update,
      remove,
      indexes = [],
    ) {
      const c = new Collection({
        type: "base",
        name,
        fields,
        indexes,
        listRule: read,
        viewRule: read,
        createRule: create,
        updateRule: update,
        deleteRule: remove,
      });
      app.save(c);
      return c;
    }
    const own = "(" + couple + " && owner = @request.auth.id)";
    const manage = admin + " || " + own;
    const published = '(published = true && status = "published")';
    const weddings = collection(
      "weddings",
      [
        relation("owner", users),
        text("title", 160),
        text("slug", 80, true, "^[a-z0-9]+(-[a-z0-9]+)*$"),
        select("status", ["draft", "published", "archived"]),
        { name: "published", type: "bool" },
        date,
        text("venue", 250),
        text("description", 5000, false),
      ],
      manage + " || (" + guest + " && " + published + ")",
      "(" + manage + ') && owner.role = "couple"',
      "(" +
        manage +
        ") && (" +
        admin +
        " || " +
        unchanged("owner") +
        ') && owner.role = "couple"',
      manage,
      ["CREATE UNIQUE INDEX idx_wedding_slug ON weddings (slug)"],
    );

    const parent = "(" + couple + " && wedding.owner = @request.auth.id)";
    const access = admin + " || " + parent;
    const publicParent =
      "(" +
      guest +
      ' && wedding.published = true && wedding.status = "published")';
    const edit = admin + " || (" + parent + " && " + unchanged("wedding") + ")";
    collection(
      "wedding_events",
      [
        relation("wedding", weddings),
        text("title", 160),
        text("description", 3000, false),
        date,
        text("start_time", 5, true, "^([01][0-9]|2[0-3]):[0-5][0-9]$"),
        text("venue", 250),
      ],
      access + " || " + publicParent,
      access,
      edit,
      access,
    );
    collection(
      "rsvps",
      [
        relation("wedding", weddings),
        text("guest_name", 100),
        phone("guest_phone"),
        select("attendance", ["yes", "no", "maybe"]),
        { name: "guest_count", type: "number", onlyInt: true, min: 0, max: 20 },
        text("message", 1000, false),
      ],
      access,
      access + " || " + publicParent,
      edit,
      access,
    );
  },
  (app) => {
    // Never silently destroy existing accounts or wedding data.
    throw new Error("Restore the pre-WED-2 backup to revert the auth schema.");
  },
);
