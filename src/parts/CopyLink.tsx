// Copies a link, or shows it when the browser won't.
import { useState } from "react";
import { WORDS } from "../words";
import { Button } from "./Button";

const { buttons } = WORDS;

export function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState<boolean>();
  const copy = () =>
    navigator.clipboard?.writeText(link).then(
      () => setCopied(true),
      () => setCopied(false),
    ) ?? setCopied(false);
  // Some of these windows won't let us copy, so show it to copy by hand.
  if (copied === false) return <p className="link">{link}</p>;
  return (
    <Button name="copy-link" icon={copied ? "check" : "copy"} onClick={() => void copy()}>
      <span aria-live="polite">{copied ? buttons.copied : buttons.copyLink}</span>
    </Button>
  );
}
