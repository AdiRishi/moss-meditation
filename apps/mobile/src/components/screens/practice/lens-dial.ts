import { MAX_SESSION_MINUTES, MIN_SESSION_MINUTES } from "@/domain/meditation";

/**
 * The sit length for a touch on the lens rim, read like a clock face with an
 * hour of minutes around it. Crossing twelve o'clock pins the dial to its end
 * instead of wrapping, so a drag past the top settles on 60 or 1.
 */
export function dialMinutes(x: number, y: number, radius: number, previous: number) {
  let angle = Math.atan2(x - radius, -(y - radius));
  if (angle < 0) {
    angle += Math.PI * 2;
  }
  const minutes = Math.round((angle / (Math.PI * 2)) * MAX_SESSION_MINUTES);
  if (minutes === 0) {
    return previous > MAX_SESSION_MINUTES / 2 ? MAX_SESSION_MINUTES : MIN_SESSION_MINUTES;
  }
  if (previous >= 50 && minutes <= 10) {
    return MAX_SESSION_MINUTES;
  }
  if (previous <= 10 && minutes >= 50) {
    return MIN_SESSION_MINUTES;
  }
  return minutes;
}
