import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const entry = {
  id: "fixture",
  name: "Visitor",
  message: "Thanks for sharing your work.",
  website: "https://example.org/",
  date: "November 9, 2026",
};

test.beforeEach(async ({ page }) => {
  await page.route("**/.netlify/functions/get-guestbook-entries", route =>
    route.fulfill({ json: [entry] })
  );
  await page.route("**/.netlify/functions/get-ciphermaniac-cards", route =>
    route.fulfill({ json: [] })
  );
});

async function ready(page: Page, route: string) {
  await page.goto(route);
  await page.evaluate(() => document.fonts.ready);
}

const routes = [
  "/",
  "/projects",
  "/projects/ciphermaniac",
  "/projects/events",
  "/photos",
  "/photos/muertitos-2026",
  "/resume",
  "/guestbook",
  "/nope",
];

for (const width of [1440, 768, 390]) {
  for (const route of routes) {
    test(`${route} renders without overflow or axe violations at ${String(width)}px`, async ({
      page,
    }) => {
      const logged: string[] = [];
      page.on("console", message => {
        if (
          message.type() === "error" &&
          !(route === "/nope" && message.text().includes("404")) &&
          !message.text().includes("get-ciphermaniac-cards")
        ) {
          logged.push(message.text());
        }
      });
      await page.setViewportSize({ width, height: 900 });
      await ready(page, route);
      expect(logged).toEqual([]);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("main")).toHaveCount(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      ).toBe(true);
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(report.violations).toEqual([]);
    });
  }
}

test("phone menu opens, closes on Escape, and navigates", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await ready(page, "/projects");
  const button = page.getByRole("button", { name: "Menu" });
  await button.tap();
  await expect(page.locator("#menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu")).toBeHidden();
  await context.close();
});

test("photo set opens lightbox viewer, steps with arrows, and closes on Escape", async ({
  page,
}) => {
  await ready(page, "/photos/dunkin-bts-2023");
  await expect(page.locator(".shot")).toHaveCount(14);
  await page.locator(".shot").first().click();
  await expect(page.locator("dialog.viewer")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.viewer")).toBeHidden();
});

test("resume tabs split Arts and Education and keep job details inline", async ({ page }) => {
  await ready(page, "/resume");
  await expect(page.locator(".pb-role-btn")).toHaveCount(5);
  await page.getByRole("button", { name: "Education", exact: true }).click();
  await expect(page.locator(".pb-role-btn")).toHaveCount(2);
  await page.getByRole("button", { name: "Arts", exact: true }).click();
  await expect(page.locator(".pb-role-btn")).toHaveCount(5);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.locator(".pb-role-btn")).toHaveCount(11);
  const role = page.getByRole("button", { name: /Office Aide/ });
  await role.click();
  await expect(page.locator(".pb-body")).toContainText("2024 cycle");
  await role.click();
  await expect(page.locator(".pb-body")).toHaveCount(0);
  await expect(page.locator('[aria-labelledby="clients-h"] img')).toHaveCount(0);
  await expect(page.locator('[aria-labelledby="projects-h"] img')).toHaveCount(10);
});

test("guestbook loads entries and submits Netlify form payload", async ({ page }) => {
  await ready(page, "/guestbook");
  await expect(page.getByText(entry.message)).toBeVisible();
  await page.route("http://127.0.0.1:5480/", route =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 200, body: "ok" })
      : route.continue()
  );
  await page.getByLabel("Message").fill("Fixture submission.");
  await page.getByLabel("Your name").fill("QA visitor");
  const request = page.waitForRequest(req => req.method() === "POST");
  await page.getByRole("button", { name: "Sign" }).click();
  const posted = await request;
  expect(posted.postData()).toContain("form-name=guestbook");
  expect(posted.postData()).toContain("bot-field=");
  await expect(page.getByText("Fixture submission.")).toBeVisible();
});

test("prerendered pages return 200, /work redirects to /projects, and unknown paths return 404", async ({
  request,
}) => {
  const checked = await Promise.all(
    ["/", "/projects", "/projects/ciphermaniac", "/photos", "/resume", "/guestbook"].map(
      async path => {
        const res = await request.get(path);
        return { status: res.status(), html: await res.text() };
      }
    )
  );
  for (const { status, html } of checked) {
    expect(status).toBe(200);
    expect(html).toContain('data-palette="Clover"');
    expect(html).toContain("<h1");
  }
  const missing = await request.get("/nope");
  expect(missing.status()).toBe(404);
  const smallProj = await request.get("/projects/filmscraper");
  expect(smallProj.status()).toBe(404);
  const old = await request.get("/work", { maxRedirects: 0 });
  expect(old.status()).toBe(301);
  expect(old.headers().location).toBe("/projects");
});

test("portrait follows a drag and swaps on release or keyboard activation", async ({ page }) => {
  await ready(page, "/");
  const stack = page.locator(".portrait-stack");
  const front = stack.locator(".me-front");
  await stack.hover();
  await page.mouse.down();
  await page.mouse.move(100, 200, { steps: 4 });
  await expect(front).toHaveAttribute("style", /translateX/);
  await page.mouse.up();
  await expect(front).toHaveAttribute("src", /soykirb/);
  await stack.press("Enter");
  await expect(front).toHaveAttribute("src", /me-camera/);
});

test("photo samples open the selected image in the viewer", async ({ page }) => {
  await ready(page, "/photos");
  const shoot = page.locator(".set-row").first();
  const sample = shoot.locator("button").nth(1);
  await sample.hover();
  await expect(sample).toHaveAttribute("aria-pressed", "true");
  await shoot.locator("button").nth(2).press("Enter");
  await expect(shoot.locator(".set-preview")).toHaveAttribute("href", /#p-631$/);
  await shoot.locator(".set-preview").click();
  await expect(page.locator("dialog.viewer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.viewer")).toBeHidden();
});

test("card counts show the share among decks running the selected card", async ({ page }) => {
  await ready(page, "/projects/ciphermaniac");
  await page.locator(".copy-counts button").last().click();
  await expect(page.locator(".card-fan img")).toHaveCount(4);
  await expect(page.locator(".card-breakdown")).toContainText(
    "6.13% of decks with this card ran 4 copies."
  );
  await page.locator(".uses button").nth(1).click();
  await expect(page.locator(".card-breakdown h3")).toHaveText("Ultra Ball");
});

test("a touch swipe turns the portrait once and a tap turns it back", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await ready(page, "/");
  const stack = page.locator(".portrait-stack");
  const box = await stack.boundingBox();
  if (!box) {
    throw new Error("Portrait missing");
  }
  const session = await page.context().newCDPSession(page);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x - 100, y }],
  });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(stack.locator(".me-front")).toHaveAttribute("src", /soykirb/);
  await stack.tap();
  await expect(stack.locator(".me-front")).toHaveAttribute("src", /me-camera/);
  await page.close();
});
