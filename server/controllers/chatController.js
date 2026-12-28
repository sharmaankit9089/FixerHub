const asyncHandler = require("express-async-handler");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const Job = require("../models/Job");
const Application = require("../models/Application");

// @desc    Create or access a chat
// @route   POST /api/chats
// @access  Private
const accessChat = asyncHandler(async (req, res) => {
  const { userId, jobId } = req.body || {}; // userId is the other user

  if (!userId || !jobId) {
    return res.status(400).json({ message: "userId and jobId params are required" });
  }
  if (userId.toString() === req.user._id.toString()) {
    return res.status(400).json({ message: "Cannot start a chat with yourself" });
  }

  const job = await Job.findById(jobId);
  if (!job) return res.status(404).json({ message: "Job not found" });
  const acceptedApp = await Application.findOne({ job: jobId, status: "accepted" });
  const participants = acceptedApp ? [job.customer.toString(), acceptedApp.fixer.toString()] : [];
  if (!participants.includes(req.user._id.toString()) || !participants.includes(userId.toString())) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  let isChat = await Chat.find({
    jobId,
    $and: [
      { members: { $elemMatch: { $eq: req.user._id } } },
      { members: { $elemMatch: { $eq: userId } } },
    ],
  }).populate("members", "-password");

  if (isChat.length > 0) {
    res.send(isChat[0]);
  } else {
    var chatData = {
      members: [req.user._id, userId],
      jobId
    };

    try {
      const createdChat = await Chat.create(chatData);
      const FullChat = await Chat.findOne({ _id: createdChat._id }).populate(
        "members",
        "-password"
      );
      res.status(200).json(FullChat);
    } catch (error) {
      res.status(400);
      throw new Error(error.message);
    }
  }
});

// @desc    Fetch all chats for a user
// @route   GET /api/chats
// @access  Private
const fetchChats = asyncHandler(async (req, res) => {
  try {
    const chats = await Chat.find({
      members: { $elemMatch: { $eq: req.user._id } },
    })
      .populate("members", "-password")
      .populate("jobId")
      .sort({ updatedAt: -1 });
    res.status(200).send(chats);
  } catch (error) {
    res.status(400);
    throw new Error(error.message);
  }
});

// @desc    Send a message
// @route   POST /api/chats/messages
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const { chatId, text } = req.body || {};
  const trimmedText = typeof text === "string" ? text.trim() : "";

  if (!chatId || !trimmedText) {
    return res.status(400).json({ message: "Invalid data passed into request" });
  }

  const chat = await Chat.findById(chatId);
  if (!chat) return res.status(404).json({ message: "Chat not found" });
  if (!chat.members.some((m) => m.toString() === req.user._id.toString())) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  var newMessage = {
    senderId: req.user._id,
    text: trimmedText,
    chatId: chatId,
  };

  try {
    var message = await Message.create(newMessage);

    message = await message.populate("senderId", "name avatar role");
    message = await message.populate("chatId");
    
    // update chat's updatedAt
    await Chat.findByIdAndUpdate(req.body.chatId, {
      updatedAt: new Date()
    });

    res.json(message);
  } catch (error) {
    console.error("SEND MESSAGE ERROR:", error);
    res.status(400);
    throw new Error(error.message);
  }
});

// @desc    Get all messages for a chat
// @route   GET /api/chats/messages/:chatId
// @access  Private
const allMessages = asyncHandler(async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);
    if (!chat) return res.status(404).json({ message: "Chat not found" });
    if (!chat.members.some((m) => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: "Unauthorized" });
    }
    const messages = await Message.find({ chatId: req.params.chatId })
      .populate("senderId", "name avatar role");
    res.json(messages);
  } catch (error) {
    res.status(400);
    throw new Error(error.message);
  }
});

module.exports = {
  accessChat,
  fetchChats,
  sendMessage,
  allMessages,
};
