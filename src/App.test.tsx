// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { useQuery } from "convex/react";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

vi.mock("convex/react", () => ({ useQuery: vi.fn() }));

afterEach(cleanup);

test("shows the name and follows the value from Convex", () => {
  vi.mocked(useQuery).mockReturnValue(undefined);
  const { rerender } = render(<App />);
  expect(screen.getByRole("heading").textContent).toBe("Louder");
  expect(screen.getByRole("status").textContent).toBe("Connecting");

  vi.mocked(useQuery).mockReturnValue("Ready");
  rerender(<App />);
  expect(screen.getByRole("status").textContent).toBe("Ready");

  vi.mocked(useQuery).mockReturnValue(null);
  rerender(<App />);
  expect(screen.getByRole("status").textContent).toBe("No status yet");
});
