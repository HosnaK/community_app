import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { supabaseAnonKey, supabaseUrl } from "../lib/supabase/env";
import { readTestUsers, type TestUser } from "./users";

const spam = "Buy cheap followers now!! DM me at promo-deals.example.com";
const vegan = "Eat vegan for a week";
const meal = "Made my first meal";
const responsible = "Be more responsible";
const progress = "Doing good with it so far";
const sugarGoal = "No sugar for a week";
const sugarUpdate = "I made it!";

test("three people share goals, cheer, and ask the coach", async ({ browser }) => {
  test.setTimeout(240_000);
  const [sara, jordan, alex] = await readTestUsers();
  const [saraSession, jordanSession, alexSession] = await Promise.all([
    signIn(browser, sara),
    signIn(browser, jordan),
    signIn(browser, alex),
  ]);

  let veganGoalId = "";

  await test.step("Sara creates a vegan goal and posts her first meal", async () => {
    veganGoalId = await createGoal(saraSession.page, vegan);
    await postUpdate(saraSession.page, meal, "published");
    await expectPublished(saraSession.page, vegan, meal);
  });

  await test.step("Jordan cheers Sara's meal while a spam update is stopped", async () => {
    const cheerPage = await jordanSession.context.newPage();
    await Promise.all([
      (async () => {
        await openFeed(cheerPage);
        await cheer(cheerPage, vegan, meal);
        await expect(cheerButton(cheerPage, vegan)).toHaveText(/Cheered 1/);
      })(),
      (async () => {
        await createGoal(jordanSession.page, responsible);
        await postUpdate(jordanSession.page, spam, "stopped");
        await Promise.all([
          expectFeedToHide(saraSession.page, spam),
          expectFeedToHide(alexSession.page, spam),
        ]);
      })(),
    ]);
    await cheerPage.close();
  });

  await test.step("Jordan posts real progress on being more responsible", async () => {
    await postUpdate(jordanSession.page, progress, "published");
    await expectPublished(jordanSession.page, responsible, progress);
  });

  await test.step("Alex cheers both published updates, once each", async () => {
    const saraCard = await alexSession.context.newPage();
    const jordanCard = await alexSession.context.newPage();
    await Promise.all([
      (async () => {
        await openFeed(saraCard);
        await cheer(saraCard, vegan, meal);
        await expect(cheerButton(saraCard, vegan)).toHaveText(/Cheered 2/);
      })(),
      (async () => {
        await openFeed(jordanCard);
        await cheer(jordanCard, responsible, progress);
        await expect(cheerButton(jordanCard, responsible)).toHaveText(/Cheered 1/);
      })(),
    ]);

    await test.step("Alex cannot add a second cheer to Sara's meal", async () => {
      const button = cheerButton(saraCard, vegan);
      await button.click();
      await expect(button).toHaveText(/^(Cheer|Cheered) [012]$/);
      await expect(button).not.toHaveText(/3/);
    });

    await saraCard.close();
    await jordanCard.close();
  });

  await test.step("Alex asks the coach how to stop eating sugar", async () => {
    await alexSession.page.goto("/goals");
    await alexSession.page.getByRole("button", { name: "Ask my AI coach" }).click();
    await alexSession.page.getByLabel("Your question").fill("How can I stop eating sugar?");
    await alexSession.page.getByRole("button", { name: "Ask", exact: true }).click();
    const reply = alexSession.page.locator("article").filter({
      has: alexSession.page.getByRole("heading", { name: "Next step" }),
    });
    await expect(reply.getByRole("heading", { name: "Tip" })).toBeVisible({ timeout: 30_000 });
    await expect(reply.locator("p").first()).not.toBeEmpty();
    await expect(reply.locator("p").nth(1)).not.toBeEmpty();
  });

  await test.step("Alex shares a sugar-free week", async () => {
    await createGoal(alexSession.page, sugarGoal);
    await postUpdate(alexSession.page, sugarUpdate, "published");
    await expectPublished(alexSession.page, sugarGoal, sugarUpdate);
  });

  await test.step("Each person only sees their own goals", async () => {
    await Promise.all([
      expectOwnGoals(saraSession.page, [vegan], [responsible, sugarGoal]),
      expectOwnGoals(jordanSession.page, [responsible], [vegan, sugarGoal]),
      expectOwnGoals(alexSession.page, [sugarGoal], [vegan, responsible]),
    ]);
  });

  await test.step("Jordan cannot change or delete Sara's goal or update", async () => {
    await jordanSession.page.goto(`/goals/${veganGoalId}`);
    await expect(jordanSession.page.getByText("This goal could not be found.")).toBeVisible();
    await expect(jordanSession.page.getByRole("button", { name: "Delete" })).toHaveCount(0);

    const stolen = await jordanSession.context.request.post("/api/posts", {
      data: { goalId: veganGoalId, text: "This is not my goal" },
    });
    expect(stolen.status()).toBe(403);

    const token = await accessToken(jordanSession.context);
    const deletedGoal = await rest(token, `goals?id=eq.${veganGoalId}`, "DELETE");
    expect(rowsOf(deletedGoal)).toEqual([]);

    const renamed = await rest(token, `goals?id=eq.${veganGoalId}`, "PATCH", {
      title: "Taken over",
    });
    expect(rowsOf(renamed)).toEqual([]);

    const found = await rest(
      token,
      `updates?text=eq.${encodeURIComponent(meal)}&select=id`,
      "GET",
    );
    const updateId = rowsOf(found)[0]?.id;
    if (updateId) {
      const deletedUpdate = await rest(token, `updates?id=eq.${updateId}`, "DELETE");
      expect(rowsOf(deletedUpdate)).toEqual([]);
    }

    await saraSession.page.goto(`/goals/${veganGoalId}`);
    await expect(saraSession.page.getByRole("heading", { name: vegan, level: 1 })).toBeVisible();
    await expect(saraSession.page.getByText(meal)).toBeVisible();
  });

  await saraSession.context.close();
  await jordanSession.context.close();
  await alexSession.context.close();
});

async function signIn(browser: Browser, user: TestUser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  const submit = page.getByRole("button", { name: "Log in" });
  await expect(submit).toBeEnabled({ timeout: 25_000 });
  await submit.click();
  await page.waitForURL("**/feed");
  return { context, page };
}

async function createGoal(page: Page, title: string) {
  await page.goto("/goals");
  await expect(page.getByText("Checking coach tips for today…")).toHaveCount(0);
  await expect(page.getByText(/of 10 coach tips left today/)).toBeVisible();
  const titleBox = page.getByRole("textbox", { name: "Title" });
  const link = page.getByRole("link", { name: title, exact: true });
  const notice = page.locator("p.text-red-700");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const saved = page.waitForResponse(
      (result) => result.request().method() === "POST" && result.url().includes("/goals"),
    );
    await titleBox.fill(title);
    await page.getByRole("button", { name: "Add goal" }).click();
    await saved;
    await expect(link.or(notice)).toBeVisible();
    if (await link.isVisible()) break;
    const message = (await notice.innerText()).trim();
    if (!message.includes("waiting for review") || attempt === 2) {
      throw new Error(message);
    }
  }
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  await link.click();
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  return href?.split("/").pop() ?? "";
}

async function postUpdate(page: Page, text: string, outcome: "published" | "stopped") {
  const box = page.getByRole("textbox", { name: "Post update" });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = page.waitForResponse(
      (result) => result.url().includes("/api/posts") && result.request().method() === "POST",
    );
    await box.fill(text);
    await page.getByRole("button", { name: "Post update" }).click();
    const result = await response;
    if (outcome === "stopped") {
      expect(result.status()).toBe(422);
      await expect(
        page
          .getByText("waiting for review, thank you for your patience")
          .or(page.locator("p.text-red-700"))
          .first(),
      ).toBeVisible();
      return;
    }
    if (result.ok()) return;
    const body = (await result.json().catch(() => null)) as { status?: string; error?: string } | null;
    if (body?.status === "review" && attempt < 2) continue;
    expect(result.ok(), body?.error ?? "The update was not published.").toBeTruthy();
  }
}

async function openFeed(page: Page) {
  await page.goto("/feed");
  await expect(page.getByText("Loading feed…")).toHaveCount(0);
  await expect(
    page.getByTestId("feed-card").first().or(page.getByText("No progress updates yet.")),
  ).toBeVisible();
}

async function expectPublished(page: Page, title: string, text: string) {
  await openFeed(page);
  const item = feedCard(page, title);
  await expect(item.getByText(text, { exact: true })).toBeVisible();
  await expect(item.getByText("waiting for review, thank you for your patience")).toHaveCount(0);
}

async function expectFeedToHide(page: Page, text: string) {
  await openFeed(page);
  await expect(page.getByTestId("feed-card").filter({ hasText: text })).toHaveCount(0);
}

function feedCard(page: Page, title: string) {
  return page.getByTestId("feed-card").filter({
    has: page.getByRole("heading", { name: title, level: 2 }),
  });
}

function cheerButton(page: Page, title: string) {
  return feedCard(page, title).getByTestId("cheer-button");
}

async function cheer(page: Page, title: string, updateText: string) {
  const item = feedCard(page, title);
  await expect(item.getByText(updateText, { exact: true })).toBeVisible();
  await item.getByTestId("cheer-button").click();
}

async function expectOwnGoals(page: Page, visible: string[], hidden: string[]) {
  await page.goto("/goals");
  await expect(page.getByText("Loading goals…")).toHaveCount(0);
  for (const title of visible) {
    await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
  }
  for (const title of hidden) {
    await expect(page.getByRole("link", { name: title, exact: true })).toHaveCount(0);
  }
}

async function accessToken(context: BrowserContext) {
  const cookies = await context.cookies();
  const names = cookies.map((cookie) => cookie.name);
  const baseName = names.find(
    (name) => name.includes("-auth-token") && !name.includes("code-verifier"),
  );
  if (!baseName) {
    throw new Error("Signed-in session cookie was missing.");
  }

  const key = baseName.replace(/\.\d+$/, "");
  const whole = cookies.find((cookie) => cookie.name === key)?.value;
  const combined =
    whole ??
    cookies
      .filter((cookie) => cookie.name.startsWith(`${key}.`))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      .map((cookie) => cookie.value)
      .join("");

  const decoded = combined.startsWith("base64-")
    ? Buffer.from(combined.slice("base64-".length), "base64url").toString("utf8")
    : combined;
  const session = JSON.parse(decoded) as { access_token?: string };
  if (!session.access_token) {
    throw new Error("Signed-in session did not include an access token.");
  }
  return session.access_token;
}

async function rest(
  token: string,
  path: string,
  method: "GET" | "PATCH" | "DELETE",
  body?: unknown,
) {
  const response = await fetch(`${supabaseUrl()}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: supabaseAnonKey(),
      Authorization: `Bearer ${token}`,
      Prefer: "return=representation",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return response.json() as Promise<unknown>;
}

function rowsOf(body: unknown) {
  return Array.isArray(body) ? (body as { id?: string }[]) : [];
}
