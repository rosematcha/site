import { MemoryRouter } from "react-router-dom";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { safeWebsite } from "../hooks/guestbook";
import fixtures from "../test/fixtures/guestbook.json";

import GuestbookPage from "./GuestbookPage";

const entry = {
  id: "1",
  name: "Visitor",
  message: "A real entry.",
  website: "https://example.org/",
  date: "November 9, 2026",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("guestbook integration", () => {
  it("loads real API entries", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([entry])));
    render(
      <MemoryRouter>
        <GuestbookPage />
      </MemoryRouter>
    );
    expect(await screen.findByText(entry.message)).toBeVisible();
    expect(screen.getByRole("link", { name: "Visitor" })).toHaveAttribute(
      "href",
      "https://example.org/"
    );
  });

  it("handles an empty response without sample signatures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([])));
    render(
      <MemoryRouter>
        <GuestbookPage />
      </MemoryRouter>
    );
    expect(await screen.findByText("No entries yet.")).toBeVisible();
  });

  it("reports an invalid response and retries successfully", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("<html>Not found</html>", { status: 404 }))
      .mockResolvedValueOnce(Response.json([entry]));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter>
        <GuestbookPage />
      </MemoryRouter>
    );
    await userEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText(entry.message)).toBeVisible();
  });

  it("validates required fields before posting", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter>
        <GuestbookPage />
      </MemoryRouter>
    );
    await screen.findByText("No entries yet.");
    await user.click(screen.getByRole("button", { name: "Sign" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Write a message first.");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("submits the Netlify field contract and keeps the successful entry", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter>
        <GuestbookPage />
      </MemoryRouter>
    );
    await screen.findByText("No entries yet.");
    await user.type(screen.getByLabelText("Message"), "Hello from the test.");
    await user.type(screen.getByLabelText("Your name"), "Reese");
    await user.click(screen.getByRole("button", { name: "Sign" }));
    expect(await screen.findByText("Thanks for signing!")).toBeVisible();
    expect(screen.getByText("Hello from the test.")).toBeVisible();
    const payload: unknown = fetchMock.mock.calls[1]?.[1];
    if (!payload || typeof payload !== "object" || !("body" in payload) || !("method" in payload)) {
      throw new Error("Missing form request");
    }
    expect(payload.method).toBe("POST");
    expect(payload.body).toContain("form-name=guestbook");
    expect(payload.body).toContain("bot-field=");
    expect(screen.getByLabelText("Your name")).toHaveValue("");
  });

  it.each(fixtures.unsafeWebsites)("does not expose unsafe website links: %s", input => {
    expect(safeWebsite(input)).toBe("");
  });

  it("renders guest text literally and drops an unsafe author link", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([fixtures.unsafeEntry])));
    render(
      <MemoryRouter>
        <GuestbookPage />
      </MemoryRouter>
    );
    expect(await screen.findByText("<script>alert(1)</script>")).toBeVisible();
    expect(screen.queryByRole("link", { name: "Visitor" })).not.toBeInTheDocument();
  });
});
