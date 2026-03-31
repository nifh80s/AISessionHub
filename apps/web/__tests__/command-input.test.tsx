import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CommandInput } from "../components/command-input";

describe("CommandInput", () => {
  it("submits the typed command", async () => {
    const onSubmit = vi.fn();

    render(<CommandInput onSubmit={onSubmit} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Send a command to this session"), {
        target: {
          value: "summarize"
        }
      });

      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });

    expect(onSubmit).toHaveBeenCalledWith("summarize");
  });
});
