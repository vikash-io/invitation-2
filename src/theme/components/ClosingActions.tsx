import ShareButton from "./ShareButton";
import { useWedding, calendarUrl } from "../lib/wedding";
export function ClosingActions({ children, preview = !!children }: { children?: React.ReactNode; preview?: boolean }) {
  const wedding = useWedding();
  return (
    <>
      <ShareButton preview={preview} />
      {children}
      {wedding.start && (
        <a
          className="btn ghost"
          href={calendarUrl(
            `${wedding.partnerOne} & ${wedding.partnerTwo}`,
            wedding.saveDate,
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          {wedding.t("Save the date", "நாளைக் குறிக்கவும்")}
        </a>
      )}
    </>
  );
}
