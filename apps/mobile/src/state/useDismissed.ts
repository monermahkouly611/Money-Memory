import { useCallback, useEffect, useState } from "react";
import { readSetting, writeSetting } from "../lib/storage";

/** Secure storage holds about 2 KB per value, so only the newest answers are kept. */
const MAX_KEPT = 100;

/** Short number for an insight id, so names and amounts are not written to the phone's settings. */
function fingerprint(id: string): string {
  let hash = 5381;
  for (let i = 0; i < id.length; i += 1) hash = ((hash * 33) ^ id.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/** Remembers which insights the person dismissed. */
export function useDismissed(): { isDismissed: (id: string) => boolean; dismiss: (id: string) => void } {
  const [kept, setKept] = useState<readonly string[] | null>(null);
  useEffect(() => {
    let alive = true;
    void readSetting("mm.dismissed").then((saved) => {
      if (alive) setKept(saved ? saved.split(",") : []);
    });
    return () => {
      alive = false;
    };
  }, []);
  // Until the saved list is read nothing is shown, so a dismissed card never flashes on screen.
  const isDismissed = useCallback((id: string) => kept === null || kept.includes(fingerprint(id)), [kept]);
  const dismiss = useCallback(
    (id: string) => {
      const next = [...(kept ?? []), fingerprint(id)].slice(-MAX_KEPT);
      setKept(next);
      void writeSetting("mm.dismissed", next.join(","));
    },
    [kept],
  );
  return { isDismissed, dismiss };
}
