const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  accessChat,
  fetchChats,
  sendMessage,
  allMessages,
} = require("../controllers/chatController");

router.route("/").post(protect, accessChat).get(protect, fetchChats);
router.route("/messages").post(protect, sendMessage);
router.route("/messages/:chatId").get(protect, allMessages);

module.exports = router;
