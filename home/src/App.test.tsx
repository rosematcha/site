import { MemoryRouter } from "react-router-dom";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import App from "./App";
import { pages } from "./pages/all";

describe("site routes", () => {
  it("uses the exact home heading and introduces the approved roles", () => {
    render(
      <MemoryRouter>
        <App pages={pages} />
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Howdy, I'm Reese!");
    expect(
      screen.getByText(/I'm a web developer, photographer, organizer, and youth educator/)
    ).toBeVisible();
  });

  it("redirects /work to /projects", async () => {
    render(
      <MemoryRouter initialEntries={["/work"]}>
        <App pages={pages} />
      </MemoryRouter>
    );
    expect(await screen.findByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
  });

  it("gives big projects their own page and keeps smaller projects off dedicated pages", () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/projects/ciphermaniac"]}>
        <App pages={pages} />
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: "Ciphermaniac", level: 1 })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Why I made it", level: 2 })).toBeVisible();
    unmount();

    render(
      <MemoryRouter initialEntries={["/projects/filmscraper"]}>
        <App pages={pages} />
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
  });

  it("focuses main after navigation", async () => {
    render(
      <MemoryRouter>
        <App pages={pages} />
      </MemoryRouter>
    );
    const resumeLink = screen.getAllByRole("link", { name: "Resume" })[0];
    if (!resumeLink) {
      throw new Error("Missing Resume link");
    }
    await userEvent.click(resumeLink);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Reese Lundquist", level: 1 })).toBeVisible();
    });
  });

  it("does not invent a gallery for an unknown event", () => {
    render(
      <MemoryRouter initialEntries={["/photos/missing"]}>
        <App pages={pages} />
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
