// The host's light switch. It changes the room's big screen, wherever that's open.
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Hosting } from "../hosting";
import { WORDS } from "../words";
import { Button } from "./Button";

export function Lights({
  dark,
  event: { code, hostKey },
  big = false,
}: {
  dark: boolean;
  event: Hosting;
  big?: boolean;
}) {
  const setLights = useMutation(api.rooms.setLights);
  return (
    <Button
      name="lights"
      icon={dark ? "sun" : "moon"}
      big={big}
      onClick={() => void setLights({ code, hostKey, dark: !dark }).catch(() => {})}
    >
      {dark ? WORDS.stage.lightsUp : WORDS.stage.lightsDown}
    </Button>
  );
}
