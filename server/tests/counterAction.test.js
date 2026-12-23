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

test("fixerRespondToCounter rejects applications without an active counter-offer", async (t) => {
  const updateMany = t.mock.method(Application, "updateMany", () => {
    throw new Error("Unexpected bid update");
  });
  let currentApp;
  t.mock.method(Application, "findById", () => ({
    populate: async () => currentApp,
  }));

  for (const status of ["pending", "accepted", "rejected"]) {
    let saved = false;
    let jobSaved = false;
    currentApp = {
      fixer: "fixer-1",
      status,
      job: { _id: "job-1", status: "open", async save() { jobSaved = true; } },
      async save() { saved = true; },
    };
    const res = {
      status(code) { this.code = code; return this; },
      json(data) { this.data = data; },
    };
    await fixerRespondToCounter(
      { params: { applicationId: "app-1" }, body: { action: "accept" }, user: { _id: "fixer-1" } },
      res
    );
    assert.equal(res.code, 400);
    assert.match(res.data.message, /counter-offer/);
    assert.equal(currentApp.status, status);
    assert.equal(currentApp.job.status, "open");
    assert.equal(saved, false);
    assert.equal(jobSaved, false);
  }
  assert.equal(updateMany.mock.callCount(), 0);
});
