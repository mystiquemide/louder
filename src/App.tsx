// Picks the page for the address.
import { Home } from "./pages/Home";
import { usePath } from "./path";

export default function App() {
  usePath();
  return <Home />;
}
