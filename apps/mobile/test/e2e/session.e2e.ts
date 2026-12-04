import { expect } from "e2e";

import { test } from "./fixtures";
import { completeOnboarding } from "./helpers/onboarding";

test("a running sit survives the app being closed", async ({ app, screen }) => {
  await completeOnboarding(screen);

  // One full breath on the lens begins the sit.
  await screen.getByTestId("today.lens").longPress({ duration: 3_200 });
  await expect(screen.getByText("Silent until the soft chime")).toBeVisible({ timeout: 10_000 });

  await app.restart();
  await expect(screen.getByText("Silent until the soft chime")).toBeVisible();
  await expect(screen.getByRole("button", "Pause")).toBeVisible();
});
