// The big screen alone, at /r/CODE/stage.
import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { useAfter, useLost, useStill } from "../clock";
import { keep, recall } from "../keep";
import { Button } from "../parts/Button";
import { SizePicker } from "../parts/SizePicker";
import { NoEvent } from "../parts/Messages";
import { Stage } from "../parts/Stage";
import { useTextSize } from "../textSize";
import { useRoom } from "../useRoom";
import { WORDS } from "../words";

export function BigScreen({ code }: { code: string }) {
  const { is, room } = useRoom(code);
  const view = useQuery(api.floor.stage, { code }) ?? undefined;
  const lost = useLost();
  const slow = useAfter(3, is === "loading");
  const [dark, setDark] = useState(() => recall("lights") === "down");
  const [size, pickSize] = useTextSize();
  const [still, moved] = useStill();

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
        says={says}
        sample={room?.kind === "sample"}
        dark={dark}
        size={size}
        whole
      />
      <div className="tools">
        <SizePicker size={size} pick={pickSize} />
        <Button
          name="lights"
          icon={dark ? "sun" : "moon"}
          onClick={() => {
            keep("lights", dark ? "up" : "down");
            setDark(!dark);
          }}
        >
          {dark ? WORDS.stage.lightsUp : WORDS.stage.lightsDown}
        </Button>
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
