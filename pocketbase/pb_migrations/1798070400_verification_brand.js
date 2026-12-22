migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.verificationTemplate.body = users.verificationTemplate.body.replace("WedConnect", "celebratenow");
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.verificationTemplate.body = users.verificationTemplate.body.replace("celebratenow", "WedConnect");
  app.save(users);
});
