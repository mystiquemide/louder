import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

export default function App() {
  const status = useQuery(api.status.get);

  return (
    <main>
      <h1>Louder</h1>
      <p role="status">
        {status === undefined ? "Connecting" : (status ?? "No status yet")}
      </p>
    </main>
  );
}
