import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { CalendarDays, ArrowLeft, BarChart2, List } from 'lucide-react';

export default function PatientDetail() {
  const { id } = useParams(); // this is the patient_id
  const { user } = useAuthStore();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'table'

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        const resp = await api.get(`/consultant/${user.id}/patients/${id}/vitals`);
        setLogs(resp.data);
      } catch (e) {
        console.error(e);
        alert("Unauthorized or target patient has severed the connection.");
      } finally {
        setLoading(false);
      }
    };
    if (user?.id && id) fetchPatientData();
  }, [user, id]);

  const chartData = [...logs].reverse().map((log, idx) => ({
    name: new Date(log.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    hr: log.heart_rate,
    temp: log.temperature
  }));

  if (loading) return <div className="text-white animate-pulse">Blinking secure data stream...</div>;

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
           <Link to="/consultant/patients" className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-white/5">
              <ArrowLeft className="w-5 h-5 text-slate-300"/>
           </Link>
           <div>
             <h1 className="text-3xl font-bold text-white mb-1">Patient Tracking Data</h1>
             <p className="text-slate-400 text-sm">Real-time analytical extracts mapping specific vitals securely.</p>
           </div>
        </div>

        <div className="flex bg-white/5 rounded-xl p-1 border border-white/10">
           <button 
             onClick={() => setViewMode('chart')}
             className={`flex items-center px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${viewMode === 'chart' ? 'bg-indigo-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
           >
             <BarChart2 className="w-4 h-4 mr-2"/> Chart Flow
           </button>
           <button 
             onClick={() => setViewMode('table')}
             className={`flex items-center px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${viewMode === 'table' ? 'bg-indigo-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
           >
             <List className="w-4 h-4 mr-2"/> Table Grid
           </button>
        </div>
      </div>

      {logs.length === 0 ? (
         <div className="glass-panel text-slate-400 p-16 text-center border-dashed">
            This patient has not logged any vital metrics yet.
         </div>
      ) : (
         <div className="glass-panel mt-8 p-8 overflow-hidden">
            {viewMode === 'chart' ? (
              <div className="h-[500px] w-full mt-4">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                     <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                     <XAxis dataKey="name" stroke="#94a3b8" tickLine={false} axisLine={false} />
                     <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} domain={['dataMin - 10', 'dataMax + 10']} />
                     <Tooltip 
                       contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white' }}
                     />
                     <Line 
                       type="monotone" 
                       dataKey="hr" 
                       name="Heart Rate"
                       stroke="#22c55e" 
                       strokeWidth={4} 
                       dot={{ fill: '#0f172a', stroke: '#22c55e', strokeWidth: 3, r: 6 }} 
                       activeDot={{ r: 8, strokeWidth: 0, fill: '#4ade80' }}
                     />
                     <Line 
                       type="monotone" 
                       dataKey="temp" 
                       name="Temperature (°C)"
                       stroke="#ef4444" 
                       strokeWidth={4} 
                       dot={{ fill: '#0f172a', stroke: '#ef4444', strokeWidth: 3, r: 4 }} 
                     />
                   </LineChart>
                 </ResponsiveContainer>
              </div>
            ) : (
              <div className="-mx-8 -my-8 pt-4">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-slate-300 uppercase tracking-wider text-xs font-semibold">
                      <th className="p-4 pl-8">Date & Time</th>
                      <th className="p-4 text-green-400">Heart Rate</th>
                      <th className="p-4 text-red-400">Temperature</th>
                      <th className="p-4 pr-8 text-slate-400">Captured Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr key={log.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="p-4 pl-8 text-slate-300 font-medium">
                          {new Date(log.recorded_at).toLocaleString()}
                        </td>
                        <td className="p-4 text-white font-bold text-lg">
                          {log.heart_rate} <span className="text-xs text-slate-500 font-normal">bpm</span>
                        </td>
                        <td className="p-4 text-white font-bold text-lg">
                           {log.temperature} <span className="text-xs text-slate-500 font-normal">°C</span>
                        </td>
                        <td className="p-4 pr-8 text-slate-400 text-sm italic">
                          "{log.notes || "No notes logged."}"
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
         </div>
      )}
    </div>
  );
}
