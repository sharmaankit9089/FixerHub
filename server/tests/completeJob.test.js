const test = require("node:test");
const assert = require("node:assert/strict");
const Job = require("../models/Job");
const { completeJob } = require("../controllers/jobController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("completeJob rejects invalid ratings before querying the database", async (t) => {
  const lookup = t.mock.method(Job, "findById", () => {
    throw new Error("Unexpected database access");
  });

  for (const body of [
    undefined,
    {},
    { rating: 0 },
    { rating: 6 },
    { rating: -1 },
    { rating: 3.5 },
    { rating: "abc" },
    { rating: "" },
    { rating: null },
  ]) {
    const res = makeRes();
    await completeJob({ params: { jobId: "job-1" }, body, user: { _id: "cust-1" } }, res);
    assert.equal(res.code, 400);
    assert.match(res.data.message, /integer between 1 and 5/);
  }
  assert.equal(lookup.mock.callCount(), 0);
});
