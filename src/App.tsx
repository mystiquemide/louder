// Picks the page for the address.
import { BigScreen } from "./pages/BigScreen";
import { BigScreenPage } from "./pages/BigScreenPage";
import { Home } from "./pages/Home";
import { Phone } from "./pages/Phone";
import { NothingHere } from "./parts/Messages";
import { SafePart } from "./parts/SafePart";
import { usePath } from "./path";

export default function App() {
  const path = usePath();
  return <SafePart key={path}>{pageFor(path)}</SafePart>;
}

function pageFor(path: string) {
  const [first, second, third, ...more] = path.split("/").filter(Boolean);
  if (more.length > 0) return <NothingHere />;
  if (first === undefined) return <Home />;
  if (first === "app" && !second) return <BigScreenPage />;
  if (first === "r" && second && third === "stage") {
    return <BigScreen code={second.toUpperCase()} />;
  }
  if (first === "r" && second && !third) return <Phone code={second.toUpperCase()} />;
  return <NothingHere />;
}
