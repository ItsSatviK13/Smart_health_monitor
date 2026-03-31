import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Stethoscope, Activity, Plus } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export default function Vitals() {
  const { user } = useAuthStore();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchLogs = async () => {
    try {
      const resp = await api.get(`/patient/${user.id}/vitals`);
      setLogs(resp.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchLogs();
  }, [user]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        heart_rate: parseInt(data.heart_rate),
        temperature: parseFloat(data.temperature),
        notes: data.notes
      };
      await api.post(`/patient/${user.id}/vitals`, payload);
      reset();
      setIsAdding(false);
      fetchLogs(); // refresh table
    } catch (e) {
      alert("Failed to save vitals.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Vitals Log</h1>
          <p className="text-slate-400">Track and manage your daily health metrics natively.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="glass-btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5"/>
          <span>{isAdding ? "Cancel" : "Add New Log"}</span>
        </button>
      </div>
      
      {isAdding && (
        <div className="glass-panel p-6 mb-8 animate-in slide-in-from-top-4 duration-300">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="text-sm font-semibold text-brand-300 uppercase tracking-widest pl-2 mb-1 block">Heart Rate (BPM)</label>
                <input 
                  type="number" 
                  step="1"
                  className="glass-input text-xl py-4"
                  placeholder="e.g. 75"
                  {...register('heart_rate', { required: true, min: 30, max: 250 })} 
                />
              </div>
              
              <div>
                <label className="text-sm font-semibold text-brand-300 uppercase tracking-widest pl-2 mb-1 block">Temperature (°C)</label>
                <input 
                  type="number" 
                  step="0.1"
                  className="glass-input text-xl py-4"
                  placeholder="e.g. 37.0"
                  {...register('temperature', { required: true, min: 30, max: 45 })} 
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-brand-300 uppercase tracking-widest pl-2 mb-1 block">Quick Notes (Optional)</label>
                <input 
                  type="text" 
                  className="glass-input py-4 mt-1"
                  placeholder="e.g. Feeling dizzy after run"
                  {...register('notes')} 
                />
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button type="submit" className="glass-btn-primary px-8">Save Record</button>
            </div>
          </form>
        </div>
      )}

      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-300 animate-pulse">Loading history...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-slate-300 uppercase tracking-wider text-xs font-semibold">
                <th className="p-4 pl-6">Date Recorded</th>
                <th className="p-4">Heart Rate</th>
                <th className="p-4">Temperature</th>
                <th className="p-4 pr-6">Notes</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                  <td className="p-4 pl-6 text-slate-300 text-sm">
                    {new Date(log.recorded_at).toLocaleString()}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                       <Activity className="w-4 h-4 text-red-400 opacity-70 group-hover:opacity-100" />
                       <span className="text-white font-bold">{log.heart_rate} <span className="text-slate-500 font-normal text-sm">bpm</span></span>
                    </div>
                  </td>
                  <td className="p-4">
                     <span className="text-white font-bold">{log.temperature} <span className="text-slate-500 font-normal text-sm">°C</span></span>
                  </td>
                  <td className="p-4 pr-6 text-slate-400 text-sm">
                    {log.notes || "-"}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-slate-400">No vitals logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
