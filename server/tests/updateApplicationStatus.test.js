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
    job: { customer: "cust-1" },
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
