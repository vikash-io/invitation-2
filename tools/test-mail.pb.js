// Mounted only in the disposable integration stack. No outbound mail.
onMailerRecordPasswordResetSend(e => {
  $os.writeFile("/mail/" + e.record.id, e.message.html, 0o600)
}, "users")
onMailerRecordVerificationSend(e => {
  $os.writeFile("/mail/verify-" + e.record.id, e.message.html, 0o600)
}, "users")
