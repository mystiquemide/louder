// The big screen in the app, at /app. The sample plays until somebody raises a hand.
import "../look/app.css";
import { SafePart } from "../parts/SafePart";
import { Stage } from "../parts/Stage";
import { useSample } from "../useSample";
import { WORDS } from "../words";

export function BigScreenPage() {
  const sample = useSample(true);
  return (
    <main className="app-main">
      <div className="top">
        <h1>{WORDS.app.bigScreen}</h1>
      </div>
      <SafePart>
        <Stage view={sample} code="" sample />
      </SafePart>
    </main>
  );
}
