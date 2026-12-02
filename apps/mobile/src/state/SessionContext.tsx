import { createContext, useContext } from "react";

/** What the screens inside the signed-in area can do about the session. */
export interface SessionApi {
  /** Forget the session on this phone and go back to sign-in. */
  endSession: () => void;
}

export const SessionContext = createContext<SessionApi | null>(null);

export function useSession(): SessionApi {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionContext");
  return value;
}
