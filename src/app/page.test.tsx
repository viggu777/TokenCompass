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
        name: /cut your llm bill[\s\S]*without cutting quality/i,
      }),
    ).toBeTruthy();
    // Hero CTA and footer both link to the intake section.
    expect(
      screen.getAllByRole("link", { name: /describe my workload/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("heading", { name: "Describe your workload" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /calculate my costs/i }),
    ).toBeTruthy();
  });
});
