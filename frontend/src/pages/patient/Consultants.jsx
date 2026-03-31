import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { UserPlus, Award, CheckCircle } from 'lucide-react';

export default function Consultants() {
  const { user } = useAuthStore();
  const [consultants, setConsultants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestedIds, setRequestedIds] = useState([]);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const resp = await api.get('/patient/consultants/available');
        setConsultants(resp.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, []);

  const handleRequest = async (consultantId) => {
    try {
      await api.post(`/patient/${user.id}/connections/request?consultant_id=${consultantId}`);
      setRequestedIds([...requestedIds, consultantId]);
    } catch (e) {
      alert("Error requesting connection. You may already have a pending link.");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Available Consultants</h1>
        <p className="text-slate-400">Request trusted connections to securely share your health history.</p>
      </div>

      {loading ? (
        <div className="text-slate-300 animate-pulse mt-8">Fetching specialists...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {consultants.length === 0 ? (
            <div className="col-span-full glass-panel p-12 text-center text-slate-400">
              No active consultants available at this time.
            </div>
          ) : (
            consultants.map(c => (
              <div key={c.id} className="glass-panel p-6 flex flex-col h-full hover:border-brand-500/30 transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-brand-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg transform group-hover:-translate-y-1 transition-transform">
                    <span className="text-2xl font-bold text-white">
                       {c.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="bg-white/10 px-3 py-1 rounded-full text-xs font-semibold text-brand-300 flex items-center gap-1 border border-brand-500/20">
                     <Award className="w-3 h-3" /> Registered
                  </div>
                </div>
                
                <div>
                  <h3 className="text-xl font-bold text-white mb-1 group-hover:text-brand-300 transition-colors">{c.name}</h3>
                  <p className="text-brand-400 font-medium text-sm mb-3 uppercase tracking-wider">{c.specialization}</p>
                  <p className="text-slate-400 text-sm line-clamp-3 mb-6 bg-white/5 p-4 rounded-xl border border-white/5">{c.bio || "No biography provided."}</p>
                </div>
                
                <div className="mt-auto pt-4 flex space-x-3">
                  {requestedIds.includes(c.id) ? (
                    <button disabled className="w-full py-3 glass-btn-secondary !bg-green-500/10 !border-green-500/30 !text-green-400 flex justify-center items-center gap-2">
                       <CheckCircle className="w-5 h-5"/> Request Sent
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleRequest(c.id)}
                      className="w-full py-3 glass-btn-primary flex justify-center items-center gap-2 shadow-none"
                    >
                      <UserPlus className="w-5 h-5" /> Request Access
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
