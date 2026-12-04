import { Redirect } from "expo-router";

/** Sits begin from the lens on Today; older links and notifications land there. */
export default function SessionSetup() {
  return <Redirect href="/(tabs)/today" />;
}
