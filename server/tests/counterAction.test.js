const test = require("node:test");
const assert = require("node:assert/strict");
const Application = require("../models/Application");
const { fixerRespondToCounter } = require("../controllers/applicationController");

test("invalid counter actions never reach the database or reject an offer", async (t) => {
  const lookup = t.mock.method(Application, "findById", () => {
    throw new Error("Unexpected database access");
  });
  for (const body of [undefined, {}, { action: "typo" }, { action: ["accept"] }]) {
    const res = {
      status(code) { this.code = code; return this; },
      json(data) { this.data = data; },
    };
    await fixerRespondToCounter({ params: { applicationId: "example" }, body }, res);
    assert.equal(res.code, 400);
    assert.match(res.data.message, /accept or reject/);
  }
  assert.equal(lookup.mock.callCount(), 0);
});
