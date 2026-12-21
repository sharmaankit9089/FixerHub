const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Application = require("../models/Application");

test("Application schema accepts and persists counter-offer fields", () => {
  const doc = new Application({
    job: new mongoose.Types.ObjectId(),
    fixer: new mongoose.Types.ObjectId(),
    quote: 500,
    pitch: "Available today",
    status: "counter-offered",
    counterQuote: 450,
    counterMessage: "Can we do 450?",
  });

  assert.equal(doc.validateSync(), undefined);
  assert.equal(doc.status, "counter-offered");
  assert.equal(doc.counterQuote, 450);
  assert.equal(doc.counterMessage, "Can we do 450?");

  doc.status = "pending";
  doc.counterQuote = undefined;
  doc.counterMessage = undefined;
  assert.equal(doc.validateSync(), undefined);

  doc.status = "invalid-status";
  assert.ok(doc.validateSync()?.errors?.status);
});
