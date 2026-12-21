const test = require("node:test");
const assert = require("node:assert/strict");
const Job = require("../models/Job");
const Application = require("../models/Application");
const { markWorkDone } = require("../controllers/jobController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("markWorkDone rejects fixers without an accepted application for the job", async (t) => {
  let saved = false;
  const job = { status: "in-progress", async save() { saved = true; } };
  t.mock.method(Job, "findById", async () => job);
  const appLookup = t.mock.method(Application, "findOne", async () => null);
  const res = makeRes();

  await markWorkDone({ params: { jobId: "job-1" }, user: { _id: "other-fixer" } }, res);

  assert.equal(res.code, 403);
  assert.equal(res.data.message, "Unauthorized");
  assert.equal(job.status, "in-progress");
  assert.equal(saved, false);
  assert.deepEqual(appLookup.mock.calls[0].arguments[0], {
    job: "job-1",
    fixer: "other-fixer",
    status: "accepted",
  });
});

test("markWorkDone allows the accepted fixer to mark an in-progress job done", async (t) => {
  let saved = false;
  const job = { status: "in-progress", async save() { saved = true; } };
  t.mock.method(Job, "findById", async () => job);
  t.mock.method(Application, "findOne", async () => ({ _id: "app-1", status: "accepted" }));
  const res = makeRes();

  await markWorkDone({ params: { jobId: "job-1" }, user: { _id: "accepted-fixer" } }, res);

  assert.equal(res.code, undefined);
  assert.equal(job.status, "awaiting-confirmation");
  assert.equal(saved, true);
  assert.equal(res.data.message, "Marked as work completed.");
});
