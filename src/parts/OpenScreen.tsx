// Opens the room's big screen in its own window, so the host keeps this one.
import { WORDS } from "../words";
import { Icon } from "./Icon";
import { Link } from "./Link";

export function OpenScreen({ code, main = false }: { code: string; main?: boolean }) {
  return (
    <Link
      name="open-screen"
      href={`/r/${code}/stage`}
      target="_blank"
      className={main ? "btn main big" : "btn"}
    >
      <Icon name="monitor" />
      {WORDS.buttons.openBigScreen}
    </Link>
  );
}
