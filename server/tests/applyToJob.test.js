const test = require("node:test");
const assert = require("node:assert/strict");
const Job = require("../models/Job");
const Application = require("../models/Application");
const { applyToJob } = require("../controllers/applicationController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("applyToJob refuses to overwrite pending, counter-offered, or accepted bids", async (t) => {
  t.mock.method(Job, "findById", async () => ({ _id: "job-1", status: "open" }));
  let currentApp;
  t.mock.method(Application, "findOne", async () => currentApp);

  for (const status of ["pending", "counter-offered", "accepted"]) {
    let saved = false;
    currentApp = { status, quote: 300, counterQuote: 250, async save() { saved = true; } };
    const res = makeRes();

    await applyToJob(
      { body: { jobId: "job-1", quote: 900, pitch: "New" }, user: { _id: "fixer-1" } },
      res
    );

    assert.equal(res.code, 400);
    assert.match(res.data.message, /active bid/);
    assert.equal(currentApp.status, status);
    assert.equal(currentApp.quote, 300);
    assert.equal(currentApp.counterQuote, 250);
    assert.equal(saved, false);
  }
});

test("applyToJob resubmits a rejected bid and clears counter-offer fields", async (t) => {
  t.mock.method(Job, "findById", async () => ({ _id: "job-1", status: "open" }));
  let saved = false;
  const rejectedApp = {
    status: "rejected",
    quote: 300,
    pitch: "Old",
    counterQuote: 250,
    counterMessage: "Lower?",
    async save() { saved = true; },
  };
  t.mock.method(Application, "findOne", async () => rejectedApp);
  const res = makeRes();

  await applyToJob(
    { body: { jobId: "job-1", quote: 280, pitch: "Updated" }, user: { _id: "fixer-1" } },
    res
  );

  assert.equal(res.code, undefined);
  assert.equal(saved, true);
  assert.equal(rejectedApp.status, "pending");
  assert.equal(rejectedApp.quote, 280);
  assert.equal(rejectedApp.pitch, "Updated");
  assert.equal(rejectedApp.counterQuote, undefined);
  assert.equal(rejectedApp.counterMessage, undefined);
});

test("applyToJob rejects missing jobId, non-positive quote, or blank pitch before DB lookup", async (t) => {
  const lookup = t.mock.method(Job, "findById", () => {
    throw new Error("Unexpected database access");
  });

  for (const body of [
    undefined,
    { quote: 200, pitch: "Hi" },
    { jobId: "job-1", quote: 0, pitch: "Hi" },
    { jobId: "job-1", quote: -50, pitch: "Hi" },
    { jobId: "job-1", quote: "abc", pitch: "Hi" },
    { jobId: "job-1", quote: 200, pitch: "   " },
  ]) {
    const res = makeRes();
    await applyToJob({ body, user: { _id: "fixer-1" } }, res);
    assert.equal(res.code, 400);
    assert.match(res.data.message, /positive quote/);
  }
  assert.equal(lookup.mock.callCount(), 0);
});
