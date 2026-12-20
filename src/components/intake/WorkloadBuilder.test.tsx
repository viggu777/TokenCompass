import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkloadBuilder } from "./WorkloadBuilder";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("WorkloadBuilder", () => {
  it("adds and removes workload lines", () => {
    render(<WorkloadBuilder />);
    expect(screen.queryByText("Workload line 2")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /add workload line/i }));
    expect(screen.getByText("Workload line 2")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Remove line 2" }));
    expect(screen.queryByText("Workload line 2")).toBeNull();
  });

  it("shows validation errors instead of calculating invalid input", async () => {
    render(<WorkloadBuilder />);
    const requestsInput = await screen.findByLabelText(/monthly requests/i);
    fireEvent.change(requestsInput, { target: { value: "0" } });

    fireEvent.click(screen.getByRole("button", { name: /calculate my costs/i }));

    // Error appears inline under the Monthly requests field only.
    expect(
      await screen.findByText(/expected number to be >=1/i),
    ).toBeTruthy();
    expect(screen.queryByText(/please fix the following/i)).toBeNull();
  });

  it("restores a saved draft from localStorage after reload", async () => {
    window.localStorage.setItem(
      "tokencompass:draft:v1",
      JSON.stringify({
        version: 1,
        lines: [
          {
            id: "seed-line-1",
            providerId: "anthropic",
            modelId: "claude-sonnet-5-5",
            requestsPerMonth: 12_345,
            averageInputTokens: 900,
            averageOutputTokens: 250,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixShare: 0.2,
            batchEligibleShare: 0,
          },
        ],
      }),
    );

    render(<WorkloadBuilder />);

    const requestsInput = await screen.findByLabelText(/monthly requests/i);
    expect((requestsInput as HTMLInputElement).value).toBe("12345");
  });

  it("AI draft with missing fields: friendly errors, edits clear badges, then calculates", async () => {
    const missing = { value: null, origin: "missing" };
    const extraction = {
      schemaVersion: "1.0.0",
      lines: [
        {
          providerId: { value: "openai", origin: "explicit" },
          modelId: missing,
          requestsPerMonth: { value: 40_000, origin: "explicit" },
          averageInputTokens: missing,
          averageOutputTokens: missing,
          taskType: { value: "chat", origin: "explicit" },
          qualityRequirement: missing,
          repeatedPrefixShare: missing,
          batchEligibleShare: missing,
        },
      ],
      warnings: [],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => ({
        ok: true,
        json: async () =>
          String(input).includes("intake")
            ? { ok: true, data: extraction }
            : { ok: false, error: { code: "X", message: "no save" } },
      })),
    );

    const { container } = render(<WorkloadBuilder />);
    fireEvent.change(
      screen.getByLabelText(/your llm workload, in your own words/i),
      { target: { value: "support bot, 40k chats a month" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /extract workload/i }));

    await screen.findByLabelText(/monthly requests/i);
    // The AI draft replaces the line (new id), so re-query the input on
    // every poll instead of holding a reference to the old DOM node.
    await waitFor(() =>
      expect(
        (
          screen.getByLabelText(
            /monthly requests/i,
          ) as HTMLInputElement
        ).value,
      ).toBe("40000"),
    );

    // Calculate too early: inline errors under the missing fields only —
    // no bottom list, no raw field names, and no blocking errors for
    // quality/share defaults.
    fireEvent.click(screen.getByRole("button", { name: /calculate my costs/i }));
    const missingMsgs = await screen.findAllByText(/not in your description/i);
    expect(missingMsgs.length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/please fix the following/i)).toBeNull();
    expect(document.body.textContent).not.toMatch(
      /"modelId"|qualityRequirement/,
    );

    // Confirming the shown model value as-is (no value change) clears
    // only that field's error — re-picking the same dropdown option
    // fires no change event, so this button is the way to confirm it.
    fireEvent.click(
      screen.getByRole("button", { name: /confirm shown value for modelId/i }),
    );
    expect(screen.queryAllByText(/not in your description/i)).toHaveLength(2);

    // Fill the missing core fields — each edit confirms that field.
    const modelSelect = screen.getByLabelText(
      /current model/i,
    ) as HTMLSelectElement;
    fireEvent.change(modelSelect, {
      target: { value: modelSelect.options[1]?.value },
    });
    // Token inputs are queried by id suffix: the inline "Use this value"
    // button sits inside their labels, making label-text queries ambiguous.
    fireEvent.change(
      container.querySelector('input[id$="-input-tokens"]') as HTMLElement,
      { target: { value: "1200" } },
    );
    fireEvent.change(
      container.querySelector('input[id$="-output-tokens"]') as HTMLElement,
      { target: { value: "300" } },
    );
    // Inline errors clear as soon as their field is edited.
    expect(screen.queryAllByText(/not in your description/i)).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: /calculate my costs/i }));
    expect(await screen.findByText(/your estimated savings/i)).toBeTruthy();
  });

  it("calculates and shows results for a valid manual workload", async () => {
    render(<WorkloadBuilder />);
    fireEvent.click(screen.getByRole("button", { name: /calculate my costs/i }));

    expect(await screen.findByText(/your estimated savings/i)).toBeTruthy();
    expect(screen.getByText(/current monthly spend/i)).toBeTruthy();
  });
});
