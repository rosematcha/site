import { MemoryRouter } from "react-router-dom";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ResumePage from "./ResumePage";

function renderResume(path = "/resume") {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ResumePage />
    </MemoryRouter>
  );
}

describe("resume page", () => {
  it("opens on Key with five key roles, one-line summaries, and no domain chips", () => {
    renderResume();
    expect(screen.getByRole("button", { name: "Key" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("group", { name: "Playbill variant" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(5);
    expect(screen.getByText(/Maintain 100\+ devices/)).toBeVisible();
    expect(
      screen.getAllByRole("heading", { name: "Client work", level: 2 }).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("heading", { name: "Personal projects", level: 2 }).length
    ).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Education", level: 2 })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Skills", level: 2 })).not.toBeInTheDocument();
  });

  it("splits Arts and Education into separate tabs with Freelance Photography in Arts", async () => {
    const user = userEvent.setup();
    renderResume();
    await user.click(screen.getByRole("button", { name: "Education" }));
    expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Skills", level: 2 })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Arts" }));
    expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(5);
    expect(screen.getByRole("button", { name: /Freelance Photography/ })).toBeVisible();
  });

  it("expands and closes one role without hiding the others", async () => {
    const user = userEvent.setup();
    renderResume();
    const role = screen.getByRole("button", { name: /Systems Administrator/ });
    await user.click(role);
    expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(4);
    expect(role).toHaveAttribute("aria-expanded", "true");
    await user.click(role);
    expect(role).toHaveAttribute("aria-expanded", "false");
  });
  it("links lead projects internally and clients directly to their live URLs", () => {
    renderResume();
    expect(screen.getByRole("link", { name: "Ciphermaniac" })).toHaveAttribute(
      "href",
      "/projects/ciphermaniac"
    );
    expect(screen.getByRole("link", { name: "SAY Sí" })).toHaveAttribute(
      "href",
      "https://saysi.org"
    );
  });

  it("prints when Print / PDF is clicked", async () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => undefined);
    const user = userEvent.setup();
    renderResume();
    await user.click(screen.getByRole("button", { name: "Print / PDF" }));
    expect(printSpy).toHaveBeenCalledOnce();
    printSpy.mockRestore();
  });
});
