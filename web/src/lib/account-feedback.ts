export const accountFeedback = {
  "invalid": "Invalid request.",
  "email": "Enter a valid email address.",
  "try-later": "Please try again later.",
  "reset-sent": "If an account exists, check your email for a reset link.",
  "password": "Enter your password.",
  "denied": "Check your credentials or contact support if your account is inactive.",
  "password-match": "Use at least 12 characters and make sure the passwords match.",
  "expired": "This link is invalid or expired. Request a new one.",
  "password-changed": "Password changed. Sign in with your new password.",
  "unknown": "Unknown action.",
  "details": "Enter your name and a phone number with 7–15 digits.",
  "signup-failed": "Could not create your account. Check your details or try signing in.",
  "created": "Your account is ready. Check your email to verify before publishing.",
  "created-resend": "Account created. Sign in and request a verification email from your dashboard.",
  "unavailable": "Account service unavailable. Please try again.",
  "logout-unavailable": "Signed out here. Other sessions may remain active.",
} as const;

export type FeedbackCode = keyof typeof accountFeedback;

export const accountSuccess = {
  signup: "created",
  login: null,
  "forgot-password": "reset-sent",
  reset: "password-changed",
} as const;

export type AccountAction = keyof typeof accountSuccess;
