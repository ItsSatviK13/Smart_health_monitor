import { useEffect, useState } from 'react';
import { ShieldCheck, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export default function Users() {
  const { user } = useAuthStore();
  const [data, setData] = useState({ items: [], total: 0, page: 1, limit: 15 });
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const resp = await api.get(`/admin/${user.id}/users?page=${data.page}`);
      setData(resp.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchUsers();
  }, [user, data.page]);

  const toggleStatus = async (userId) => {
    try {
      await api.patch(`/admin/${user.id}/users/${userId}/toggle-status`);
      fetchUsers(); // Refresh silently
    } catch (e) {
      alert("Failed to toggle user status.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-2">User Directory</h1>
      
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-300 animate-pulse">Loading directory...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-slate-300">
                <th className="p-4 font-semibold">Email</th>
                <th className="p-4 font-semibold">Role</th>
                <th className="p-4 font-semibold text-center">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u._id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="p-4 text-white font-medium">{u.email}</td>
                  <td className="p-4">
                    <span className="px-3 py-1 bg-white/10 text-brand-200 rounded-full text-sm uppercase tracking-wider font-semibold">
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4 text-center flex justify-center mt-2">
                    {u.is_active ? 
                      <CheckCircle2 className="w-5 h-5 text-green-400" /> : 
                      <XCircle className="w-5 h-5 text-red-400" />
                    }
                  </td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => toggleStatus(u._id)}
                      className="px-4 py-2 text-sm font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all mr-2"
                    >
                      Toggle Status
                    </button>
                  </td>
                </tr>
              ))}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-slate-400">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
