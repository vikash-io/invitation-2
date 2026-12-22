#!/bin/sh
set -eu
: "${PB_SUPERUSER_EMAIL:?Set PB_SUPERUSER_EMAIL}"
: "${PB_SUPERUSER_PASSWORD:?Set PB_SUPERUSER_PASSWORD}"
if [ -n "${SMTP_HOST:-}" ]; then
  case "${SMTP_FROM:-}" in
    *[![:space:]]*) ;;
    *) echo "Set SMTP_FROM when SMTP_HOST is configured." >&2; exit 1 ;;
  esac
fi
exec ./pocketbase serve --http=0.0.0.0:8090
