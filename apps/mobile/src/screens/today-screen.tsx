import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Text, View, type AccessibilityActionEvent, type GestureResponderEvent } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { DayLine, AnchorRows } from "@/components/screens/practice/day-line";
import { DurationPresets } from "@/components/screens/practice/duration-presets";
import { HoldPad } from "@/components/screens/practice/hold-pad";
import { dialMinutes } from "@/components/screens/practice/lens-dial";
import { LENS_RIM_RATIO, OpticalLens } from "@/components/screens/practice/optical-lens";
import { PracticeStage } from "@/components/screens/practice/practice-stage";
import { SoundRow } from "@/components/screens/practice/sound-row";
import { WeekMini } from "@/components/screens/practice/week-mini";
import { CompletionSoundOptions } from "@/components/ui/moss/completion-sound-options";
import { MossButton } from "@/components/ui/moss/moss-button";
import { MossSheet } from "@/components/ui/moss/moss-sheet";
import { useSkyControls } from "@/components/ui/moss/sky/living-horizon";
import { Typography } from "@/components/ui/typography";
import { toLocalDateKey } from "@/domain/date-time";
import { MAX_SESSION_MINUTES, clampSessionMinutes, type CompletionSound } from "@/domain/meditation";
import { buildRhythmDay, buildRhythmScore } from "@/domain/rhythm";
import { minutesLabel, todayHeadline } from "@/domain/rhythm-language";
import { useCompletionSounds } from "@/hooks/use-completion-sounds";
import { useNow } from "@/hooks/use-now";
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
const IDLE_ORB = 0.45;
const ARRIVED_ORB = 0.75;
const easeInOut = Easing.inOut(Easing.cubic);

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });

type Phase = "idle" | "holding" | "crossing" | "returning";

export function TodayScreen() {
  const router = useRouter();
  const layout = useAdaptiveLayout();
  const { returning } = useLocalSearchParams<{ returning?: string }>();
  const { completedSessions, preferences, reducedMotion, savePreferences, startSession } = useMeditation();
  const nowMs = useNow();
  const { play } = useCompletionSounds();
  const [phase, setPhase] = useState<Phase>(returning === "1" ? "returning" : "idle");
  const [holdFull, setHoldFull] = useState(false);
  const [minutes, setMinutes] = useState(preferences.lastDurationMinutes);
  const [soundOpen, setSoundOpen] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const minutesRef = useRef(minutes);
  const dialing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isReturning = returning === "1";
  const controls = useSkyControls(isReturning ? { open: 1, hold: 1, orb: ARRIVED_ORB } : { orb: IDLE_ORB });
  const { hold, open, orb } = controls;
  const base = useSharedValue(minutes / MAX_SESSION_MINUTES);
  const returningRing = useSharedValue(isReturning ? 1 : 0);
  const progress = useDerivedValue(() => {
    const opened = open.get();
    return returningRing.get() ? base.get() + (1 - base.get()) * opened : base.get() * (1 - opened);
  });
  const recedeStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - hold.get() * 1.25) }));
  const numeralStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - open.get() * 3),
    transform: [{ scale: reducedMotion ? 1 : 1 + hold.get() * (1 - open.get()) * 0.05 }],
  }));

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const returnPlayed = useRef(false);
  useEffect(() => {
    if (!isReturning || returnPlayed.current) {
      return;
    }
    returnPlayed.current = true;
    const duration = reducedMotion ? REDUCED_RETURN_MS : RETURN_MS;
    open.set(withTiming(0, { duration, easing: easeInOut }));
    hold.set(withTiming(0, { duration, easing: easeInOut }));
    orb.set(withTiming(IDLE_ORB, { duration, easing: easeInOut }));
    timer.current = setTimeout(() => {
      returningRing.set(0);
      setPhase("idle");
      router.setParams({ returning: undefined });
    }, duration);
  }, [hold, isReturning, open, orb, reducedMotion, returningRing, router]);

  const setDuration = (next: number) => {
    const clamped = clampSessionMinutes(next);
    minutesRef.current = clamped;
    setMinutes(clamped);
    base.set(
      reducedMotion ? clamped / MAX_SESSION_MINUTES : withTiming(clamped / MAX_SESSION_MINUTES, { duration: 180 }),
    );
  };

  const begin = async () => {
    try {
      await startSession(minutesRef.current, preferences.completionSound);
    } catch {
      setStartFailed(true);
      setPhase("idle");
      open.set(withTiming(0, { duration: RELEASE_MS }));
      hold.set(withTiming(0, { duration: RELEASE_MS }));
      orb.set(withTiming(IDLE_ORB, { duration: RELEASE_MS }));
    }
  };

  const cross = () => {
    const duration = reducedMotion ? REDUCED_CROSS_MS : CROSS_MS;
    setPhase("crossing");
    setHoldFull(false);
    setStartFailed(false);
    hold.set(1);
    orb.set(withTiming(1, { duration }));
    open.set(withTiming(1, { duration, easing: easeInOut }));
    timer.current = setTimeout(() => void begin(), duration);
  };

  const startHold = () => {
    if (phase !== "idle") {
      return;
    }
    impactHaptic();
    setPhase("holding");
    setHoldFull(false);
    hold.set(withTiming(1, { duration: HOLD_TO_BEGIN_MS * (1 - hold.get()), easing: Easing.linear }));
    orb.set(withTiming(1, { duration: HOLD_TO_BEGIN_MS, easing: Easing.linear }));
    timer.current = setTimeout(() => {
      successHaptic();
      setHoldFull(true);
    }, HOLD_TO_BEGIN_MS);
  };

  const endHold = () => {
    if (phase !== "holding") {
      return;
    }
    if (timer.current) {
      clearTimeout(timer.current);
    }
    if (holdFull) {
      cross();
      return;
    }
    setPhase("idle");
    hold.set(withTiming(0, { duration: RELEASE_MS }));
    orb.set(withTiming(IDLE_ORB, { duration: RELEASE_MS }));
  };

  const touchLens = (event: GestureResponderEvent, size: number) => {
    const { locationX, locationY } = event.nativeEvent;
    const radius = size / 2;
    if (Math.hypot(locationX - radius, locationY - radius) / radius >= LENS_RIM_RATIO) {
      dialing.current = true;
      setDuration(dialMinutes(locationX, locationY, radius, minutesRef.current));
    } else {
      startHold();
    }
  };

  const onLensAction = (event: AccessibilityActionEvent) => {
    if (phase !== "idle") {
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
    if (sound !== preferences.completionSound) {
      void savePreferences({ ...preferences, completionSound: sound });
    }
  };

  const day = buildRhythmDay(toLocalDateKey(nowMs), {
    sessions: completedSessions,
    practiceTimes: preferences.practiceTimes,
    weekdays: preferences.selectedWeekdays,
    nowMs,
  });
  const caption =
    phase === "holding" ? (holdFull ? "Let go" : "Breathe in") : phase === "idle" ? "Touch and hold to begin" : "";
  const interactive = phase === "idle";
  const isStacked = layout === "stacked";

  const heading = (
    <Animated.View style={recedeStyle} pointerEvents={interactive ? "auto" : "none"}>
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
    <Animated.View style={recedeStyle} pointerEvents={interactive ? "auto" : "none"} className="w-full gap-3">
      <DurationPresets minutes={minutes} onChange={setDuration} />
      <SoundRow
        sound={preferences.completionSound}
        expanded={isStacked ? undefined : soundOpen}
        onPick={() => setSoundOpen((value) => !value)}
        onPreview={() => void play(preferences.completionSound).catch(() => undefined)}
      />
      {!isStacked && soundOpen ? (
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

  return (
    <>
      <PracticeStage
        controls={controls}
        heading={heading}
        aside={
          <Animated.View style={recedeStyle}>
            <WeekMini
              score={buildRhythmScore("week", {
                sessions: completedSessions,
                practiceTimes: preferences.practiceTimes,
                weekdays: preferences.selectedWeekdays,
                nowMs,
              })}
            />
          </Animated.View>
        }
        lens={(size) => (
          <OpticalLens
            size={size}
            progress={progress}
            hold={hold}
            open={open}
            dial
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={`Touch and hold to begin a ${minutesLabel(minutes)} sit`}
            accessibilityValue={{ min: 1, max: MAX_SESSION_MINUTES, now: minutes, text: minutesLabel(minutes) }}
            accessibilityActions={[
              { name: "activate", label: "Begin sit" },
              { name: "increment" },
              { name: "decrement" },
            ]}
            onAccessibilityAction={onLensAction}
            onStartShouldSetResponder={() => interactive}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(event) => touchLens(event, size)}
            onResponderMove={(event) => {
              if (dialing.current) {
                const radius = size / 2;
                setDuration(
                  dialMinutes(event.nativeEvent.locationX, event.nativeEvent.locationY, radius, minutesRef.current),
                );
              }
            }}
            onResponderRelease={() => {
              dialing.current = false;
              endHold();
            }}
            onResponderTerminate={() => {
              dialing.current = false;
              endHold();
            }}
            testID="today.lens"
          >
            <Animated.View style={numeralStyle} className="items-center">
              <Typography variant="numeral" align="center">
                {minutes}
              </Typography>
              <Typography variant="eyebrow" align="center" className="mt-1.5">
                {minutes === 1 ? "minute" : "minutes"}
              </Typography>
            </Animated.View>
          </OpticalLens>
        )}
        caption={
          <Text
            className={
              phase === "holding"
                ? "font-sans text-[13px] leading-5 font-medium text-foreground"
                : "font-sans text-[13px] leading-5 font-medium text-muted"
            }
            accessibilityLiveRegion="polite"
          >
            {caption}
          </Text>
        }
        footer={
          layout === "tabletop" ? (
            <View className="gap-3.5">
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
          )
        }
      />
      {isStacked ? (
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
      ) : null}
    </>
  );
}
