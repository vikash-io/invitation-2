// PocketBase signs tokens with an account-specific key. Rotating the key
// invalidates even a previously copied token for this user.
routerAdd(
  "POST",
  "/api/wedconnect/logout",
  (e) => {
    e.auth.refreshTokenKey();
    e.app.save(e.auth);
    return e.noContent(204);
  },
  $apis.requireAuth("users"),
);
