import { act, fireEvent, waitFor } from "@testing-library/react-native";

import type { MeditationStore } from "@/data/meditation-store";
import { DEFAULT_PREFERENCES } from "@/domain/meditation";
import { TodayScreen } from "@/screens/today-screen";

import { finger } from "../../helpers/finger";
import { InMemoryMeditationStore, SlowFirstSaveStore } from "../../helpers/in-memory-meditation-store";
import { resetMockHinge, setMockHinge } from "../../helpers/mock-hinge";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";
import { resetWindowSize, setWindowSize } from "../../helpers/window-size";

jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(async () => undefined),
}));

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({
    play: jest.fn(async () => undefined),
    stop: jest.fn(async () => undefined),
  }),
}));

const FRIDAY_MORNING = new Date(2026, 11, 4, 6, 30).getTime();
const LENS_SIZE = 250;
const LENS_CENTRE = { x: LENS_SIZE / 2, y: LENS_SIZE / 2 };
const LENS_RIM = { x: LENS_SIZE / 2, y: 4 };
const FULL_BREATH_MS = 2_600;
const CROSSING_MS = 2_800;

async function renderToday(store: MeditationStore = new InMemoryMeditationStore()) {
  const screen = await renderMeditationScreen(<TodayScreen />, { store });
  await waitFor(() => expect(screen.getByLabelText("Touch and hold to sit for 10 minutes")).toBeOnTheScreen());
  return screen;
}

function lensTouch() {
  return finger("practice.lens");
}

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function plannedMinutes(store: MeditationStore) {
  const active = await store.loadActiveSession();
  return active ? active.plannedDurationMs / 60_000 : null;
}

describe("TodayScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FRIDAY_MORNING);
    resetMockHinge(null);
  });

  afterEach(async () => {
    jest.useRealTimers();
    await resetWindowSize();
  });

  it("begins a sit of the chosen length from the lens's accessibility action", async () => {
    const { getByLabelText, store } = await renderToday();

    await fireEvent.press(getByLabelText("20 minutes"));
    await fireEvent.press(getByLabelText("One minute more"));
    const lens = getByLabelText("Touch and hold to sit for 21 minutes");
    await fireEvent(lens, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await fireEvent(lens, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await fireEvent(lens, "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await wait(CROSSING_MS);

    await expect(plannedMinutes(store)).resolves.toBe(19);
  });

  it("opens the lens into a sit once it is held for a full breath and released", async () => {
    const { findByText, getByText, store } = await renderToday();
    const touch = lensTouch();

    await act(() => touch.down(LENS_CENTRE));
    expect(getByText("Breathe in")).toBeOnTheScreen();
    await wait(FULL_BREATH_MS);
    expect(getByText("Let go")).toBeOnTheScreen();
    await act(() => touch.lift(LENS_CENTRE));
    await wait(CROSSING_MS);

    await expect(plannedMinutes(store)).resolves.toBe(10);
    expect(await findByText("Silent until the soft chime")).toBeOnTheScreen();
    expect(getByText("10:00")).toBeOnTheScreen();
  });

  it("lets go of a full breath when the system takes the touch away", async () => {
    const { getByText, store } = await renderToday();
    const touch = lensTouch();

    await act(() => touch.down(LENS_CENTRE));
    await wait(FULL_BREATH_MS);
    expect(getByText("Let go")).toBeOnTheScreen();
    await act(() => touch.interrupt(LENS_CENTRE));
    await wait(CROSSING_MS);

    expect(getByText("Touch and hold to begin")).toBeOnTheScreen();
    await expect(plannedMinutes(store)).resolves.toBeNull();
  });

  it("does not begin a sit when the hold ends before a full breath", async () => {
    const { getByText, store } = await renderToday();
    const touch = lensTouch();

    await act(() => touch.down(LENS_CENTRE));
    await wait(FULL_BREATH_MS - 600);
    await act(() => touch.lift(LENS_CENTRE));
    await wait(FULL_BREATH_MS + CROSSING_MS);

    expect(getByText("Touch and hold to begin")).toBeOnTheScreen();
    await expect(plannedMinutes(store)).resolves.toBeNull();
  });

  it("lets go of a tap that ends before Today redraws and still begins a sit on the next hold", async () => {
    const { getByText, queryByText, store } = await renderToday();
    const touch = lensTouch();

    await act(async () => {
      touch.down(LENS_CENTRE);
      touch.lift(LENS_CENTRE);
    });
    await wait(FULL_BREATH_MS + CROSSING_MS);

    expect(queryByText("Let go")).not.toBeOnTheScreen();
    expect(getByText("Touch and hold to begin")).toBeOnTheScreen();
    await expect(plannedMinutes(store)).resolves.toBeNull();

    await act(() => touch.down(LENS_CENTRE));
    await wait(FULL_BREATH_MS);
    await act(() => touch.lift(LENS_CENTRE));
    await wait(CROSSING_MS);

    await expect(plannedMinutes(store)).resolves.toBe(10);
  });

  it("lets go of the hold when the touch drags out to the rim", async () => {
    const { getByText, store } = await renderToday();
    const touch = lensTouch();

    await act(() => touch.down(LENS_CENTRE));
    await wait(FULL_BREATH_MS / 2);
    await act(() => touch.drag(LENS_RIM));
    await wait(FULL_BREATH_MS);
    await act(() => touch.lift(LENS_RIM));
    await wait(CROSSING_MS);

    expect(getByText("Touch and hold to begin")).toBeOnTheScreen();
    await expect(plannedMinutes(store)).resolves.toBeNull();
  });

  it("finishes the breath from where the ring fell when the lens is pressed again", async () => {
    const { getByText, queryByText } = await renderToday();
    const touch = lensTouch();

    await act(() => touch.down(LENS_CENTRE));
    await wait(2_000);
    await act(() => touch.lift(LENS_CENTRE));
    await act(() => touch.down(LENS_CENTRE));
    await wait(500);
    expect(queryByText("Let go")).not.toBeOnTheScreen();
    await wait(200);

    expect(getByText("Let go")).toBeOnTheScreen();
  });

  it("offers a hold pad on the flat half in tabletop posture", async () => {
    const { getByRole, store } = await renderToday();

    await act(async () => {
      setMockHinge({ angle: 100, status: "partiallyOpen" });
    });
    const pad = getByRole("button", { name: "Touch and hold to begin" });
    await fireEvent(pad, "pressIn");
    await wait(FULL_BREATH_MS);
    await fireEvent(getByRole("button", { name: "Let go" }), "pressOut");
    await wait(CROSSING_MS);

    await expect(plannedMinutes(store)).resolves.toBe(10);
  });

  it.each([
    { window: "a phone held in landscape", width: 915, height: 412, hinge: null },
    { window: "a wide window just taller than a phone in landscape", width: 900, height: 530, hinge: null },
    { window: "a landscape tablet", width: 1280, height: 800, hinge: null },
    { window: "a foldable in tabletop posture", width: 750, height: 1334, hinge: "partiallyOpen" },
  ] as const)("opens the completion sounds in a sheet on $window", async ({ width, height, hinge }) => {
    await setWindowSize(width, height);
    resetMockHinge(hinge && { angle: 100, status: hinge });
    const { getByRole, queryByRole } = await renderToday();

    await fireEvent.press(getByRole("button", { name: "Completion sound, Soft chime" }));
    await fireEvent.press(getByRole("radio", { name: /^Wood tone/ }));
    await waitFor(() => expect(getByRole("radio", { name: /^Wood tone/ })).toBeChecked());
    await fireEvent.press(getByRole("button", { name: "Done" }));

    expect(queryByRole("radio", { name: /^Wood tone/ })).not.toBeOnTheScreen();
    expect(getByRole("button", { name: "Completion sound, Wood tone" })).toBeOnTheScreen();
  });

  it("keeps the last sound chosen while an earlier choice is still saving", async () => {
    const store = new SlowFirstSaveStore({ preferences: { ...DEFAULT_PREFERENCES, completionSound: "soft-chime" } });
    const { getByRole } = await renderToday(store);

    await fireEvent.press(getByRole("button", { name: "Completion sound, Soft chime" }));
    await fireEvent.press(getByRole("radio", { name: /^Low bowl/ }));
    await fireEvent.press(getByRole("radio", { name: /^Soft chime/ }));
    store.finishFirstSave();

    await waitFor(() => expect(getByRole("radio", { name: /^Soft chime/ })).toBeChecked());
    await expect(store.loadPreferences()).resolves.toMatchObject({ completionSound: "soft-chime" });
  });
});
