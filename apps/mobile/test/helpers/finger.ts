import { PointerType, State, type SingleGestureTouchEvent } from "react-native-gesture-handler";
import { createGestureController, getByGestureTestId } from "react-native-gesture-handler/jest-utils";

type Point = { x: number; y: number };

// Gesture Handler's TouchEventType values, which its public entry point does not export.
const TOUCHES_DOWN = 1;
const TOUCHES_UP = 3;
const TOUCHES_CANCEL = 4;

/**
 * One finger on a hook gesture, sending the touch events and state changes
 * in the order the native handlers send them. A finger that lifts without
 * dragging fails the gesture, as a stationary pan does on Android.
 */
export function finger(testID: string) {
  const controller = createGestureController(testID);
  let active = false;

  const sendTouch = (eventType: SingleGestureTouchEvent["eventType"], state: State, point: Point | null) => {
    const gesture = getByGestureTestId(testID);
    if (!("detectorCallbacks" in gesture)) {
      throw new Error(`${testID} is not a hook gesture.`);
    }
    const touches = point ? [{ id: 0, ...point, absoluteX: point.x, absoluteY: point.y }] : [];
    gesture.detectorCallbacks.jsEventHandler?.({
      handlerTag: gesture.handlerTag,
      numberOfTouches: eventType === TOUCHES_DOWN ? 1 : 0,
      state,
      eventType,
      allTouches: touches,
      changedTouches: touches,
      pointerType: PointerType.TOUCH,
    });
  };

  return {
    down(point: Point) {
      active = false;
      controller.begin(point);
      sendTouch(TOUCHES_DOWN, State.BEGAN, point);
    },
    drag(point: Point) {
      if (!active) {
        controller.activate(point);
        active = true;
      }
      controller.update(point);
    },
    lift(point: Point) {
      sendTouch(TOUCHES_UP, active ? State.ACTIVE : State.BEGAN, point);
      if (active) {
        controller.end(point);
      } else {
        controller.fail(point);
      }
    },
    /** The system takes the touch away, as for an incoming call. */
    interrupt(point: Point) {
      sendTouch(TOUCHES_CANCEL, active ? State.ACTIVE : State.BEGAN, point);
      controller.cancel(point);
    },
  };
}
