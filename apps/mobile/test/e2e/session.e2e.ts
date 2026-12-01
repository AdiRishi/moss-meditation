import { expect } from "e2e";

import { test } from "./fixtures";
import { tapThrough } from "./helpers/navigation";
import { completeOnboarding } from "./helpers/onboarding";

test("a running session survives the app being closed", async ({ app, screen }) => {
  await completeOnboarding(screen);

  await tapThrough(screen, "Begin", "you like to sit?");
  await tapThrough(screen, "Begin", "Time remaining");

  await app.restart();
  await expect(screen.getByText("Time remaining")).toBeVisible();
  await expect(screen.getByRole("button", "Pause session")).toBeVisible();
});
