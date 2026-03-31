import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export default function Connections() {
  const { user } = useAuthStore();
  const [data, setData] = useState({ items: [], total: 0, page: 1, limit: 15 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConns = async () => {
      try {
        const resp = await api.get(`/admin/${user.id}/connections?page=${data.page}`);
        setData(resp.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetchConns();
  }, [user, data.page]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-2">Platform Connections</h1>
      
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-300 animate-pulse">Loading connections...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-slate-300">
                <th className="p-4 font-semibold">Patient ID</th>
                <th className="p-4 font-semibold">Consultant ID</th>
                <th className="p-4 font-semibold text-center">Status</th>
                <th className="p-4 font-semibold text-right">Requested</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c._id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="p-4 text-white font-medium text-sm">{typeof c.patient_id === 'object' ? c.patient_id.id : c.patient_id}</td>
                  <td className="p-4 text-slate-300 text-sm">{typeof c.consultant_id === 'object' ? c.consultant_id.id : c.consultant_id}</td>
                  <td className="p-4 text-center mt-2">
                    <span className={`px-3 py-1 bg-white/10 rounded-full text-sm font-semibold capitalize
                      ${c.status === 'active' ? 'text-green-400' : ''}
                      ${c.status === 'pending' ? 'text-amber-400' : ''}
                      ${c.status === 'terminated' ? 'text-slate-400' : ''}
                    `}>
                      {c.status}
                    </span>
                  </td>
                  <td className="p-4 text-right text-slate-400 text-sm">
                    {new Date(c.requested_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-slate-400">No connections exist.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
