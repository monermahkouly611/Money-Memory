import { describe, expect, it } from "vitest";
import { ApiError } from "../src/api/client";
import { errorKey, signOutAllErrorKey } from "../src/api/errors";

describe("errors of sign out on all devices", () => {
  it.each([
    [new ApiError(404, "not_found"), "account.signOutAllOld"],
    [new ApiError(401, "unauthorized"), null],
    [new ApiError(0, "network"), "error.network"],
    [new ApiError(500, "server_error"), "error.generic"],
  ])("answers %s", (error, key) => {
    expect(signOutAllErrorKey(error)).toBe(key);
  });

  it("keeps the general message for a 404 elsewhere", () => {
    expect(errorKey(new ApiError(404, "not_found"))).toBe("error.generic");
  });
});
