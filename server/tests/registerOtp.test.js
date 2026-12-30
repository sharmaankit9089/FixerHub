const test = require("node:test");
const assert = require("node:assert/strict");
const OTP = require("../models/OTP");
const { sendOTP, register } = require("../controllers/authController");

const makeRes = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
});

test("register rejects missing, blank, or non-string OTP before querying DB", async (t) => {
  const lookup = t.mock.method(OTP, "findOne", () => {
    throw new Error("Unexpected OTP query");
  });

  for (const body of [
    undefined,
    {},
    { email: "   ", otp: "123456" },
    { email: "user@example.com", otp: "   " },
    { email: "user@example.com", otp: { $ne: "" } },
    { email: "user@example.com", otp: ["123456"] },
  ]) {
    const res = makeRes();
    await assert.rejects(() => register({ body }, res), /Email and OTP are required/);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(lookup.mock.callCount(), 0);
});

test("sendOTP rejects missing, blank, or non-string email before storing OTP", async (t) => {
  const upsert = t.mock.method(OTP, "findOneAndUpdate", () => {
    throw new Error("Unexpected OTP write");
  });

  for (const body of [undefined, {}, { email: "   " }, { email: { $ne: "" } }, { email: ["a@b.com"] }]) {
    const res = makeRes();
    await assert.rejects(() => sendOTP({ body }, res), /Email is required/);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(upsert.mock.callCount(), 0);
});
