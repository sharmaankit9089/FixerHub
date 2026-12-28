const test = require("node:test");
const assert = require("node:assert/strict");
const Application = require("../models/Application");
const { updateApplicationStatus } = require("../controllers/applicationController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("updateApplicationStatus rejects invalid statuses before querying the database", async (t) => {
  const lookup = t.mock.method(Application, "findById", () => {
    throw new Error("Unexpected database access");
  });

  for (const body of [undefined, {}, { status: "pending" }, { status: "unknown" }, { status: ["accepted"] }]) {
    const res = makeRes();
    await updateApplicationStatus({ params: { applicationId: "app-1" }, body, user: { _id: "cust-1" } }, res);
    assert.equal(res.code, 400);
    assert.equal(res.data.message, "Invalid application status");
  }
  assert.equal(lookup.mock.callCount(), 0);
});

test("updateApplicationStatus saves counter-offer fields for valid counter-offered status", async (t) => {
  let saved = false;
  const app = {
    status: "pending",
    job: { customer: "cust-1", status: "open" },
    async save() { saved = true; },
  };
  t.mock.method(Application, "findById", () => ({
    populate: async () => app,
  }));
  const res = makeRes();

  await updateApplicationStatus(
    {
      params: { applicationId: "app-1" },
      body: { status: "counter-offered", counterQuote: 450, counterMessage: "Can we do 450?" },
      user: { _id: "cust-1" },
    },
    res
  );

  assert.equal(res.code, undefined);
  assert.equal(saved, true);
  assert.equal(app.status, "counter-offered");
  assert.equal(app.counterQuote, 450);
  assert.equal(app.counterMessage, "Can we do 450?");
});

test("updateApplicationStatus rejects updates on closed jobs or finalized bids", async (t) => {
  let currentApp;
  t.mock.method(Application, "findById", () => ({
    populate: async () => currentApp,
  }));

  for (const [jobStatus, appStatus, expected] of [
    ["in-progress", "pending", /no longer open/],
    ["completed", "pending", /no longer open/],
    ["open", "accepted", /no longer be updated/],
    ["open", "rejected", /no longer be updated/],
  ]) {
    let saved = false;
    let jobSaved = false;
    currentApp = {
      status: appStatus,
      job: { customer: "cust-1", status: jobStatus, async save() { jobSaved = true; } },
      async save() { saved = true; },
    };
    const res = makeRes();
    await updateApplicationStatus(
      { params: { applicationId: "app-1" }, body: { status: "accepted" }, user: { _id: "cust-1" } },
      res
    );
    assert.equal(res.code, 400);
    assert.match(res.data.message, expected);
    assert.equal(currentApp.status, appStatus);
    assert.equal(currentApp.job.status, jobStatus);
    assert.equal(saved, false);
    assert.equal(jobSaved, false);
  }
});

test("updateApplicationStatus rejects non-positive counterQuote before DB lookup", async (t) => {
  const lookup = t.mock.method(Application, "findById", () => {
    throw new Error("Unexpected database access");
  });

  for (const counterQuote of [undefined, null, "", 0, -50, "abc"]) {
    const res = makeRes();
    await updateApplicationStatus(
      { params: { applicationId: "app-1" }, body: { status: "counter-offered", counterQuote }, user: { _id: "cust-1" } },
      res
    );
    assert.equal(res.code, 400);
    assert.match(res.data.message, /positive number/);
  }
  assert.equal(lookup.mock.callCount(), 0);
});
