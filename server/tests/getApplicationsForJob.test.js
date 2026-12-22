const test = require("node:test");
const assert = require("node:assert/strict");
const Job = require("../models/Job");
const Application = require("../models/Application");
const { getApplicationsForJob } = require("../controllers/applicationController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("getApplicationsForJob returns 404 or 403 without reading bids for unauthorized users", async (t) => {
  const appLookup = t.mock.method(Application, "find", () => {
    throw new Error("Unexpected bid query");
  });
  let job = null;
  t.mock.method(Job, "findById", async () => job);

  const missingRes = makeRes();
  await getApplicationsForJob({ params: { jobId: "job-1" }, user: { _id: "cust-1" } }, missingRes);
  assert.equal(missingRes.code, 404);
  assert.equal(missingRes.data.message, "Job not found");

  job = { customer: "cust-owner" };
  const deniedRes = makeRes();
  await getApplicationsForJob({ params: { jobId: "job-1" }, user: { _id: "other-cust" } }, deniedRes);
  assert.equal(deniedRes.code, 403);
  assert.equal(deniedRes.data.message, "Unauthorized");
  assert.equal(appLookup.mock.callCount(), 0);
});

test("getApplicationsForJob returns populated bids for the job owner", async (t) => {
  const bids = [{ _id: "app-1", quote: 400 }];
  t.mock.method(Job, "findById", async () => ({ customer: "cust-owner" }));
  t.mock.method(Application, "find", () => ({
    populate: async () => bids,
  }));
  const res = makeRes();

  await getApplicationsForJob({ params: { jobId: "job-1" }, user: { _id: "cust-owner" } }, res);
  assert.equal(res.code, undefined);
  assert.deepEqual(res.data, bids);
});
