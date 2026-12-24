const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const { login } = require("../controllers/authController");

const makeRes = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
});

test("login escapes regex metacharacters in email lookup", async (t) => {
  let capturedRegex;
  t.mock.method(User, "findOne", async (query) => {
    capturedRegex = query.email.$regex;
    return null;
  });

  const res = makeRes();
  await assert.rejects(
    () => login({ body: { email: "a.b+c(d)[e]@example.com", password: "x", role: "customer" } }, res),
    /Invalid email or password/
  );

  assert.equal(res.statusCode, 401);
  assert.ok(capturedRegex.test("a.b+c(d)[e]@example.com"));
  assert.equal(capturedRegex.test("axb+c(d)[e]@example.com"), false);
});

test("login rejects missing email before querying the database", async (t) => {
  const lookup = t.mock.method(User, "findOne", () => {
    throw new Error("Unexpected database query");
  });

  const res = makeRes();
  await assert.rejects(
    () => login({ body: { email: "   ", password: "x", role: "customer" } }, res),
    /Email is required/
  );

  assert.equal(res.statusCode, 400);
  assert.equal(lookup.mock.callCount(), 0);
});
