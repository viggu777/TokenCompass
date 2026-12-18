import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HowItWorks } from "./HowItWorks";

afterEach(() => {
  cleanup();
});

describe("HowItWorks stepper", () => {
  it("starts on step 1 and advances with Next", () => {
    render(<HowItWorks />);
    expect(
      screen.getByRole("heading", { name: /describe it in plain english/i }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /next step/i }));
    expect(
      screen.getByRole("heading", { name: /review and edit every field/i }),
    ).toBeTruthy();
  });

  it("jumps directly to a step via its tab", () => {
    render(<HowItWorks />);
    fireEvent.click(
      screen.getByRole("button", { name: /step 4: honest savings/i }),
    );
    expect(
      screen.getByRole("heading", { name: /honest savings, every time/i }),
    ).toBeTruthy();
  });

  it("wraps back to step 1 from the last step", () => {
    render(<HowItWorks />);
    fireEvent.click(screen.getByRole("button", { name: /step 4/i }));
    fireEvent.click(screen.getByRole("button", { name: /start again/i }));
    expect(
      screen.getByRole("heading", { name: /describe it in plain english/i }),
    ).toBeTruthy();
  });
});
