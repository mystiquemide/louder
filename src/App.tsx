// Picks the page for the address.
import { lazy, Suspense } from "react";
import { BigScreen } from "./pages/BigScreen";
import { Home } from "./pages/Home";
import { InApp } from "./pages/InApp";
import { Phone } from "./pages/Phone";
import { NothingHere } from "./parts/Messages";
import { SafePart } from "./parts/SafePart";
import { WatchConnection } from "./parts/WatchConnection";
import { onFrontPage, usePath } from "./path";

/** Only there while developing, so a production build has no trace of it. */
const VoiceTest = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import("./pages/VoiceTest")).VoiceTest }))
  : null;

export default function App() {
  const path = usePath();
  // The app keeps its sidebar while the page beside it changes, and the front page is one long page.
  const key = /^\/app(\/|$)/.test(path) ? "app" : onFrontPage(path) ? "front" : path;
  return (
    <>
      <SafePart key={key}>{pageFor(path)}</SafePart>
      {/* The front page has no connection to watch */}
      {key !== "front" && <WatchConnection />}
    </>
  );
}

function pageFor(path: string) {
  const [first, second, third, ...more] = path.split("/").filter(Boolean);
  if (more.length > 0) return <NothingHere />;
  if (onFrontPage(path)) return <Home />;
  if (first === "app" && !second) return <InApp page="/app" />;
  if (first === "app" && second === "ask" && !third) return <InApp page="/app/ask" />;
  if (first === "app" && second === "new" && !third) return <InApp page="/app/new" />;
  if (first === "app" && second === "room") {
    if (third === "picture") return <InApp page="/app/room" picture />;
    return <InApp page="/app/room" link={third?.toUpperCase()} />;
  }
  if (first === "r" && second && third === "stage") {
    return <BigScreen code={second.toUpperCase()} />;
  }
  if (first === "r" && second && !third) return <Phone code={second.toUpperCase()} />;
  if (VoiceTest && first === "test" && (second === "talk" || second === "watch") && !third) {
    return (
      <Suspense>
        <VoiceTest page={second} />
      </Suspense>
    );
  }
  return <NothingHere />;
}
