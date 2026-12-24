// A real link, so it can be copied or opened in a new tab. `name` stays fixed for scripts.
import type { ComponentProps } from "react";
import { go } from "../path";

export function Link({
  name,
  href,
  onPress,
  ...rest
}: ComponentProps<"a"> & { name: string; href: string; onPress?: () => void }) {
  return (
    <a
      {...rest}
      href={href}
      data-button={name}
      onClick={(event) => {
        if (rest.target || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        go(href);
        onPress?.();
      }}
    />
  );
}
