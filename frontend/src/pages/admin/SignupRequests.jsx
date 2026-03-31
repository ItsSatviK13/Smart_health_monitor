import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { Check, X, Clock } from 'lucide-react';

export default function SignupRequests() {
  const { user } = useAuthStore();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const resp = await api.get(`/admin/${user.id}/signup-requests`);
      setRequests(resp.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchRequests();
  }, [user]);

  const handleReview = async (reqId, action) => {
    try {
      await api.patch(`/admin/${user.id}/signup-requests/${reqId}/review`, { action });
      fetchRequests();
    } catch (e) {
      alert(`Failed to ${action} request.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Pending Approvals</h1>
          <p className="text-slate-400">Review consultant registration requests.</p>
        </div>
        <div className="px-4 py-2 bg-amber-500/20 text-amber-300 rounded-full border border-amber-500/30 flex items-center gap-2">
          <Clock className="w-4 h-4" />
          <span className="font-bold">{requests.length} Pending</span>
        </div>
      </div>
      
      {loading ? (
        <div className="text-slate-300 animate-pulse mt-8">Fetching queue...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {requests.length === 0 ? (
            <div className="col-span-full glass-panel p-12 text-center text-slate-300 font-medium">
              You're all caught up! No pending signups.
            </div>
          ) : (
            requests.map(req => (
              <div key={req.id} className="glass-panel p-6 flex flex-col items-center text-center space-y-4 shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
                <div className="w-16 h-16 bg-brand-500/20 rounded-full flex items-center justify-center border border-brand-500/50">
                  <span className="text-2xl font-bold text-brand-300">{req.email.substring(0, 2).toUpperCase()}</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">{req.email}</h3>
                  <span className="px-3 py-1 bg-white/10 rounded-xl text-xs uppercase tracking-wider text-slate-300 font-semibold">{req.role}</span>
                </div>
                
                <p className="text-slate-400 text-sm mt-2">Requested on {new Date(req.created_at).toLocaleDateString()}</p>
                
                <div className="w-full grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/10">
                  <button 
                    onClick={() => handleReview(req.id, 'reject')}
                    className="flex justify-center items-center gap-2 py-2 glass-btn-secondary !bg-red-500/10 hover:!bg-red-500/20 !border-red-500/30 !text-red-300 text-sm"
                  >
                    <X className="w-4 h-4" /> Reject
                  </button>
                  <button 
                    onClick={() => handleReview(req.id, 'approve')}
                    className="flex justify-center items-center gap-2 py-2 glass-btn-primary shadow-none text-sm"
                  >
                    <Check className="w-4 h-4" /> Approve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
