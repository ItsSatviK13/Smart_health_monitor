import { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { Bot, Send, Sparkles, AlertTriangle, Wifi, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

export default function BotPage() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [includeVitals, setIncludeVitals] = useState(false);
  const [premadeQuestions, setPremadeQuestions] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const { data } = await api.get('/rag/premade-questions');
        setPremadeQuestions(data);
      } catch (e) { console.error(e); }
    };
    fetchQuestions();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendQuery = async (query) => {
    if (!query.trim()) return;

    const userMsg = { role: 'user', content: query, ts: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/rag/chat', {
        query, include_vitals: includeVitals
      });
      
      const isRefusal = data.answer.includes('I can only assist with health-related queries');
      const botMsg = { role: 'bot', content: data.answer, ts: new Date().toISOString(), isRefusal, chunks: data.chunks_used };
      setMessages(prev => [...prev, botMsg]);
    } catch (e) {
      toast.error('Failed to get response from AI');
      const errorMsg = { role: 'bot', content: 'Sorry, an error occurred. Please try again.', ts: new Date().toISOString(), isRefusal: true };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuery(input);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Bot className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">AI Health Assistant</h2>
            <p className="text-xs text-purple-300">Powered by RAG + GPT-4o-mini</p>
          </div>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer bg-white/5 border border-white/10 px-4 py-2.5 rounded-xl hover:bg-white/10 transition-colors">
          <Zap className={`w-4 h-4 ${includeVitals ? 'text-amber-400' : 'text-slate-500'}`} />
          <span className="text-sm text-slate-300 select-none">Include my vitals</span>
          <div className="relative">
            <input type="checkbox" className="sr-only" checked={includeVitals} onChange={() => setIncludeVitals(!includeVitals)} />
            <div className={`w-10 h-5 rounded-full transition-colors ${includeVitals ? 'bg-amber-500' : 'bg-slate-600'}`}></div>
            <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${includeVitals ? 'translate-x-5' : ''}`}></div>
          </div>
        </label>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-6">
            <Bot className="w-16 h-16 opacity-20" />
            <p className="text-lg">Ask me anything about your health!</p>
            
            {premadeQuestions.length > 0 && (
              <div className="flex flex-wrap gap-2 max-w-2xl justify-center">
                {premadeQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => sendQuery(q)}
                    className="px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-sm hover:bg-purple-500/20 transition-colors"
                  >
                    <Sparkles className="w-3 h-3 inline mr-1.5" />{q}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'bot' && (
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
            <div
              className={`max-w-[75%] px-5 py-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                msg.role === 'user'
                  ? 'bg-brand-500/30 text-white border border-brand-500/30 rounded-br-md'
                  : msg.isRefusal
                    ? 'bg-amber-500/10 text-amber-200 border border-amber-500/20 rounded-bl-md'
                    : 'bg-purple-500/10 text-purple-100 border border-purple-500/20 rounded-bl-md'
              }`}
            >
              {msg.isRefusal && <AlertTriangle className="w-4 h-4 text-amber-400 inline mr-2" />}
              <p className="whitespace-pre-wrap">{msg.content}</p>
              <p className={`text-[10px] mt-2 ${msg.role === 'user' ? 'text-brand-200' : 'text-purple-400'}`}>
                {new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                {msg.chunks > 0 && <span className="ml-2">· {msg.chunks} sources</span>}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-purple-500/10 border border-purple-500/20 px-5 py-3 rounded-2xl rounded-bl-md">
              <div className="flex space-x-1.5">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Pre-made questions (show when there are messages) */}
      {messages.length > 0 && premadeQuestions.length > 0 && (
        <div className="flex gap-2 overflow-x-auto py-2 scrollbar-thin mt-2">
          {premadeQuestions.slice(0, 3).map((q, i) => (
            <button
              key={i}
              onClick={() => sendQuery(q)}
              disabled={loading}
              className="flex-shrink-0 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs hover:bg-purple-500/20 transition-colors disabled:opacity-30"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-3 pt-4 border-t border-white/10">
        <div className="flex space-x-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a health question..."
            className="glass-input flex-1 !rounded-full px-6 py-3 text-sm"
            disabled={loading}
            autoFocus
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-30 disabled:cursor-not-allowed text-white p-4 rounded-full transition-all shadow-lg shadow-purple-500/30"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
