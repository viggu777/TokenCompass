import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Home from "./page";

afterEach(() => {
  cleanup();
});

describe("Home page smoke test", () => {
  it("renders the TokenCompass landing hero and workload builder", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /cut your llm bill without cutting quality/i,
      }),
    ).toBeTruthy();
    expect(screen.getByText(/describe your workload/i)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /calculate my costs/i }),
    ).toBeTruthy();
  });
});
