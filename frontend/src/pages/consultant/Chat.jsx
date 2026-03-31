import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { useChatSocket } from '../../hooks/useChatSocket';
import ChatWindow from '../../components/chat/ChatWindow';
import { ArrowLeft, MessageCircle } from 'lucide-react';

export default function Chat() {
  const { connectionId } = useParams();

  // If no connectionId, show the connection list immediately
  if (!connectionId) {
    return <ChatConnectionList />;
  }

  return <ChatRoom connectionId={connectionId} />;
}

// Active chat room with WebSocket
function ChatRoom({ connectionId }) {
  const { user } = useAuthStore();
  const [partnerName, setPartnerName] = useState('Patient');
  const [loading, setLoading] = useState(true);
  const { messages, connected, sendMessage, setInitialMessages } = useChatSocket(connectionId);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const resp = await api.get(`/consultant/${user.id}/chat/${connectionId}`);
        setInitialMessages(resp.data);

        const connsResp = await api.get(`/consultant/${user.id}/connections?status=active`);
        const conn = connsResp.data.find(c => c.connection_id === connectionId);
        if (conn) setPartnerName(conn.patient_name);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) loadHistory();
  }, [user, connectionId]);

  if (loading) return <div className="text-white animate-pulse">Loading chat...</div>;

  return (
    <div>
      <Link to="/consultant/chat" className="flex items-center text-slate-400 hover:text-white mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to conversations
      </Link>
      <ChatWindow
        messages={messages}
        connected={connected}
        sendMessage={sendMessage}
        partnerName={partnerName}
      />
    </div>
  );
}

// Sub-component: list of active connections to start chatting
function ChatConnectionList() {
  const { user } = useAuthStore();
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConns = async () => {
      try {
        const resp = await api.get(`/consultant/${user.id}/connections?status=active`);
        setConnections(resp.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetchConns();
  }, [user]);

  if (loading) return <div className="text-white animate-pulse">Loading conversations...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Messages</h1>
        <p className="text-slate-400">Chat with your connected patients in real-time.</p>
      </div>

      {connections.length === 0 ? (
        <div className="glass-panel p-16 text-center text-slate-400 border-dashed">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>No active patient connections yet. Accept requests from your inbox.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {connections.map(c => (
            <Link
              key={c.connection_id}
              to={`/consultant/chat/${c.connection_id}`}
              className="glass-panel p-5 flex items-center justify-between hover:border-indigo-500/30 transition-all group block"
            >
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full flex items-center justify-center shadow-lg group-hover:-translate-y-0.5 transition-transform">
                  <span className="text-white font-bold text-lg">
                    {c.patient_name[0].toUpperCase()}
                  </span>
                </div>
                <div>
                  <h3 className="text-white font-bold group-hover:text-indigo-300 transition-colors">{c.patient_name}</h3>
                  <p className="text-xs text-slate-400">Active connection</p>
                </div>
              </div>
              <MessageCircle className="w-5 h-5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
