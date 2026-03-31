import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { Link } from 'react-router-dom';
import { ChevronRight, Activity, CalendarDays, XCircle, Users } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Patients() {
  const { user } = useAuthStore();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchActivePatients = async () => {
    try {
      const resp = await api.get(`/consultant/${user.id}/connections?status=active`);
      setPatients(resp.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user?.id) fetchActivePatients(); }, [user]);

  const handleTerminate = async (connId) => {
    if (!confirm('Terminate this patient connection?')) return;
    try {
      await api.delete(`/consultant/${user.id}/connections/${connId}`);
      toast.success('Connection terminated');
      fetchActivePatients();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to terminate');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">My Connected Patients</h1>
        <p className="text-slate-400">View real-time vitals and historical tracking data for your active portfolio.</p>
      </div>

      <div className="glass-panel overflow-hidden">
        {loading ? (
           <div className="p-12 text-center text-slate-300 animate-pulse">Establishing secure connection...</div>
        ) : patients.length === 0 ? (
           <div className="p-16 text-center text-slate-500">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-50"/>
              <p>You currently have no active patients mapped to your profile.</p>
           </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-slate-300 uppercase tracking-wider text-xs font-semibold">
                <th className="p-5 pl-8">Patient Identity</th>
                <th className="p-5">Connected Date</th>
                <th className="p-5">Status</th>
                <th className="p-5 pr-8">Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p.connection_id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                  <td className="p-5 pl-8">
                    <div className="flex items-center space-x-3">
                       <div className="w-10 h-10 bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400 font-bold">
                          {p.patient_name[0].toUpperCase()}
                       </div>
                       <span className="text-white font-bold">{p.patient_name}</span>
                    </div>
                  </td>
                  <td className="p-5 text-slate-300 text-sm">
                     <CalendarDays className="w-4 h-4 inline-block opacity-50 mr-2"/>
                     {new Date(p.requested_at).toLocaleDateString()}
                  </td>
                  <td className="p-5">
                     <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest border border-emerald-500/20">
                        Active
                     </span>
                  </td>
                  <td className="p-5 pr-8">
                     <div className="flex items-center gap-2">
                       <Link 
                         to={`/consultant/patients/${p.patient_id}`}
                         className="px-3 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 transition-colors text-xs font-semibold flex items-center gap-1.5"
                       >
                         <Activity className="w-3.5 h-3.5"/> Vitals
                       </Link>
                       <button
                         onClick={() => handleTerminate(p.connection_id)}
                         className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-xs font-semibold flex items-center gap-1.5"
                       >
                         <XCircle className="w-3.5 h-3.5"/> End
                       </button>
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
