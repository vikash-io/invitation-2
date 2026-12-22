// Read runtime configuration. Production images are built before APP_URL is supplied.
export function appOrigin() {
  const value = process.env.APP_URL;
  if (!value || !/^https?:\/\/[^/?#@\\\s]+\/?$/.test(value))
    throw new Error("Set APP_URL to an HTTP or HTTPS origin without a path.");
  return new URL(value).origin;
}
