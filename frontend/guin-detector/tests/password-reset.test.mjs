import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createResetToken,
  isResetTokenValid,
  readResetToken,
  RESET_LINK_MINUTES,
} from "../lib/password-reset.js";
import { passwordProblem } from "../lib/password-rules.js";

const email = "LegacyUser@example.org";

test("password reset links", async t => {
  const originalSecret = process.env.NEXTAUTH_SECRET;
  process.env.NEXTAUTH_SECRET = "isolated-test-secret";
  t.after(() => {
    if (originalSecret === undefined) delete process.env.NEXTAUTH_SECRET;
    else process.env.NEXTAUTH_SECRET = originalSecret;
  });

  await t.test("preserves account casing and invalidates links after a password change", () => {
    const token = createResetToken(email, "old-hash");
    assert.equal(readResetToken(token), email);
    assert.equal(isResetTokenValid(token, "old-hash"), true);
    assert.equal(isResetTokenValid(token, "new-hash"), false);
  });

  await t.test("a Google-only account can set its first password once", () => {
    const token = createResetToken(email, undefined);
    assert.equal(isResetTokenValid(token, undefined), true);
    assert.equal(isResetTokenValid(token, "first-hash"), false);
  });

  await t.test("rejects incomplete and malformed links", () => {
    for (const token of ["", "invalid", null, undefined]) {
      assert.equal(isResetTokenValid(token, "hash"), false);
    }
    const [payload] = createResetToken(email, "hash").split(".");
    assert.equal(isResetTokenValid(payload, "hash"), false);
  });

  await t.test("expires after one hour", t => {
    const start = 1700000000000;
    const clock = t.mock.method(Date, "now", () => start);
    const token = createResetToken(email, "hash");
    assert.equal(RESET_LINK_MINUTES, 60);
    clock.mock.mockImplementation(() => start + 60 * 60 * 1000 - 1);
    assert.equal(isResetTokenValid(token, "hash"), true);
    clock.mock.mockImplementation(() => start + 60 * 60 * 1000 + 1);
    assert.equal(readResetToken(token), null);
    assert.equal(isResetTokenValid(token, "hash"), false);
  });
});

test("password validation is consistent at the minimum length", () => {
  assert.ok(passwordProblem(null));
  assert.ok(passwordProblem("1234567"));
  assert.equal(passwordProblem("12345678"), null);
});
