import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";

import type { MeditationStore } from "@/data/meditation-store";
import { TodayScreen } from "@/screens/today-screen";

import { InMemoryMeditationStore } from "../../helpers/in-memory-meditation-store";
import { resetMockHinge, setMockHinge } from "../../helpers/mock-hinge";
import { renderMeditationScreen } from "../../helpers/render-meditation-screen";

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ setParams: jest.fn() }),
}));

jest.mock("@/hooks/use-completion-sounds", () => ({
  useCompletionSounds: () => ({
    play: jest.fn(async () => undefined),
    playingSound: null,
    stop: jest.fn(async () => undefined),
  }),
}));

const FRIDAY_MORNING = new Date(2026, 11, 4, 6, 30).getTime();
const LENS_CENTRE = { nativeEvent: { locationX: 125, locationY: 125 } };
const FULL_BREATH_MS = 2_600;
const CROSSING_MS = 2_800;

async function renderToday() {
  const store = new InMemoryMeditationStore();
  const screen = await renderMeditationScreen(<TodayScreen />, { store });
  await waitFor(() => expect(screen.getByLabelText("Touch and hold to begin a 10 minutes sit")).toBeOnTheScreen());
  return screen;
}

/**
 * Testing Library drops responder events once `onStartShouldSetResponder`
 * returns false, but the native responder system keeps sending them to the
 * view that already holds the touch.
 */
async function releaseLens(lens: ReturnType<typeof screen.getByTestId>) {
  await act(async () => {
    lens.props.onResponderRelease();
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

  afterEach(() => {
    jest.useRealTimers();
  });

  it("begins a sit of the chosen length from the lens's accessibility action", async () => {
    const { getByLabelText, store } = await renderToday();

    await fireEvent.press(getByLabelText("20 minutes"));
    await fireEvent.press(getByLabelText("One minute more"));
    const lens = getByLabelText("Touch and hold to begin a 21 minutes sit");
    await fireEvent(lens, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await fireEvent(lens, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await fireEvent(lens, "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await act(async () => {
      jest.advanceTimersByTime(CROSSING_MS);
    });

    await expect(plannedMinutes(store)).resolves.toBe(19);
  });

  it("begins a sit once the lens is held for a full breath and released", async () => {
    const { getByTestId, getByText, store } = await renderToday();
    const lens = getByTestId("today.lens");

    await fireEvent(lens, "responderGrant", LENS_CENTRE);
    expect(getByText("Breathe in")).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(FULL_BREATH_MS);
    });
    expect(getByText("Let go")).toBeOnTheScreen();
    await releaseLens(lens);
    await act(async () => {
      jest.advanceTimersByTime(CROSSING_MS);
    });

    await expect(plannedMinutes(store)).resolves.toBe(10);
  });

  it("does not begin a sit when the hold ends before a full breath", async () => {
    const { getByTestId, getByText, store } = await renderToday();
    const lens = getByTestId("today.lens");

    await fireEvent(lens, "responderGrant", LENS_CENTRE);
    await act(async () => {
      jest.advanceTimersByTime(FULL_BREATH_MS - 600);
    });
    await releaseLens(lens);
    await act(async () => {
      jest.advanceTimersByTime(FULL_BREATH_MS + CROSSING_MS);
    });

    expect(getByText("Touch and hold to begin")).toBeOnTheScreen();
    await expect(plannedMinutes(store)).resolves.toBeNull();
  });

  it("offers a hold pad on the flat half in tabletop posture", async () => {
    const { getByRole, store } = await renderToday();

    await act(async () => {
      setMockHinge({ angle: 100, status: "partiallyOpen" });
    });
    const pad = getByRole("button", { name: "Touch and hold to begin" });
    await fireEvent(pad, "pressIn");
    await act(async () => {
      jest.advanceTimersByTime(FULL_BREATH_MS);
    });
    await fireEvent(getByRole("button", { name: "Let go" }), "pressOut");
    await act(async () => {
      jest.advanceTimersByTime(CROSSING_MS);
    });

    await expect(plannedMinutes(store)).resolves.toBe(10);
  });
});
