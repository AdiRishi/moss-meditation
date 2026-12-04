import { DEFAULT_PREFERENCES, type PracticeTime, type Weekday } from "@/domain/meditation";
import {
  alignSession,
  anchorsFromPracticeTimes,
  buildRhythmDay,
  buildRhythmScore,
  dayLinePosition,
  type RhythmInput,
} from "@/domain/rhythm";
import {
  anchorOffsetWords,
  daysSummary,
  driftNote,
  rhythmDetail,
  rhythmStatement,
  slotStatus,
  timingPhrase,
  todayHeadline,
} from "@/domain/rhythm-language";

import { completedSit } from "../../helpers/completed-sit";
import { expectedWallClockTime } from "../../helpers/date-time";

const MORNING_AND_EVENING: PracticeTime[] = [
  { id: "morning", label: "Morning", hour: 7, minute: 0, enabled: true, reminderLeadMinutes: 10 },
  { id: "evening", label: "Evening", hour: 19, minute: 30, enabled: true, reminderLeadMinutes: 10 },
];
const MONDAY_TO_SATURDAY: Weekday[] = [1, 2, 3, 4, 5, 6];
// Friday 4 December 2026, 7:22 PM: the morning is kept and the evening is eight minutes away.
const FRIDAY_EVENING = new Date(2026, 11, 4, 19, 22).getTime();

function rhythmInput(overrides: Partial<RhythmInput>): RhythmInput {
  return {
    sessions: [],
    practiceTimes: MORNING_AND_EVENING,
    weekdays: MONDAY_TO_SATURDAY,
    nowMs: FRIDAY_EVENING,
    ...overrides,
  };
}

const THIS_WEEK = [
  completedSit("2026-11-30", { hour: 7, minute: 2 }, 10),
  completedSit("2026-11-30", { hour: 19, minute: 34 }, 15),
  completedSit("2026-12-01", { hour: 7, minute: 10 }, 10),
  completedSit("2026-12-02", { hour: 6, minute: 55 }, 10),
  completedSit("2026-12-02", { hour: 19, minute: 48 }, 10),
  completedSit("2026-12-03", { hour: 7, minute: 31 }, 5),
  completedSit("2026-12-03", { hour: 20, minute: 12 }, 10),
  completedSit("2026-12-04", { hour: 7, minute: 4 }, 10),
];

describe("anchor alignment", () => {
  const anchors = anchorsFromPracticeTimes(MORNING_AND_EVENING);

  it("matches each sit to its nearest anchor with signed drift", () => {
    expect(alignSession(completedSit("2026-12-02", { hour: 6, minute: 55 }, 10), anchors)).toMatchObject({
      anchor: { id: "morning", tone: "dawn" },
      driftMinutes: -5,
      onTime: true,
    });
    expect(alignSession(completedSit("2026-12-03", { hour: 20, minute: 12 }, 10), anchors)).toMatchObject({
      anchor: { id: "evening", tone: "dusk" },
      driftMinutes: 42,
      onTime: false,
    });
  });

  it("counts a sit within thirty minutes of its anchor as on time", () => {
    expect(alignSession(completedSit("2026-12-01", { hour: 7, minute: 30 }, 10), anchors)?.onTime).toBe(true);
    expect(alignSession(completedSit("2026-12-01", { hour: 7, minute: 31 }, 10), anchors)?.onTime).toBe(false);
  });

  it("describes a midday sit as away from the anchors without judging it", () => {
    const midday = completedSit("2026-12-01", { hour: 13, minute: 30 }, 10);

    expect(alignSession(midday, anchors)).toMatchObject({ away: true });
    expect(anchorOffsetWords(midday, anchors)).toBe("away from your anchors");
    expect(timingPhrase(midday, anchors)).toBe(
      `Began at ${expectedWallClockTime(13, 30)}, away from your anchors. It counts all the same.`,
    );
  });

  it("phrases the timing of an arrival relative to its anchor", () => {
    expect(timingPhrase(completedSit("2026-12-04", { hour: 7, minute: 4 }, 10), anchors)).toBe(
      `Began at ${expectedWallClockTime(7, 4)}, 4 minutes after your morning anchor.`,
    );
    expect(timingPhrase(completedSit("2026-12-04", { hour: 19, minute: 29 }, 10), anchors)).toBe(
      `Began at ${expectedWallClockTime(19, 29)}, right on your evening anchor.`,
    );
    expect(anchorOffsetWords(completedSit("2026-12-04", { hour: 6, minute: 41 }, 10), anchors)).toBe(
      "19 min before the morning anchor",
    );
  });

  it("ignores anchors that are switched off", () => {
    const morningOnly = anchorsFromPracticeTimes([
      MORNING_AND_EVENING[0]!,
      { ...MORNING_AND_EVENING[1]!, enabled: false },
    ]);

    expect(alignSession(completedSit("2026-12-01", { hour: 19, minute: 30 }, 10), morningOnly)).toMatchObject({
      anchor: { id: "morning" },
      away: true,
    });
  });
});

describe("today", () => {
  it("keeps the morning and points to the evening anchor still ahead", () => {
    const day = buildRhythmDay("2026-12-04", rhythmInput({ sessions: THIS_WEEK }));
    const [morning, evening] = day.slots;

    expect(todayHeadline(day, FRIDAY_EVENING)).toBe("Evening sit in 8 minutes");
    expect(morning && slotStatus(morning, false, FRIDAY_EVENING)).toBe(
      `Sat at ${expectedWallClockTime(7, 4)}, on time`,
    );
    expect(evening && slotStatus(evening, true, FRIDAY_EVENING)).toBe("Up next, in 8 minutes");
    expect(evening?.due).toBe(false);
  });

  it("leaves a passed anchor open without calling it missed", () => {
    const lateEvening = new Date(2026, 11, 4, 21, 0).getTime();
    const day = buildRhythmDay("2026-12-04", rhythmInput({ sessions: THIS_WEEK, nowMs: lateEvening }));

    expect(todayHeadline(day, lateEvening)).toBe("Your evening sit is still open");
    expect(day.slots[1] && slotStatus(day.slots[1], false, lateEvening)).toBe("Still open");
  });

  it("lets an open anchor rest once it is late at night", () => {
    const lateNight = new Date(2026, 11, 4, 22, 30).getTime();
    const day = buildRhythmDay("2026-12-04", rhythmInput({ sessions: THIS_WEEK, nowMs: lateNight }));

    expect(todayHeadline(day, lateNight)).toBe("Late now. Rest, or sit if you like");
  });

  it("names the time of the first anchor in the small hours instead of counting down to it", () => {
    const smallHours = new Date(2026, 11, 4, 1, 15).getTime();
    const day = buildRhythmDay("2026-12-04", rhythmInput({ nowMs: smallHours }));

    expect(todayHeadline(day, smallHours)).toBe(`Morning sit at ${expectedWallClockTime(7, 0)}. Rest until then`);
  });

  it("does not point back to an open morning once the evening is kept", () => {
    const night = new Date(2026, 11, 3, 22, 30).getTime();
    const day = buildRhythmDay(
      "2026-12-03",
      rhythmInput({ sessions: [completedSit("2026-12-03", { hour: 19, minute: 32 }, 10)], nowMs: night }),
    );

    expect(todayHeadline(day, night)).toBe("Evening sit kept today");
  });

  it("says both sits are kept once each anchor has a sit", () => {
    const sessions = [...THIS_WEEK, completedSit("2026-12-04", { hour: 19, minute: 31 }, 10)];
    const day = buildRhythmDay("2026-12-04", rhythmInput({ sessions, nowMs: new Date(2026, 11, 4, 20, 0).getTime() }));

    expect(todayHeadline(day, FRIDAY_EVENING)).toBe("Both sits kept today");
  });

  it("treats an unplanned day as rest", () => {
    const sunday = new Date(2026, 11, 6, 9, 0).getTime();
    const day = buildRhythmDay("2026-12-06", rhythmInput({ nowMs: sunday }));

    expect(day.slots).toEqual([]);
    expect(todayHeadline(day, sunday)).toBe("A rest day. Sit if you like");
  });

  it("places minutes along the 5 AM to 11 PM day line", () => {
    expect(dayLinePosition(5 * 60)).toBe(0);
    expect(dayLinePosition(14 * 60)).toBe(0.5);
    expect(dayLinePosition(23 * 60)).toBe(1);
    expect(dayLinePosition(2 * 60)).toBe(0);
    expect(dayLinePosition(23 * 60 + 30)).toBe(1);
  });
});

describe("rhythm score", () => {
  it("scores the week by planned days reached so far, with typical drift per anchor", () => {
    const score = buildRhythmScore("week", rhythmInput({ sessions: THIS_WEEK }));

    expect(score.days.map((day) => day.dateKey)).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(score).toMatchObject({
      plannedDays: 5,
      satDays: 5,
      activeDays: 5,
      sessions: 8,
      minutes: 80,
      typicalDrift: { morning: 4, evening: 18 },
    });
    expect(rhythmStatement(score)).toBe("You sat on 5 of 5 planned days this week.");
    expect(rhythmDetail(score, anchorsFromPracticeTimes(MORNING_AND_EVENING))).toBe(
      `8 sits, 80 minutes. Morning sits land close to ${expectedWallClockTime(7, 0)}, and evening sits run about 18 minutes after ${expectedWallClockTime(19, 30)}.`,
    );
    expect(driftNote(score.typicalDrift.morning ?? null)).toBe("Usually 4 min after");
  });

  it("stacks each day's minutes by the anchor they were sat nearest", () => {
    const score = buildRhythmScore("week", rhythmInput({ sessions: THIS_WEEK }));

    expect(score.days[0]?.minutesByAnchor).toEqual({ morning: 10, evening: 15 });
    expect(score.days[3]?.minutesByAnchor).toEqual({ morning: 5, evening: 10 });
    expect(score.days[5]?.minutesByAnchor).toEqual({});
  });

  it("covers the 28 days ending today and counts missed planned days without shaming", () => {
    const sessions = [
      completedSit("2026-11-07", { hour: 7, minute: 0 }, 10),
      completedSit("2026-11-08", { hour: 9, minute: 15 }, 20),
      completedSit("2026-11-10", { hour: 7, minute: 6 }, 10),
    ];
    const score = buildRhythmScore("month", rhythmInput({ sessions }));

    expect(score.days).toHaveLength(28);
    expect(score.days[0]?.dateKey).toBe("2026-11-07");
    expect(score.days.at(-1)?.dateKey).toBe("2026-12-04");
    expect(score).toMatchObject({ plannedDays: 24, satDays: 2, activeDays: 3, sessions: 3, minutes: 40 });
    expect(rhythmStatement(score)).toBe("You sat on 2 of 24 planned days in the past four weeks.");
  });

  it("does not count today before its first anchor has passed", () => {
    const earlyFriday = new Date(2026, 11, 4, 6, 0).getTime();
    const score = buildRhythmScore("week", rhythmInput({ sessions: THIS_WEEK.slice(0, 7), nowMs: earlyFriday }));

    expect(score).toMatchObject({ plannedDays: 4, satDays: 4 });
    expect(driftNote(buildRhythmScore("week", rhythmInput({ nowMs: earlyFriday })).typicalDrift.morning ?? null)).toBe(
      "No sits yet",
    );
  });

  it("says nothing was planned when no planned day has arrived", () => {
    const score = buildRhythmScore(
      "week",
      rhythmInput({ weekdays: [6], nowMs: new Date(2026, 11, 4, 12, 0).getTime() }),
    );

    expect(rhythmStatement(score)).toBe("Nothing was planned this week.");
  });
});

describe("days summary", () => {
  it("names common cadences plainly", () => {
    expect(daysSummary([0, 1, 2, 3, 4, 5, 6])).toBe("Every day");
    expect(daysSummary(DEFAULT_PREFERENCES.selectedWeekdays)).toBe("Weekdays");
    expect(daysSummary([6, 5, 4, 3, 2, 1])).toBe("Monday to Saturday");
    expect(daysSummary([1, 3])).toBe("2 days a week");
  });
});
