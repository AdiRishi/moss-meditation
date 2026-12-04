import { useState } from "react";

import type { AppPreferences } from "@/domain/meditation";
import { useMeditation } from "@/providers/meditation-provider";

/** Saves each edit as it happens. Edits never wait on or block one another. */
export function usePreferenceEdits() {
  const { savePreferences } = useMeditation();
  const [failed, setFailed] = useState(false);

  const edit = (changes: Partial<AppPreferences>) => {
    setFailed(false);
    savePreferences(changes).catch(() => setFailed(true));
  };

  return { edit, failed };
}
