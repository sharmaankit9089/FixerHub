const test = require("node:test");
const assert = require("node:assert/strict");
const Job = require("../models/Job");
const { createJob } = require("../controllers/jobController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("createJob rejects missing fields or non-positive budget before saving", async (t) => {
  const save = t.mock.method(Job.prototype, "save", () => {
    throw new Error("Unexpected database write");
  });

  const valid = {
    title: "Fix sink",
    description: "Leaking pipe",
    budget: 500,
    professionRequired: "Plumber",
    pincode: "110001",
  };
  for (const body of [
    undefined,
    { ...valid, title: "   " },
    { ...valid, description: "" },
    { ...valid, professionRequired: " " },
    { ...valid, pincode: "" },
    { ...valid, budget: "" },
    { ...valid, budget: 0 },
    { ...valid, budget: -200 },
    { ...valid, budget: "abc" },
  ]) {
    const res = makeRes();
    await createJob({ body, user: { _id: "cust-1" } }, res);
    assert.equal(res.code, 400);
    assert.match(res.data.message, /positive budget/);
  }
  assert.equal(save.mock.callCount(), 0);
});
