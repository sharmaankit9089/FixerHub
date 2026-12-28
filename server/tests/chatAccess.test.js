const test = require("node:test");
const assert = require("node:assert/strict");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const Job = require("../models/Job");
const Application = require("../models/Application");
const { accessChat, sendMessage, allMessages } = require("../controllers/chatController");

const makeRes = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; },
});

test("chatController rejects non-members and missing chats in sendMessage and allMessages", async (t) => {
  const createMock = t.mock.method(Message, "create", () => {
    throw new Error("Unexpected message write");
  });
  const findMock = t.mock.method(Message, "find", () => {
    throw new Error("Unexpected message read");
  });
  let currentChat = null;
  t.mock.method(Chat, "findById", async () => currentChat);

  const missingRead = makeRes();
  await allMessages({ params: { chatId: "chat-1" }, user: { _id: "user-1" } }, missingRead);
  assert.equal(missingRead.code, 404);

  const missingWrite = makeRes();
  await sendMessage({ body: { chatId: "chat-1", text: "Hi" }, user: { _id: "user-1" } }, missingWrite);
  assert.equal(missingWrite.code, 404);

  currentChat = { members: ["user-a", "user-b"] };
  const deniedRead = makeRes();
  await allMessages({ params: { chatId: "chat-1" }, user: { _id: "intruder" } }, deniedRead);
  assert.equal(deniedRead.code, 403);

  const deniedWrite = makeRes();
  await sendMessage({ body: { chatId: "chat-1", text: "Hi" }, user: { _id: "intruder" } }, deniedWrite);
  assert.equal(deniedWrite.code, 403);

  assert.equal(createMock.mock.callCount(), 0);
  assert.equal(findMock.mock.callCount(), 0);
});

test("allMessages returns messages for a chat member", async (t) => {
  const msgs = [{ _id: "m-1", text: "Hello" }];
  t.mock.method(Chat, "findById", async () => ({ members: ["user-a", "user-b"] }));
  t.mock.method(Message, "find", () => ({ populate: async () => msgs }));
  const res = makeRes();

  await allMessages({ params: { chatId: "chat-1" }, user: { _id: "user-b" } }, res);
  assert.equal(res.code, undefined);
  assert.deepEqual(res.data, msgs);
});

test("accessChat allows only the job customer and accepted fixer", async (t) => {
  const findChat = t.mock.method(Chat, "find", () => {
    throw new Error("Unexpected chat lookup");
  });
  let currentJob = null;
  let currentApp = null;
  t.mock.method(Job, "findById", async () => currentJob);
  t.mock.method(Application, "findOne", async () => currentApp);

  const selfRes = makeRes();
  await accessChat({ body: { userId: "cust-1", jobId: "job-1" }, user: { _id: "cust-1" } }, selfRes);
  assert.equal(selfRes.code, 400);

  const missingJobRes = makeRes();
  await accessChat({ body: { userId: "fixer-1", jobId: "job-1" }, user: { _id: "cust-1" } }, missingJobRes);
  assert.equal(missingJobRes.code, 404);

  currentJob = { customer: "cust-1" };
  currentApp = { fixer: "fixer-1", status: "accepted" };
  const intruderRes = makeRes();
  await accessChat({ body: { userId: "fixer-1", jobId: "job-1" }, user: { _id: "other-user" } }, intruderRes);
  assert.equal(intruderRes.code, 403);

  const wrongPeerRes = makeRes();
  await accessChat({ body: { userId: "other-fixer", jobId: "job-1" }, user: { _id: "cust-1" } }, wrongPeerRes);
  assert.equal(wrongPeerRes.code, 403);

  assert.equal(findChat.mock.callCount(), 0);
});

test("sendMessage rejects missing, blank, or non-string text before DB lookup", async (t) => {
  const lookup = t.mock.method(Chat, "findById", () => {
    throw new Error("Unexpected chat lookup");
  });

  for (const body of [
    undefined,
    { chatId: "chat-1" },
    { chatId: "chat-1", text: "   " },
    { chatId: "chat-1", text: { bad: true } },
    { text: "Hi" },
  ]) {
    const res = makeRes();
    await sendMessage({ body, user: { _id: "user-a" } }, res);
    assert.equal(res.code, 400);
    assert.equal(res.data.message, "Invalid data passed into request");
  }
  assert.equal(lookup.mock.callCount(), 0);
});
