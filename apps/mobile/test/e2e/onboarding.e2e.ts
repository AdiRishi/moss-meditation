import { expect } from "e2e";

import { test } from "./fixtures";
import { completeOnboarding } from "./helpers/onboarding";

test("a first launch walks through setup and lands on Today", async ({ app, screen }) => {
  await completeOnboarding(screen);

  // Onboarding lives in SQLite, so a relaunch goes straight to Today.
  await app.restart();
  await expect(screen.getByText("Touch and hold to begin")).toBeVisible();
});
