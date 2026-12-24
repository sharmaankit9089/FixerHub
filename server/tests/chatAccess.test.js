const test = require("node:test");
const assert = require("node:assert/strict");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const { sendMessage, allMessages } = require("../controllers/chatController");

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
