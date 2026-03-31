import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { HeartPulse, FileText, UserSquare, Activity, Wifi } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { useVitalsSocket } from '../../hooks/useVitalsSocket';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { latestVitals, connected: wsConnected } = useVitalsSocket(user?.id);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get(`/patient/${user.id}/dashboard`);
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch dashboard stats", error);
      } finally {
        setLoading(false);
      }
    };
    
    if (user?.id) fetchStats();
  }, [user]);

  if (loading) return <div className="text-white animate-pulse">Loading dashboard...</div>;

  const chartData = stats?.recent_trend?.map((hr, idx) => ({
    name: `Log ${idx + 1}`,
    hr: hr
  })) || [];

  const StatCard = ({ icon: Icon, label, value, subtext, colorClass }) => (
    <div className="glass-panel p-6 flex flex-col relative overflow-hidden">
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full blur-2xl opacity-20 ${colorClass.bg}`}></div>
      <div className="flex items-center space-x-4 mb-4">
        <div className={`p-3 rounded-xl ${colorClass.iconBg}`}>
          <Icon className={`w-6 h-6 ${colorClass.iconText}`} />
        </div>
        <p className="text-slate-300 font-medium">{label}</p>
      </div>
      <div className="flex items-end justify-between mt-auto">
        <h3 className="text-4xl font-bold text-white">{value}</h3>
        {subtext && <span className="text-slate-400 text-sm mb-1">{subtext}</span>}
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Health Summary</h1>
          <p className="text-slate-400 mt-1">Daily metrics tracking mapped directly to your active profile.</p>
        </div>
        {wsConnected && (
          <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 rounded-full animate-pulse">
            <Wifi className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Live</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard 
          icon={Activity} label="Body Mass Index" value={stats?.bmi} subtext="kg/m²"
          colorClass={{ bg: 'bg-blue-500', iconBg: 'bg-blue-500/20', iconText: 'text-blue-400' }}
        />
        <StatCard 
          icon={HeartPulse} label="Heart Rate" value={latestVitals?.heart_rate || stats?.avg_heart_rate} subtext="BPM"
          colorClass={{ bg: 'bg-red-500', iconBg: 'bg-red-500/20', iconText: 'text-red-400' }}
        />
        <StatCard 
          icon={FileText} label="Total Vitals Logged" value={stats?.total_logs} subtext="Records"
          colorClass={{ bg: 'bg-green-500', iconBg: 'bg-green-500/20', iconText: 'text-green-400' }}
        />
        <StatCard 
          icon={UserSquare} label="Active Consultants" value={stats?.active_consultants}
          colorClass={{ bg: 'bg-purple-500', iconBg: 'bg-purple-500/20', iconText: 'text-purple-400' }}
        />
      </div>

      <div className="mt-8">
        <div className="glass-panel p-8 pb-10">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white">Recent Heart Rate Trend</h2>
            <p className="text-sm text-slate-400">Your latest recorded beats per minute across recent logs</p>
          </div>
          
          {chartData.length > 0 ? (
            <div className="h-[350px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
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
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-20 text-center text-slate-400 border border-dashed border-white/20 rounded-xl">
              No vitals logged recently. Head to the Vitals Log to start tracking.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
