import { expect, type TestFixtures } from "e2e";

import { tapThrough } from "./navigation";

/**
 * Walks a fresh install through onboarding with the default choices and
 * flexible practice times. It turns off background completion sounds so Moss
 * asks for no notification permission, which simulators cannot grant ahead
 * of time.
 */
export async function completeOnboarding(screen: TestFixtures["screen"]) {
  await expect(screen.getByText("Welcome.")).toBeVisible();
  await tapThrough(screen, "Continue", "like to sit?");
  await tapThrough(screen, "Continue", "like to practise?");
  await tapThrough(screen, "Keep times flexible", "Hear the ending,");

  await screen.getByRole("switch", "Session completion").tap();
  await expect(screen.getByRole("switch", "Session completion", { checked: false })).toBeVisible();
  await tapThrough(screen, "Continue", "No sessions yet today");
}
