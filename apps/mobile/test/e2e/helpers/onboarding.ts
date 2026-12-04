import { expect, type TestFixtures } from "e2e";

import { tapThrough } from "./navigation";

/**
 * Walks a fresh install through onboarding with the default days and anchors.
 * It turns off the completion sound for a locked phone so Moss asks for no
 * notification permission, which simulators cannot grant ahead of time.
 */
export async function completeOnboarding(screen: TestFixtures["screen"]) {
  await expect(screen.getByText("Moss keeps the time, so you can let go of it.")).toBeVisible();
  await tapThrough(screen, "Continue", "Which days will you sit?");
  await tapThrough(screen, "Continue", "When in the day?");
  await tapThrough(screen, "Continue", "How should Moss reach you?");

  // Android appends the switch state to its name, such as ", on".
  const lockedSound = /^Play the completion sound when the screen is locked(, (on|off))?$/;
  await screen.getByRole("switch", lockedSound).tap();
  await expect(screen.getByRole("switch", lockedSound, { checked: false })).toBeVisible();
  await tapThrough(screen, "Start practising", "Touch and hold to begin");
}
