import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App, { formatClicks } from "./App";

afterEach(cleanup);

describe("formatClicks", () => {
  it("uses singular only for one", () => {
    expect(formatClicks(0)).toBe("0 clicks");
    expect(formatClicks(1)).toBe("1 click");
    expect(formatClicks(2)).toBe("2 clicks");
  });
});

describe("App", () => {
  it("shows the title, the paragraph and a zero count", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "hello again" })).toBeTruthy();
    expect(screen.getByText("This page has been changed once.")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("0 clicks");
  });

  it("counts every click on the button", () => {
    render(<App />);
    const button = screen.getByRole("button", { name: "count again" });
    fireEvent.click(button);
    expect(screen.getByRole("status").textContent).toBe("1 click");
    fireEvent.click(button);
    fireEvent.click(button);
    expect(screen.getByRole("status").textContent).toBe("3 clicks");
  });
});
