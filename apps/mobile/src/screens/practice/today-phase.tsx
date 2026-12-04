import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { View, useWindowDimensions, type AccessibilityActionEvent } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { AnchorRows, DayLine } from "@/components/screens/practice/day-line";
import { DurationPresets } from "@/components/screens/practice/duration-presets";
import { HoldPad } from "@/components/screens/practice/hold-pad";
import { dialMinutes } from "@/components/screens/practice/lens-dial";
import { LENS_RIM_RATIO } from "@/components/screens/practice/optical-lens";
import { isShortWindow, type LensTouch, type PracticeScene } from "@/components/screens/practice/practice-stage";
import { SoundRow } from "@/components/screens/practice/sound-row";
import { WeekMini } from "@/components/screens/practice/week-mini";
import { CompletionSoundOptions } from "@/components/ui/moss/completion-sound-options";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossSheet } from "@/components/ui/moss/moss-sheet";
import type { SkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { toLocalDateKey } from "@/domain/date-time";
import { MAX_SESSION_MINUTES, clampSessionMinutes, type CompletionSound } from "@/domain/meditation";
import { buildRhythmDay, buildRhythmScore } from "@/domain/rhythm";
import { minutesLabel, todayHeadline } from "@/domain/rhythm-language";
import { useCompletionSounds } from "@/hooks/use-completion-sounds";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/cn";
import { impactHaptic, successHaptic } from "@/lib/haptics";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useMeditation } from "@/providers/meditation-provider";

/** One breath in: holding the lens this long begins a sit. */
const HOLD_TO_BEGIN_MS = 2_600;
const CROSS_MS = 2_800;
const REDUCED_CROSS_MS = 500;
const RETURN_MS = 2_000;
const REDUCED_RETURN_MS = 400;
const RELEASE_MS = 700;
export const IDLE_ORB = 0.45;
const easeInOut = Easing.inOut(Easing.cubic);

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });

type Stage = "idle" | "holding" | "full" | "crossing" | "returning";

/** How Today was reached: back from a sit that ended unsaved, or from the arrival after one. */
export type TodayEntry = { from: "sit" | "arrival"; key: number };

function isOnRim(x: number, y: number, radius: number) {
  return Math.hypot(x - radius, y - radius) / radius >= LENS_RIM_RATIO;
}

/**
 * Today on the practice stage: the day's headline, the lens as a dial, and
 * the one-breath hold that opens it into a sit. Coming back from a sit, the
 * lens closes and its ring unwinds from where the sit left it.
 */
export function useTodayPhase({
  controls,
  entry,
  sitProgress,
}: {
  controls: SkyControls;
  entry: TodayEntry | null;
  /** The ring of the sit that just ended, which the return unwinds from. */
  sitProgress: SharedValue<number>;
}): PracticeScene {
  const layout = useAdaptiveLayout();
  const window = useWindowDimensions();
  const { completedSessions, preferences, reducedMotion, savePreferences, startSession } = useMeditation();
  const nowMs = useNow();
  const { play } = useCompletionSounds();
  const [stage, setStage] = useState<Stage>("idle");
  // Touches can begin and end before React commits a stage, so handlers read this instead.
  const stageRef = useRef<Stage>("idle");
  const [returning, setReturning] = useState<TodayEntry | null>(null);
  const [minutes, setMinutes] = useState(preferences.lastDurationMinutes);
  const [soundOpen, setSoundOpen] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const minutesRef = useRef(minutes);
  const touchMode = useRef<"dial" | "hold" | null>(null);
  const handledReturnKey = useRef<number | null>(null);
  const { end, hold, open, orb, rest } = controls;
  const base = useSharedValue(minutes / MAX_SESSION_MINUTES);
  /** Where the ring stood when the lens opened fully: empty after a crossing, the sit's ring after a return. */
  const ringFrom = useSharedValue(0);
  const progress = useDerivedValue(() => base.get() + (ringFrom.get() - base.get()) * open.get());
  const recedeStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - hold.get() * 1.25) }));
  const numeralStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - open.get() * 3),
    transform: [{ scale: reducedMotion ? 1 : 1 + hold.get() * (1 - open.get()) * 0.05 }],
  }));

  const setStageSync = (next: Stage) => {
    stageRef.current = next;
    setStage(next);
  };

  if (entry && entry.key !== returning?.key) {
    setReturning(entry);
    setStage("returning");
  }

  const returnDuration = useEffectEvent(() => (reducedMotion ? REDUCED_RETURN_MS : RETURN_MS));

  // A layout effect sets the ring's starting point before the first frame of Today shows.
  useLayoutEffect(() => {
    if (!returning || returning.key === handledReturnKey.current) {
      return;
    }
    handledReturnKey.current = returning.key;
    stageRef.current = "returning";
    const config = {
      duration: returnDuration(),
      easing: easeInOut,
      reduceMotion: ReduceMotion.Never,
    };
    const settle = () => {
      if (stageRef.current === "returning") {
        stageRef.current = "idle";
        setStage("idle");
      }
    };
    ringFrom.set(returning.from === "arrival" ? 1 : Math.min(1, sitProgress.get()));
    open.set(
      withTiming(0, config, (finished) => {
        if (finished) {
          scheduleOnRN(settle);
        }
      }),
    );
    hold.set(withTiming(0, config));
    end.set(withTiming(0, config));
    rest.set(withTiming(0, config));
    orb.set(withTiming(IDLE_ORB, config));
  }, [end, hold, open, orb, rest, returning, ringFrom, sitProgress]);

  const setDuration = (next: number) => {
    const clamped = clampSessionMinutes(next);
    minutesRef.current = clamped;
    setMinutes(clamped);
    base.set(
      reducedMotion ? clamped / MAX_SESSION_MINUTES : withTiming(clamped / MAX_SESSION_MINUTES, { duration: 180 }),
    );
  };

  const settleClosed = () => {
    open.set(withTiming(0, { duration: RELEASE_MS }));
    hold.set(withTiming(0, { duration: RELEASE_MS }));
    orb.set(withTiming(IDLE_ORB, { duration: RELEASE_MS }));
  };

  const begin = async () => {
    try {
      await startSession(minutesRef.current);
    } catch {
      setStartFailed(true);
      setStageSync("idle");
      settleClosed();
    }
  };

  const startSit = () => void begin();

  const cross = () => {
    const duration = reducedMotion ? REDUCED_CROSS_MS : CROSS_MS;
    setStageSync("crossing");
    setStartFailed(false);
    ringFrom.set(0);
    hold.set(1);
    orb.set(withTiming(1, { duration, reduceMotion: ReduceMotion.Never }));
    open.set(
      withTiming(1, { duration, easing: easeInOut, reduceMotion: ReduceMotion.Never }, (finished) => {
        if (finished) {
          scheduleOnRN(startSit);
        }
      }),
    );
  };

  const fillBreath = () => {
    if (stageRef.current === "holding") {
      successHaptic();
      setStageSync("full");
    }
  };

  // The ring and the moment to let go share one clock: the hold's own timing.
  // A press during the release picks the ring up where it has fallen to.
  const startHold = () => {
    if (stageRef.current !== "idle") {
      return;
    }
    impactHaptic();
    setStageSync("holding");
    const breath = {
      duration: HOLD_TO_BEGIN_MS * (1 - hold.get()),
      easing: Easing.linear,
      reduceMotion: ReduceMotion.Never,
    };
    hold.set(
      withTiming(1, breath, (finished) => {
        if (finished) {
          scheduleOnRN(fillBreath);
        }
      }),
    );
    orb.set(withTiming(1, breath));
  };

  const releaseHold = () => {
    setStageSync("idle");
    hold.set(withTiming(0, { duration: RELEASE_MS, reduceMotion: ReduceMotion.Never }));
    orb.set(withTiming(IDLE_ORB, { duration: RELEASE_MS }));
  };

  const endHold = () => {
    if (stageRef.current === "full") {
      cross();
    } else if (stageRef.current === "holding") {
      releaseHold();
    }
  };

  const touch: LensTouch = {
    begin: (x, y, radius) => {
      if (stageRef.current !== "idle") {
        return;
      }
      if (isOnRim(x, y, radius)) {
        touchMode.current = "dial";
        setDuration(dialMinutes(x, y, radius, minutesRef.current));
      } else {
        touchMode.current = "hold";
        startHold();
      }
    },
    move: (x, y, radius) => {
      if (touchMode.current === "dial") {
        setDuration(dialMinutes(x, y, radius, minutesRef.current));
      } else if (touchMode.current === "hold" && isOnRim(x, y, radius)) {
        touchMode.current = null;
        releaseHold();
      }
    },
    end: () => {
      const mode = touchMode.current;
      touchMode.current = null;
      if (mode === "hold") {
        endHold();
      }
    },
    cancel: () => {
      const mode = touchMode.current;
      touchMode.current = null;
      if (mode === "hold") {
        releaseHold();
      }
    },
  };

  const onLensAction = (event: AccessibilityActionEvent) => {
    if (stageRef.current !== "idle") {
      return;
    }
    if (event.nativeEvent.actionName === "activate") {
      cross();
    } else if (event.nativeEvent.actionName === "increment") {
      setDuration(minutesRef.current + 1);
    } else if (event.nativeEvent.actionName === "decrement") {
      setDuration(minutesRef.current - 1);
    }
  };

  const chooseSound = (sound: CompletionSound) => {
    void play(sound).catch(() => undefined);
    void savePreferences({ completionSound: sound });
  };

  const rhythmInput = {
    sessions: completedSessions,
    practiceTimes: preferences.practiceTimes,
    weekdays: preferences.selectedWeekdays,
    nowMs,
  };
  const day = buildRhythmDay(toLocalDateKey(nowMs), rhythmInput);
  const isHolding = stage === "holding" || stage === "full";
  const caption =
    stage === "full"
      ? "Let go"
      : stage === "holding"
        ? "Breathe in"
        : stage === "idle"
          ? "Touch and hold to begin"
          : "";
  const interactive = stage === "idle";
  const soundInSheet = layout === "stacked" || (layout === "side-by-side" && isShortWindow(window));

  const heading = (
    <Animated.View key="today" style={recedeStyle} pointerEvents={interactive ? "auto" : "none"}>
      <Typography variant="eyebrow">{DATE_FORMATTER.format(new Date(nowMs))}</Typography>
      <Typography
        accessibilityRole="header"
        variant="h1"
        className={layout === "tabletop" ? "mt-1.5 text-[25px] leading-[29px]" : "mt-1.5"}
      >
        {todayHeadline(day, nowMs)}
      </Typography>
      {layout === "tabletop" ? (
        <View className="mt-[18px]">
          <AnchorRows day={day} nowMs={nowMs} />
        </View>
      ) : (
        <DayLine day={day} practiceTimes={preferences.practiceTimes} nowMs={nowMs} />
      )}
    </Animated.View>
  );

  const setup = (
    <Animated.View
      key="today"
      style={recedeStyle}
      pointerEvents={interactive ? "auto" : "none"}
      className="w-full gap-3"
    >
      <DurationPresets minutes={minutes} onChange={setDuration} />
      <SoundRow
        sound={preferences.completionSound}
        expanded={soundInSheet ? undefined : soundOpen}
        onPick={() => setSoundOpen((value) => !value)}
        onPreview={() => void play(preferences.completionSound).catch(() => undefined)}
      />
      {!soundInSheet && soundOpen ? (
        <View className="w-full max-w-[420px] self-center">
          <CompletionSoundOptions value={preferences.completionSound} onSelect={chooseSound} />
        </View>
      ) : null}
      {startFailed ? (
        <Typography variant="small" tone="danger" align="center" accessibilityLiveRegion="polite">
          The sit could not start. Please try again.
        </Typography>
      ) : null}
    </Animated.View>
  );

  return {
    heading,
    aside:
      layout === "side-by-side" ? (
        <Animated.View key="today" style={recedeStyle}>
          <WeekMini score={buildRhythmScore("week", rhythmInput)} />
        </Animated.View>
      ) : undefined,
    lens: {
      progress,
      dial: true,
      touch,
      content: (
        <Animated.View key="today" style={numeralStyle} className="items-center">
          <Typography variant="numeral" align="center">
            {minutes}
          </Typography>
          <Typography variant="eyebrow" align="center" className="mt-1.5" maxFontSizeMultiplier={1.2}>
            {minutes === 1 ? "minute" : "minutes"}
          </Typography>
        </Animated.View>
      ),
      viewProps: {
        accessible: true,
        accessibilityRole: "adjustable",
        accessibilityLabel: `Touch and hold to sit for ${minutesLabel(minutes)}`,
        accessibilityValue: { min: 1, max: MAX_SESSION_MINUTES, now: minutes, text: minutesLabel(minutes) },
        accessibilityActions: [{ name: "activate", label: "Begin sit" }, { name: "increment" }, { name: "decrement" }],
        onAccessibilityAction: onLensAction,
        testID: "today.lens",
      },
    },
    caption: (
      <Typography
        variant="eyebrow"
        className={cn("leading-5", isHolding ? "text-foreground" : "text-foreground/85")}
        accessibilityLiveRegion="polite"
      >
        {caption}
      </Typography>
    ),
    footer:
      layout === "tabletop" ? (
        <View key="today" className="gap-3.5">
          {setup}
          <HoldPad
            hold={hold}
            caption={caption || "Touch and hold to begin"}
            onHoldStart={startHold}
            onHoldEnd={endHold}
          />
        </View>
      ) : (
        setup
      ),
    sheet: soundInSheet ? (
      <MossSheet
        visible={soundOpen}
        onClose={() => setSoundOpen(false)}
        title="Completion sound"
        description="Plays once, when your sit ends."
        actions={
          <MossButton className="flex-1" onPress={() => setSoundOpen(false)}>
            Done
          </MossButton>
        }
      >
        <CompletionSoundOptions value={preferences.completionSound} onSelect={chooseSound} />
      </MossSheet>
    ) : null,
  };
}
