import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { Check, X, Clock } from 'lucide-react';

export default function Requests() {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ active: 0, max: 15 });

  const fetchData = async () => {
    try {
      // 1. Fetch pending connections
      const reqsResp = await api.get(`/consultant/${user.id}/connections?status=pending`);
      setRequests(reqsResp.data);

      // 2. Fetch standard dashboard stats rapidly to verify capacity constraints without refreshing entire page
      const statsResp = await api.get(`/consultant/${user.id}/dashboard`);
      setStats({ active: statsResp.data.active_patients, max: statsResp.data.max_capacity });

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchData();
  }, [user]);

  const handleAction = async (connId, action) => {
    if (action === 'accept' && stats.active >= stats.max) {
      alert("Capacity Exceeded! You must terminate an active patient link before accepting new ones.");
      return;
    }

    try {
      await api.patch(`/consultant/${user.id}/connections/${connId}/respond`, { action });
      fetchData(); // instantly re-sync active states with backend
    } catch (e) {
      alert(e.response?.data?.detail || `Failed to ${action} request`);
    }
  };

  const isAtCapacity = stats.active >= stats.max;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Incoming patient Requests</h1>
          <p className="text-slate-400">Manage individuals seeking access mapping to your profile.</p>
        </div>
        
        <div className={`px-4 py-2 rounded-xl border ${isAtCapacity ? 'bg-red-500/10 border-red-500/30' : 'bg-indigo-500/10 border-indigo-500/30'}`}>
           <span className="text-xs font-bold text-slate-300 uppercase tracking-widest block mb-1">Active Capacity</span>
           <span className={`text-xl font-bold ${isAtCapacity ? 'text-red-400' : 'text-indigo-400'}`}>
              {stats.active} / {stats.max}
           </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {loading ? (
           <div className="col-span-full">Loading pending requests...</div>
        ) : requests.length === 0 ? (
           <div className="col-span-full glass-panel p-12 text-center text-slate-400 border border-dashed border-white/10">
              No patients are currently waiting for your approval.
           </div>
        ) : (
          requests.map(req => (
            <div key={req.connection_id} className="glass-panel p-6 flex flex-col hover:border-white/20 transition-colors">
              <div className="flex items-center space-x-4 mb-4">
                 <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center font-bold text-white text-xl">
                    {req.patient_name[0].toUpperCase()}
                 </div>
                 <div>
                    <h3 className="text-lg font-bold text-white leading-tight">{req.patient_name}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                       <Clock className="w-3 h-3"/> {new Date(req.requested_at).toLocaleDateString()}
                    </p>
                 </div>
              </div>
              
              <div className="mt-auto pt-6 flex space-x-3">
                 <button 
                   onClick={() => handleAction(req.connection_id, 'reject')}
                   className="flex-1 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors flex items-center justify-center gap-2 font-medium"
                 >
                   <X className="w-4 h-4"/> Reject
                 </button>
                 <button 
                   onClick={() => handleAction(req.connection_id, 'accept')}
                   disabled={isAtCapacity}
                   className={`flex-1 py-2 rounded-lg border transition-colors flex items-center justify-center gap-2 font-medium
                     ${isAtCapacity 
                        ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed opacity-50' 
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                     }
                   `}
                 >
                   <Check className="w-4 h-4"/> Accept
                 </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
