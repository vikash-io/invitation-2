// Run after database initialization. Keep the bootstrap password
// out of process arguments and avoid invalidating tokens on every restart.
onBootstrap((e) => {
  e.next();
  const email = $os.getenv("PB_SUPERUSER_EMAIL").trim().toLowerCase();
  const password = $os.getenv("PB_SUPERUSER_PASSWORD");
  const existing = e.app.findRecordsByFilter(
    "_superusers", "email:lower = {:email}", "", 1, 0, { email },
  )[0];
  if (!existing || existing.getString("email") !== email || !existing.validatePassword(password)) {
    const user = existing || new Record(e.app.findCollectionByNameOrId("_superusers"));
    user.set("email", email);
    user.setPassword(password);
    e.app.save(user);
  }
  const url = $os.getenv("APP_URL");
  if (!url) return;
  const settings = e.app.settings();
  settings.meta.appURL = url.replace(/\/$/, "");
  settings.meta.appName = "celebratenow";
  settings.smtp.enabled = !!$os.getenv("SMTP_HOST");
  if ($os.getenv("SMTP_HOST")) {
    settings.meta.senderAddress = $os.getenv("SMTP_FROM").trim();
    settings.meta.senderName = "celebratenow";
    settings.smtp.enabled = true;
    settings.smtp.host = $os.getenv("SMTP_HOST");
    settings.smtp.port = Number($os.getenv("SMTP_PORT"));
    settings.smtp.username = $os.getenv("SMTP_USERNAME");
    settings.smtp.password = $os.getenv("SMTP_PASSWORD");
    settings.smtp.tls = $os.getenv("SMTP_TLS") === "true";
  }
  e.app.save(settings);
});
