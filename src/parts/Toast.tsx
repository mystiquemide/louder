// A line that says what just happened, and leaves by itself.
import { useEffect } from "react";

export function Toast({ says, gone }: { says: string; gone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(gone, 4000);
    return () => clearTimeout(timer);
  });
  return (
    <p className="toast" role="status">
      {says}
    </p>
  );
}
