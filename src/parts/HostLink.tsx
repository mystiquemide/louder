// The host's private link, with a button that copies it.
import { useEffect, useRef, useState } from "react";
import { WORDS } from "../words";
import { Button } from "./Button";

export function HostLink({ link }: { link: string }) {
  const shown = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // The browser won't let us copy, so mark it for them to copy.
      if (shown.current) window.getSelection()?.selectAllChildren(shown.current);
    }
  };
  return (
    <div className="host-link">
      <span ref={shown} data-field="host-link">
        {link}
      </span>
      <Button name="copy-link" icon={copied ? "check" : "copy"} onClick={() => void copy()}>
        <span aria-live="polite">{copied ? WORDS.buttons.copied : WORDS.buttons.copyHostLink}</span>
      </Button>
    </div>
  );
}
