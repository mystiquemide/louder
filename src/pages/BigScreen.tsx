// The big screen alone, at /r/CODE/stage.
import { useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../convex/_generated/api";
import { useAfter, useLost, useStill } from "../clock";
import { useEventColors, useMyColors, usePaint } from "../colors";
import { useHosting } from "../hosting";
import { useDark } from "../lights";
import { Button } from "../parts/Button";
import { Lights } from "../parts/Lights";
import { SizePicker } from "../parts/SizePicker";
import { NoEvent } from "../parts/Messages";
import { didOpenScreen } from "../startGuide";
import { Stage } from "../parts/Stage";
import { useTextSize } from "../textSize";
import { useRoom } from "../useRoom";
import { WORDS } from "../words";

export function BigScreen({ code }: { code: string }) {
  const { is, room } = useRoom(code);
  const view = useQuery(api.floor.stage, { code }) ?? undefined;
  const lost = useLost();
  const slow = useAfter(3, is === "loading");
  const hosting = useHosting();
  const [size, pickSize] = useTextSize();
  const [still, moved] = useStill();

  const dark = useDark(code, room);
  // An event keeps its own colors, whatever this person likes. Nobody else sees a sample room.
  const event = useEventColors(code, room);
  const mine = useMyColors();
  usePaint(room?.kind === "sample" ? mine : event);
  useEffect(() => {
    document.documentElement.classList.toggle("night", dark);
    return () => document.documentElement.classList.remove("night");
  }, [dark]);

  const opened = is === "open" ? room.code : null;
  useEffect(() => {
    if (opened) didOpenScreen(opened);
  }, [opened]);

  if (is === "none") return <NoEvent />;

  const says =
    is === "over"
      ? { lines: WORDS.stage.ended, town: true }
      : lost
        ? { lines: WORDS.stage.lost, town: false }
        : is === "loading"
          ? slow
            ? { lines: WORDS.loading, town: true }
            : { coming: "invite" as const, town: true }
          : undefined;

  return (
    <main className={`wall${still ? " still" : ""}`} onPointerMove={moved} onPointerDown={moved}>
      <Stage
        view={view}
        code={code}
        title={room?.kind === "real" ? room.title : undefined}
        says={says}
        sample={room?.kind === "sample"}
        dark={dark}
        picture={room?.picture}
        size={size}
        whole
      />
      <div className="tools">
        <SizePicker size={size} pick={pickSize} />
        {is === "open" && hosting?.code === room.code && (
          <Lights dark={room.dark} event={hosting} />
        )}
        {document.fullscreenEnabled && (
          <Button
            name="full-screen"
            icon="full"
            onClick={() => void document.documentElement.requestFullscreen()}
          >
            {WORDS.stage.fullScreen}
          </Button>
        )}
      </div>
    </main>
  );
}
