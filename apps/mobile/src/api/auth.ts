// TEMPORARY STUB (Task 3 replaces this with real calls to the API).
// No email is sent and nothing is stored on a server. Only the dev code below is accepted.
export const DEV_CODE = "123456";
export const CODE_VALID_SECONDS = 10 * 60;

let knownUser = false;

export async function requestCode(_email: string): Promise<void> {
  // Real version: POST /auth/request-code
}

export async function verifyCode(_email: string, code: string): Promise<{ isNewUser: boolean }> {
  if (code !== DEV_CODE) throw new Error("invalid_code");
  const isNewUser = !knownUser;
  knownUser = true;
  return { isNewUser };
}

export async function recordConsent(): Promise<void> {
  // Real version: POST /auth/consent with the terms and privacy versions
}
