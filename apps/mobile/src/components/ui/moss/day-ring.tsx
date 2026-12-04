import Svg, { Circle } from "react-native-svg";

import type { RhythmDay } from "@/domain/rhythm";
import { useThemeColors } from "@/hooks/use-theme-colors";

const RADIUS = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP_SHARE = 0.07;

type DayRingProps = {
  day: RhythmDay;
  size?: number;
  /** The calendar leaves rest days and the future blank. */
  inCalendar?: boolean;
};

/** A hairline ring for a planned day, with one arc for each anchor that was kept. */
export function DayRing({ day, size = 26, inCalendar = false }: DayRingProps) {
  const { foreground } = useThemeColors();
  const count = day.slots.length;

  if (inCalendar && day.isFuture) {
    return null;
  }
  if (count === 0) {
    const sat = day.sessions.length > 0;
    const due = day.planned && !day.isFuture;
    if (!sat && !due && inCalendar) {
      return null;
    }
    return (
      <Svg width={size} height={size} viewBox="-12 -12 24 24">
        {sat ? (
          <Circle r={RADIUS} fill="none" stroke={foreground} strokeWidth={2.2} />
        ) : due ? (
          <Circle r={RADIUS} fill="none" stroke={foreground} strokeOpacity={0.2} strokeWidth={1.2} />
        ) : (
          <Circle r={1.4} fill={foreground} fillOpacity={0.22} />
        )}
      </Svg>
    );
  }

  const gap = count > 1 ? GAP_SHARE : 0;
  const share = 1 / count;
  return (
    <Svg width={size} height={size} viewBox="-12 -12 24 24">
      <Circle r={RADIUS} fill="none" stroke={foreground} strokeOpacity={0.2} strokeWidth={1.2} />
      {day.slots.map((slot, index) =>
        slot.session ? (
          <Circle
            key={slot.anchor.id}
            r={RADIUS}
            fill="none"
            stroke={foreground}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeDasharray={[(share - gap) * CIRCUMFERENCE, (1 - share + gap) * CIRCUMFERENCE]}
            strokeDashoffset={-(index * share + gap / 2) * CIRCUMFERENCE}
            transform="rotate(-90)"
          />
        ) : null,
      )}
    </Svg>
  );
}
