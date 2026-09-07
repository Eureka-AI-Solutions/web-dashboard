import { type Page } from "@playwright/test";

export const TEST_USER = {
  email: process.env.E2E_USER_EMAIL ?? "e2e@vantyr.test",
  password: process.env.E2E_USER_PASSWORD ?? "e2e-test-pass-123",
};

export async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(TEST_USER.email);
  await page.getByLabel("Password").fill(TEST_USER.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(chat|documents)/);
}
