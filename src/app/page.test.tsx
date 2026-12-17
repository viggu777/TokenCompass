import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Home from "./page";

afterEach(() => {
  cleanup();
});

describe("Home page smoke test", () => {
  it("renders the TokenCompass placeholder landing page", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: "TokenCompass" }),
    ).toBeTruthy();
    expect(screen.getByText(/under construction/i)).toBeTruthy();
  });
});
