// Try it. On a phone it follows the thumb whenever no other one is on screen.
import { useEffect, useState } from "react";
import { Link } from "../parts/Link";
import { WORDS } from "../words";

export const TryIt = ({ name = "try" }: { name?: string }) => (
  <Link name={name} href="/app" className="btn main">
    {WORDS.buttons.tryIt}
  </Link>
);

export function ThumbTryIt() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const seen = new Set<Element>();
    const watch = new IntersectionObserver((changes) => {
      changes.forEach((one) => seen[one.isIntersecting ? "add" : "delete"](one.target));
      setOn(seen.size === 0);
    });
    document
      .querySelectorAll('.front footer, .front main [data-button^="try"]')
      .forEach((one) => watch.observe(one));
    return () => watch.disconnect();
  }, []);
  return (
    <div className={on ? "follow on" : "follow"}>
      <TryIt name="try-thumb" />
    </div>
  );
}
