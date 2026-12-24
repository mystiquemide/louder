// The app: the sidebar, and whichever page is open beside it.
import { useState } from "react";
import "../look/app.css";
import { keep, recall } from "../keep";
import { SafePart } from "../parts/SafePart";
import { Sidebar } from "../parts/Sidebar";
import { useSampleRoom } from "../useSampleRoom";
import { AskPage } from "./AskPage";
import { BigScreenPage } from "./BigScreenPage";

export function InApp({ page }: { page: "/app" | "/app/ask" }) {
  const sample = useSampleRoom(page === "/app");
  const [asking, setAsking] = useState(() => recall("asking"));
  const ask = (code: string | null) => {
    keep("asking", code);
    setAsking(code);
  };
  return (
    <div className="window">
      <div className="app">
        <SafePart small>
          <Sidebar
            here={page}
            code={(page === "/app/ask" && asking) || sample.code}
            making={page === "/app" && !sample.code && !sample.trouble}
            leaveRoom={() => ask(null)}
          />
        </SafePart>
        <SafePart key={page}>
          {page === "/app" ? (
            <BigScreenPage {...sample} />
          ) : (
            <AskPage code={asking} setCode={ask} />
          )}
        </SafePart>
      </div>
    </div>
  );
}
