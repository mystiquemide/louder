// Every button. `name` never changes, so scripts can find it whatever it says.
import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";

export function Button({
  name,
  main = false,
  big = false,
  icon,
  children,
  ...rest
}: ComponentProps<"button"> & {
  name: string;
  main?: boolean;
  big?: boolean;
  icon?: IconName;
}) {
  return (
    <button
      type="button"
      className={`btn${main ? " main" : ""}${big ? " big" : ""}`}
      data-button={name}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
