import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { useLocation } from "react-router-dom";
import { Send } from "lucide-react";

const ENDPOINT = "http://localhost:5000";
let socket;

const ChatPage = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  const location = useLocation();
  const { chatId, jobId, otherUser } = location.state || {};
  const messagesEndRef = useRef(null);

  const fetchMessages = async () => {
    if (!chatId) return;
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.get(`${ENDPOINT}/api/chats/messages/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessages(data);
      socket.emit("join_room", chatId);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    socket = io(ENDPOINT);
    socket.on("connect", () => setSocketConnected(true));
    socket.on("receive_message", (newMessageRecieved) => {
      setMessages((prev) => [...prev, newMessageRecieved]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    fetchMessages();
    // eslint-disable-next-line
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (newMessage) {
      try {
        const token = localStorage.getItem("token");
        const { data } = await axios.post(
          `${ENDPOINT}/api/chats/messages`,
          {
            chatId: chatId,
            text: newMessage,
          },
          { 
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        socket.emit("send_message", { ...data, room: chatId });
        setMessages((prev) => [...prev, data]);
        setNewMessage("");
      } catch (error) {
        console.error(error);
      }
    }
  };

  if (!chatId) {
    return <div className="p-8 text-center text-gray-500">No active chat selected. Go to your jobs and click "Chat".</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 flex flex-col h-[80vh]">
      <div className="bg-white rounded-t-lg shadow-sm border-b p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => window.history.back()} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 transition-colors">
             &larr;
          </button>
          <h2 className="text-xl font-semibold text-gray-800">
            Chatting with {otherUser?.name || "User"}
          </h2>
        </div>
        {socketConnected && <span className="text-xs text-green-500 flex items-center"><div className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></div> Live</span>}
      </div>
      
      <div className="flex-1 bg-gray-50 overflow-y-auto p-4 space-y-4 rounded-b-none">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.senderId._id === otherUser?._id ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[70%] rounded-2xl px-4 py-2 shadow-sm ${m.senderId._id === otherUser?._id ? "bg-white text-gray-800 rounded-tl-none border" : "bg-blue-600 text-white rounded-tr-none"}`}>
              <p className="text-sm">{m.text}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white p-4 border-t rounded-b-lg">
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            className="flex-1 border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />
          <button
            type="submit"
            disabled={!newMessage}
            className="bg-blue-600 text-white rounded-full p-2 w-10 h-10 flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;
