import { expect, type TestFixtures } from "e2e";

/**
 * Taps a button on the topmost screen until the next screen shows `nextText`.
 * A native stack ignores touches while its transition runs, but the incoming
 * screen is already in the accessibility tree, so a first tap can be dropped.
 * Pushed screens keep the ones below them mounted, so the topmost screen's
 * button is the last match.
 */
export async function tapThrough(screen: TestFixtures["screen"], button: string, nextText: string) {
  await expect(async () => {
    await screen.getByRole("button", button, { visible: true }).last().tap();
    await expect(screen.getByText(nextText, { exact: false })).toBeVisible({ timeout: 5_000 });
  }).toPass();
}
