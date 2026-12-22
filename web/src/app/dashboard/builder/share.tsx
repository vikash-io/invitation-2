import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function Share({
  live,
  slug,
  disabled,
  expired,
  save,
}: {
  live: boolean;
  slug: string;
  disabled: boolean;
  expired: boolean;
  save: () => void;
}) {
  const [qr, setQr] = useState("");
  const [message, setMessage] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const url = origin ? origin + "/w/" + slug : "";
  useEffect(() => {
    let active = true;
    setQr("");
    setMessage("");
    if (url && live && !expired && !disabled)
      QRCode.toDataURL(url, {
        width: 1200,
        margin: 4,
        errorCorrectionLevel: "M",
      })
        .then((value) => {
          if (active) setQr(value);
        })
        .catch(() => {
          if (active) setMessage("QR unavailable. Copy the link instead.");
        });
    return () => {
      active = false;
    };
  }, [live, url, expired, disabled]);
  return (
    <div className="panel share-panel">
      <div className="row">
        <strong>{live ? "Published invitation" : "Private draft"}</strong>
        <button
          type="button"
          className="primary"
          disabled={disabled}
          onClick={save}
        >
          {live ? "Unpublish" : "Publish"}
        </button>
      </div>
      {disabled ? (
        <p className="hint">Save your changes before sharing.</p>
      ) : expired ? (
        <p className="hint">Extend the expiry date to share.</p>
      ) : (
        live && (
          <>
            <details>
              <summary>Share link &amp; QR code</summary>
              <div className="share-options">
                <a href={url} target="_blank" rel="noreferrer">
                  {url}
                </a>
                {qr && (
                  <a download={slug + ".png"} href={qr}>
                    <img width="128" src={qr} alt="Invitation QR code" />
                    Download QR (PNG)
                  </a>
                )}
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(url)
                      .then(() => setMessage("Link copied"))
                      .catch(() =>
                        setMessage("Select and copy the link above."),
                      )
                  }
                >
                  Copy link
                </button>
                <a
                  href={"https://wa.me/?text=" + encodeURIComponent(url)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Share on WhatsApp
                </a>
                <p role="status">{message}</p>
              </div>
            </details>
          </>
        )
      )}
    </div>
  );
}
