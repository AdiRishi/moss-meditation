import { Redirect } from "expo-router";

/** The arrival after a sit shows on Today's practice stage. Older links and notifications land there. */
export default function SessionComplete() {
  return <Redirect href="/(tabs)/today" />;
}
