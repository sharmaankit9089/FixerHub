const test = require("node:test");
const assert = require("node:assert/strict");
const Job = require("../models/Job");
const { updateJob } = require("../controllers/jobController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("updateJob rejects invalid or non-positive budgets before DB lookup", async (t) => {
  const lookup = t.mock.method(Job, "findById", () => {
    throw new Error("Unexpected database access");
  });

  for (const budget of [null, "", 0, -100, "abc"]) {
    const res = makeRes();
    await updateJob({ params: { jobId: "job-1" }, body: { budget }, user: { _id: "cust-1" } }, res);
    assert.equal(res.code, 400);
    assert.match(res.data.message, /positive number/);
  }
  assert.equal(lookup.mock.callCount(), 0);
});

test("updateJob updates numeric budget and preserves existing budget when omitted", async (t) => {
  let saved = 0;
  const job = {
    customer: "cust-1",
    status: "open",
    title: "Fix sink",
    description: "Leak",
    budget: 500,
    professionRequired: "Plumber",
    pincode: "110001",
    async save() { saved += 1; },
  };
  t.mock.method(Job, "findById", async () => job);

  const res1 = makeRes();
  await updateJob({ params: { jobId: "job-1" }, body: { title: "Fix pipe" }, user: { _id: "cust-1" } }, res1);
  assert.equal(res1.code, undefined);
  assert.equal(job.title, "Fix pipe");
  assert.equal(job.budget, 500);

  const res2 = makeRes();
  await updateJob({ params: { jobId: "job-1" }, body: { budget: "750" }, user: { _id: "cust-1" } }, res2);
  assert.equal(res2.code, undefined);
  assert.equal(job.budget, 750);
  assert.equal(saved, 2);
});
