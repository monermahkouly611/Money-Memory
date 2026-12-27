import { useCallback } from "react";
import { doneNotice } from "../lib/pay";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import type { Obligation } from "../lib/types";

/** Marks a bill paid (or a debt received) and offers Undo for a few seconds, because one tap is easy to get wrong. */
export function useMarkDone(): (item: Obligation) => Promise<boolean> {
  const { markDone, undoDone } = useEntries();
  const { flash } = useNav();
  return useCallback(
    async (item: Obligation) => {
      const result = await markDone(item.id);
      if (!result) return false;
      const notice = doneNotice(item, result.next);
      flash(notice.key, () => void undoDone(item.id), notice.params);
      return true;
    },
    [markDone, undoDone, flash],
  );
}
