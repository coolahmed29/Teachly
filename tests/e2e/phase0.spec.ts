/** Sign-up, preserved next, headers, axe, and a 390px viewport. */
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function seriousViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
}

test("sign-in and sign-up keep next", async ({ page }) => {
  await page.goto("/sign-in?next=%2Fstudent");
  await page.getByRole("link", { name: "Register" }).first().click();
  await expect(page).toHaveURL(/\/sign-up\?.*next=%2Fstudent/);
  await page.getByRole("link", { name: "Sign in" }).first().click();
  await expect(page).toHaveURL(/\/sign-in\?.*next=%2Fstudent/);
});

test("security headers are present", async ({ page }) => {
  const response = await page.goto("/sign-in");
  const headers = response?.headers() ?? {};
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(headers["strict-transport-security"]).toContain("max-age=63072000");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
});

test("sign-in and sign-up have no serious axe violations", async ({ page }) => {
  await page.goto("/sign-in");
  expect(await seriousViolations(page)).toEqual([]);
  await page.goto("/sign-up");
  expect(await seriousViolations(page)).toEqual([]);
});

test("390px auth pages do not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/sign-in", "/sign-up"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test("student sign-up verifies through Mailpit and lands on the student home", async ({ page, request }) => {
  test.setTimeout(90_000);
  const email = `e2e-${Date.now()}@teachly.test`;
  const password = "StudentPass!123";
  await page.goto("/sign-up?type=STUDENT");
  await page.getByLabel("Full name").fill("E2E Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Check your email to verify the account, then sign in.")).toBeVisible({ timeout: 45_000 });

  let verifyUrl = "";
  for (let attempt = 0; attempt < 30 && !verifyUrl; attempt += 1) {
    const list = await request.get("http://localhost:8025/api/v1/search?query=" + encodeURIComponent(email));
    const body = (await list.json()) as { messages?: { ID: string }[] };
    const id = body.messages?.[0]?.ID;
    if (id) {
      const message = await request.get(`http://localhost:8025/api/v1/message/${id}`);
      const mail = (await message.json()) as { HTML?: string; Text?: string };
      const raw = `${mail.HTML ?? ""} ${mail.Text ?? ""}`.replaceAll("&amp;", "&");
      verifyUrl = raw.match(/https?:\/\/[^\s"'<>]+/g)?.find((url) => url.includes("verify-email") || url.includes("token=")) ?? "";
    }
    if (!verifyUrl) await page.waitForTimeout(500);
  }
  expect(verifyUrl).toContain("http");
  await page.goto(verifyUrl);
  await page.goto("/sign-in?type=STUDENT");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/student/);
});
