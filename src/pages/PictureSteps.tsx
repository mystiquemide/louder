// Adding the event's picture: choose it, move it into place, and save it. It's part of
// New event, and Run the room opens it at /app/room/picture.
import { useAction, useMutation } from "convex/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useAfter, useLost } from "../clock";
import { COLORS, setFor, valuesFor } from "../colors";
import { pageWithPicture } from "../draft";
import type { Hosting } from "../hosting";
import { browserId } from "../keep";
import { Block, Bones } from "../parts/Bones";
import { Button } from "../parts/Button";
import { Icon } from "../parts/Icon";
import { Page } from "../parts/Page";
import { Place } from "../parts/Place";
import { Framed, type Frame } from "../parts/Scene";
import { Stage, type View } from "../parts/Stage";
import { Toast } from "../parts/Toast";
import { readRefusal } from "../refusal";
import { shrink, type Problem, type Shrunk } from "../shrink";
import type { Room } from "../useRoom";
import { WORDS } from "../words";

const { picture: words, buttons } = WORDS;
const MIDDLE: Frame = { x: 50, y: 50, closer: 1 };
const WHOLE: Frame = { ...MIDDLE, closer: 0 };

/** The big screen with nobody talking. */
const QUIET: View = {
  stage: "empty",
  name: null,
  words: [],
  question: null,
  shared: 0,
  nudge: false,
  endsAt: null,
  typing: null,
  step: 0,
};

type Step =
  | { at: "choose" | "opening" | "added" }
  /** Without `made` it's the saved one, and only its place changes. */
  | { at: "place"; made?: Shrunk; frame: Frame }
  | { at: "adding" | "lost"; made: Shrunk; frame: Frame }
  | { at: "today" | "wontShare" }
  | { at: "problem"; why: Problem };

export function PictureSteps({
  event,
  room: { picture, colors, dark },
  fromRoom = false,
  onDone,
}: {
  event: Hosting;
  room: Pick<Room, "picture" | "colors" | "dark">;
  fromRoom?: boolean;
  onDone: () => void;
}) {
  const { code, hostKey } = event;
  const host = { code, hostKey };
  const add = useMutation(api.pictures.add);
  const move = useMutation(api.pictures.move);
  const remove = useMutation(api.pictures.remove);
  const [step, setStep] = useState<Step>(() =>
    !picture
      ? { at: "choose" }
      : fromRoom
        ? { at: "place", frame: picture.frame }
        : { at: "added" },
  );
  const [removed, setRemoved] = useState(false);
  /** The one on its way, and whether they still want it. */
  const sending = useRef<{ wanted: boolean } | null>(null);
  const looking = useRef(0);

  // Nothing is lost for good while the connection's away, but nobody should sit and wait for it.
  const adding = step.at === "adding";
  const lost = useLost();
  const dropped = useAfter(2, adding && lost);
  const slow = useAfter(60, adding);
  if (step.at === "adding" && (dropped || slow)) setStep({ ...step, at: "lost" });

  const fromPage = usePagePicture(code);

  const open = async (file: Blob, frame = MIDDLE, whenBroken?: Step) => {
    const mine = ++looking.current;
    setStep({ at: "opening" });
    const made = await shrink(file);
    if (mine !== looking.current) return;
    setStep(
      typeof made === "string"
        ? (whenBroken ?? { at: "problem", why: made })
        : { at: "place", made, frame },
    );
  };

  const send = async (made: Shrunk, frame: Frame) => {
    setStep({ at: "adding", made, frame });
    // The last try may still be on its way. If it lands, that's the one.
    if (sending.current) return;
    const mine = { wanted: true };
    sending.current = mine;
    let id: Id<"_storage"> | undefined;
    let refused: string | undefined;
    try {
      const [big, small] = await Promise.all([made.big.arrayBuffer(), made.small.arrayBuffer()]);
      id = await add({ ...host, browser: browserId(), big, small, frame });
    } catch (thrown) {
      refused = readRefusal(thrown).code;
    }
    if (!mine.wanted) {
      // They pressed Stop and it landed anyway.
      if (id) void remove({ ...host, only: id }).catch(() => {});
      return;
    }
    sending.current = null;
    if (id) setStep({ at: "added" });
    else setStep(refused === "no_more_pictures" ? { at: "today" } : { at: "lost", made, frame });
  };

  const dontWant = () => {
    if (sending.current) sending.current.wanted = false;
    sending.current = null;
  };
  const takeOut = () => remove(host).catch(() => {});
  const leaveIt = () => {
    dontWant();
    if (picture && !fromRoom) setStep({ at: "added" });
    else onDone();
  };
  const choose = () => {
    looking.current++;
    setStep({ at: "choose" });
  };

  const skip = (
    <Button name={picture ? "keep-picture" : "use-town"} big onClick={leaveIt}>
      {picture ? buttons.keepPicture : buttons.useTheTown}
    </Button>
  );

  switch (step.at) {
    case "choose":
      return (
        <>
          <Page
            now="picture"
            moment={{
              says: words.add,
              body: (
                <div className="choices">
                  <label className="choice">
                    <input
                      type="file"
                      data-field="picture"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void open(file);
                      }}
                    />
                    <Icon name="image" />
                    <strong>{buttons.choosePicture}</strong>
                    <small>{words.kinds}</small>
                  </label>
                  {fromPage === "coming" ? (
                    <Bones quiet>
                      <Block height="100%" />
                    </Bones>
                  ) : (
                    fromPage && (
                      <button
                        type="button"
                        className="choice"
                        data-button="page-picture"
                        onClick={() =>
                          // A wide one often has words on it, so none of it is cut off.
                          void open(fromPage.file, fromPage.wide ? WHOLE : MIDDLE, {
                            at: "wontShare",
                          })
                        }
                      >
                        <img src={fromPage.url} alt="" />
                        <strong>{buttons.useThePages}</strong>
                      </button>
                    )
                  )}
                </div>
              ),
              buttons: skip,
            }}
          />
          {removed && <Toast says={words.removed} gone={() => setRemoved(false)} />}
        </>
      );
    case "opening":
      return (
        <Page
          now="opening-picture"
          moment={{
            says: words.place,
            body: (
              <div className="shape wide">
                <Bones quiet>
                  <Block height="100%" />
                </Bones>
              </div>
            ),
            buttons: (
              <Button name="choose-another" big onClick={choose}>
                {buttons.chooseAnother}
              </Button>
            ),
          }}
        />
      );
    case "place": {
      const src = step.made?.url ?? picture?.big;
      return (
        <Page
          now="place-picture"
          moment={{
            says: words.place,
            body: src && (
              <Place src={src} frame={step.frame} move={(frame) => setStep({ ...step, frame })} />
            ),
            buttons: (
              <>
                <Button
                  name="use-picture"
                  main
                  onClick={() => {
                    if (step.made) return void send(step.made, step.frame);
                    void move({ ...host, frame: step.frame }).catch(() => {});
                    setStep({ at: "added" });
                  }}
                >
                  {buttons.useThisPicture}
                </Button>
                <Button name="choose-another" big onClick={choose}>
                  {buttons.chooseAnother}
                </Button>
              </>
            ),
          }}
        />
      );
    }
    case "adding":
      return (
        <Page
          now="adding-picture"
          moment={{
            says: words.adding,
            body: (
              <div className="adding">
                <div className="shape wide">
                  <Framed src={step.made.url} frame={step.frame} />
                </div>
                <div className="working" />
              </div>
            ),
            buttons: (
              <Button
                name="stop"
                big
                onClick={() => {
                  dontWant();
                  choose();
                }}
              >
                {buttons.stop}
              </Button>
            ),
          }}
        />
      );
    case "added":
      return (
        <Page
          now="picture-added"
          moment={{
            says: words.added,
            body: (
              // The real one, small. The host's own colors stay off it.
              <div
                className="shape wide"
                style={valuesFor(setFor(colors) ?? COLORS.louder) as CSSProperties}
                inert
              >
                <Stage view={QUIET} code={code} picture={picture} dark={dark} />
              </div>
            ),
            buttons: (
              <>
                <Button name="next" main onClick={onDone}>
                  {buttons.next}
                </Button>
                <Button name="change-picture" big onClick={choose}>
                  {buttons.change}
                </Button>
                <Button
                  name="remove-picture"
                  big
                  icon="trash"
                  onClick={() => {
                    void takeOut();
                    setRemoved(true);
                    choose();
                  }}
                >
                  {buttons.remove}
                </Button>
              </>
            ),
          }}
        />
      );
    case "problem":
      return (
        <Page
          now="picture-problem"
          moment={{
            says: words[step.why],
            buttons: (
              <>
                <Button name="choose-another" main onClick={choose}>
                  {buttons.chooseAnother}
                </Button>
                {skip}
              </>
            ),
          }}
        />
      );
    case "wontShare":
      return (
        <Page
          now="page-wont-share"
          moment={{
            says: words.fromPage,
            buttons: (
              <>
                <Button name="choose-picture" main onClick={choose}>
                  {buttons.choosePicture}
                </Button>
                {skip}
              </>
            ),
          }}
        />
      );
    case "lost":
      return (
        <Page
          now="picture-lost"
          moment={{
            says: words.lost,
            buttons: (
              <>
                <Button name="try-again" main onClick={() => void send(step.made, step.frame)}>
                  {buttons.tryAgain}
                </Button>
                {skip}
              </>
            ),
          }}
        />
      );
    case "today":
      return (
        <Page
          now="no-more-pictures"
          moment={{
            says: {
              title: words.today,
              line: `${words.fiveADay} ${picture ? words.staysUp : words.townForNow}`,
            },
            buttons: (
              <Button name="next" main onClick={onDone}>
                {picture && fromRoom ? buttons.backToRoom : buttons.next}
              </Button>
            ),
          }}
        />
      );
  }
}

/** The event page's own picture, fetched for us by the backend. Nothing when there isn't one. */
function usePagePicture(code: string) {
  const get = useAction(api.pictures.fromPage);
  const [page] = useState(() => pageWithPicture(code));
  const [found, setFound] = useState<{ file: Blob; url: string; wide: boolean } | "coming" | null>(
    page ? "coming" : null,
  );
  useEffect(() => {
    if (!page) return;
    let wanted = true;
    // One that never comes back is as good as none.
    const timer = setTimeout(() => setFound(null), 15_000);
    get({ browser: browserId(), url: page })
      .then(async (bytes) => {
        if (!bytes) return null;
        const file = new Blob([bytes]);
        const url = URL.createObjectURL(file);
        const photo = new Image();
        photo.src = url;
        await photo.decode();
        return { file, url, wide: photo.naturalWidth > photo.naturalHeight };
      })
      .catch(() => null)
      .then((picture) => {
        clearTimeout(timer);
        if (wanted) setFound(picture);
      });
    return () => {
      wanted = false;
      clearTimeout(timer);
    };
  }, [get, page]);
  return found;
}
