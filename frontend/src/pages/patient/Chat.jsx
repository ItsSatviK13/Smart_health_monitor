import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { useChatSocket } from '../../hooks/useChatSocket';
import ChatWindow from '../../components/chat/ChatWindow';
import { ArrowLeft, MessageCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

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
  const [partnerName, setPartnerName] = useState('Consultant');
  const [loading, setLoading] = useState(true);
  const { messages, connected, sendMessage, setInitialMessages } = useChatSocket(connectionId);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const resp = await api.get(`/patient/${user.id}/chat/${connectionId}`);
        setInitialMessages(resp.data);

        const connsResp = await api.get(`/patient/${user.id}/connections/active`);
        const conn = connsResp.data.find(c => c.connection_id === connectionId);
        if (conn) setPartnerName(conn.consultant_name);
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
      <Link to="/patient/chat" className="flex items-center text-slate-400 hover:text-white mb-4 transition-colors">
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

  const fetchConns = async () => {
    try {
      const resp = await api.get(`/patient/${user.id}/connections/active`);
      setConnections(resp.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user?.id) fetchConns(); }, [user]);

  const handleTerminate = async (connId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Terminate this connection? You will lose chat access.')) return;
    try {
      await api.delete(`/patient/${user.id}/connections/${connId}`);
      toast.success('Connection terminated');
      fetchConns();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to terminate');
    }
  };

  if (loading) return <div className="text-white animate-pulse">Loading connections...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Messages</h1>
        <p className="text-slate-400">Chat with your connected consultants in real-time.</p>
      </div>

      {connections.length === 0 ? (
        <div className="glass-panel p-16 text-center text-slate-400 border-dashed">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>No active consultant connections yet. Request one from the Find Consultant page.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {connections.map(c => (
            <div key={c.connection_id} className="glass-panel p-5 flex items-center justify-between hover:border-brand-500/30 transition-all group">
              <Link to={`/patient/chat/${c.connection_id}`} className="flex items-center space-x-4 flex-1">
                <div className="w-12 h-12 bg-gradient-to-br from-brand-400 to-indigo-500 rounded-full flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-lg">{c.consultant_name[0].toUpperCase()}</span>
                </div>
                <div>
                  <h3 className="text-white font-bold">{c.consultant_name}</h3>
                  <p className="text-xs text-slate-400 uppercase tracking-wider">{c.specialization}</p>
                </div>
              </Link>
              <div className="flex items-center gap-3">
                <Link to={`/patient/chat/${c.connection_id}`} className="text-slate-500 hover:text-brand-400 transition-colors">
                  <MessageCircle className="w-5 h-5" />
                </Link>
                <button onClick={(e) => handleTerminate(c.connection_id, e)} className="text-slate-500 hover:text-red-400 transition-colors" title="Terminate connection">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
