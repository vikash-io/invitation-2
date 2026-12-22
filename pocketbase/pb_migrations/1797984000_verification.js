migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.verificationTemplate.body = '<p>Please <a href="{APP_URL}/verify#token={TOKEN}">verify your WedConnect email address</a> to publish your invitation.</p>';
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.verificationTemplate.body = '<p><a href="{APP_URL}/_/auth/confirm-verification/{TOKEN}">Verify your email address</a></p>';
  app.save(users);
});
