import { Redirect } from "expo-router";

/** Sits run on Today's practice stage. Older links and notifications land there. */
export default function Meditation() {
  return <Redirect href="/(tabs)/today" />;
}
