import { useEffect, useRef, useState } from 'react';
import { Send, Wifi, WifiOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function ChatWindow({ messages, connected, sendMessage, partnerName }) {
  const { user } = useAuthStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-brand-400 to-indigo-500 rounded-full flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-lg">
              {partnerName?.[0]?.toUpperCase() || '?'}
            </span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">{partnerName || 'Chat'}</h2>
            <div className="flex items-center space-x-1">
              {connected ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span className="text-xs text-emerald-400 font-medium">Live</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-red-400" />
                  <span className="text-xs text-red-400 font-medium">Disconnected</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-slate-500">
            <p>No messages yet. Start the conversation!</p>
          </div>
        )}
        
        {messages.map((msg, idx) => {
          const isMine = msg.sender_id === user?.id;
          return (
            <div key={msg.id || idx} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] px-5 py-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                  isMine
                    ? 'bg-brand-500/30 text-white border border-brand-500/30 rounded-br-md'
                    : 'bg-white/10 text-slate-100 border border-white/10 rounded-bl-md'
                }`}
              >
                <p className="break-words">{msg.content}</p>
                <p className={`text-[10px] mt-2 ${isMine ? 'text-brand-200' : 'text-slate-400'}`}>
                  {new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSend} className="mt-4 pt-4 border-t border-white/10">
        <div className="flex space-x-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="glass-input flex-1 !rounded-full px-6 py-3 text-sm"
            autoFocus
          />
          <button
            type="submit"
            disabled={!input.trim() || !connected}
            className="bg-brand-500 hover:bg-brand-600 disabled:opacity-30 disabled:cursor-not-allowed text-white p-4 rounded-full transition-all shadow-lg shadow-brand-500/30 hover:shadow-brand-500/50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
