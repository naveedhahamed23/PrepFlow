import assert from "node:assert/strict";
import test from "node:test";
import { getAiErrorMessage } from "./aiErrorMessage.js";

test("passes through the safe backend message for AI failures", () => {
  assert.equal(
    getAiErrorMessage({
      response: {
        status: 503,
        data: { message: "PrepFlow AI is temporarily unavailable. Please try again." },
      },
    }),
    "PrepFlow AI is temporarily unavailable. Please try again.",
  );
});

test("shows a clear rate-limit message when the backend has no message", () => {
  assert.match(getAiErrorMessage({ response: { status: 429, data: {} } }), /busy right now/);
});

test("does not display raw transport error text", () => {
  assert.match(
    getAiErrorMessage({ code: "ECONNABORTED", message: "timeout of 240000ms exceeded" }),
    /request took too long/,
  );
});
