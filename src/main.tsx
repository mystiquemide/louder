import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./look/look.css";
import App from "./App";
import { reportCrash, watchForCrashes } from "./lib/report";
import { ignoreEchoes } from "./oneTap";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);

watchForCrashes();
ignoreEchoes();
createRoot(document.getElementById("root")!, {
  onCaughtError: reportCrash,
  onUncaughtError: reportCrash,
}).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <App />
    </ConvexProvider>
  </StrictMode>,
);
