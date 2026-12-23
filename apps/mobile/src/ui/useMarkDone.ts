import { useCallback } from "react";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import type { Obligation } from "../lib/types";

/** Marks a bill paid (or a debt received) and offers Undo for a few seconds, because one tap is easy to get wrong. */
export function useMarkDone(): (item: Obligation) => Promise<boolean> {
  const { markDone, undoDone } = useEntries();
  const { flash } = useNav();
  return useCallback(
    async (item: Obligation) => {
      const ok = await markDone(item.id);
      if (ok) flash(item.kind === "owed_to_me" ? "notice.received" : "notice.paid", () => void undoDone(item.id));
      return ok;
    },
    [markDone, undoDone, flash],
  );
}
