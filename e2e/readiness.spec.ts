import { test, expect } from "@playwright/test";
import { login } from "./helpers";


const API_HEALTH = process.env.E2E_API_HEALTH ?? "http://localhost:8080/health";
const AI_HEALTH = process.env.E2E_AI_HEALTH ?? "http://localhost:8000/health";

test.describe("app readiness", () => {
  test("both services report healthy", async ({ request }) => {
    expect((await request.get(API_HEALTH)).ok()).toBeTruthy();
    expect((await request.get(AI_HEALTH)).ok()).toBeTruthy();
  });

  test("login works and every authenticated surface renders", async ({ page }) => {
    await login(page);

    await page.goto("/chat");
    await expect(page.getByTestId("chat-input")).toBeVisible();
    await expect(page.getByTestId("chat-send")).toBeVisible();
    await expect(page.getByTestId("socratic-toggle")).toBeVisible();

    await page.goto("/documents");
    await expect(
      page.getByRole("button", { name: /upload/i }).first(),
    ).toBeVisible();
    await expect(page.getByTestId("generate-quiz-btn")).toBeVisible();

    await page.goto("/quizzes");
    await expect(page.getByRole("heading", { name: /quizzes/i })).toBeVisible();
  });
});
