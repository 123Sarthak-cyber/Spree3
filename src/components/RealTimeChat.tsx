import React, { useState, useRef, useEffect } from "react";
import { useStore } from "../lib/store.tsx";
import { Send, MessageSquare, Flame } from "lucide-react";
import { motion } from "motion/react";

interface RealTimeChatProps {
  expenseId: string;
}

export default function RealTimeChat({ expenseId }: RealTimeChatProps) {
  const { currentUser, chats, addChatMessage } = useStore();
  const [typedMessage, setTypedMessage] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Filter messages specific to this transaction item
  const expenseChats = chats
    .filter((c) => c.expenseId === expenseId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  // Scroll to bottom when chats load or increase
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [expenseChats.length]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim()) return;

    try {
      await addChatMessage(expenseId, typedMessage.trim());
      setTypedMessage("");
    } catch (err) {
      alert("Failed to send comment.");
    }
  };

  const formatShortTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <div className="bg-slate-50/75 rounded-2xl border border-slate-100 flex flex-col h-72 text-xs">
      {/* Thread Title */}
      <div className="p-3 bg-white border-b border-slate-100 flex items-center justify-between shrink-0 rounded-t-2xl">
        <span className="font-bold text-slate-700 flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
          Dispute & Inquiry Thread ({expenseChats.length})
        </span>
        <span className="text-2xs bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-medium flex items-center gap-1 font-mono">
          <Flame className="w-2.5 h-2.5 animate-bounce text-emerald-600" />
          Live Chat Active
        </span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {expenseChats.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center py-4">
            <MessageSquare className="w-6 h-6 text-slate-300 mb-1" />
            <p className="text-2xs">No comments yet. Start the conversation!</p>
          </div>
        ) : (
          expenseChats.map((msg) => {
            const isMe = msg.userId === currentUser?.id;
            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${isMe ? "ml-auto items-end" : "mr-auto items-start"}`}
              >
                <div className="flex items-center gap-1.5 mb-0.5 mt-1 select-none">
                  <span className="text-2xs font-extrabold text-slate-500">{msg.userName}</span>
                  <span className="text-3xs text-slate-400">{formatShortTime(msg.createdAt)}</span>
                </div>
                <div
                  className={`p-2.5 rounded-2xl border font-medium ${
                    isMe
                      ? "bg-emerald-600 border-emerald-700 text-white rounded-tr-none"
                      : "bg-white border-slate-150 text-slate-700 rounded-tl-none shadow-3xs"
                  }`}
                >
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Tray */}
      <form onSubmit={handleSendMessage} className="p-2.5 border-t border-slate-100 bg-white shrink-0 rounded-b-2xl">
        <div className="relative flex items-center">
          <input
            id="chat-message-input"
            type="text"
            placeholder="Type a group message or resolve details..."
            className="w-full pl-3 pr-10 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-medium"
            value={typedMessage}
            onChange={(e) => setTypedMessage(e.target.value)}
          />
          <button
            id="send-chat-btn"
            type="submit"
            disabled={!typedMessage.trim()}
            className={`absolute right-1.5 p-1 rounded-lg shrink-0 transition-all cursor-pointer ${
              typedMessage.trim() ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-slate-100 text-slate-300"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
