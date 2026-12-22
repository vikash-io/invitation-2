// Show hidden email addresses only to signed-in staff on the account list.
onRecordEnrich((e) => {
  const auth = e.requestInfo.auth;
  if (
    auth &&
    auth.collection().name === "users" &&
    auth.getBool("active") &&
    auth.getString("role") === "super_user"
  ) {
    e.record.ignoreEmailVisibility(true);
  }
  e.next();
}, "users");
