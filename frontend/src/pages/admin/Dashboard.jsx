import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Users, Link2, ActivitySquare, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get(`/admin/${user.id}/dashboard`);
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

  const chartData = [
    { name: 'Total Users', value: stats?.total_users || 0, color: '#3b82f6' },
    { name: 'Connections', value: stats?.active_connections || 0, color: '#22c55e' },
    { name: 'Pending', value: stats?.pending_approvals || 0, color: '#f59e0b' },
  ];

  const StatCard = ({ icon: Icon, label, value, colorClass }) => (
    <div className="glass-panel p-6 flex items-center space-x-4">
      <div className={`p-4 rounded-xl ${colorClass}`}>
        <Icon className="w-8 h-8 text-white" />
      </div>
      <div>
        <p className="text-slate-300 text-sm font-medium">{label}</p>
        <h3 className="text-3xl font-bold text-white">{value}</h3>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight">System Overview</h1>
        <p className="text-slate-400 mt-1">Real-time metrics for the Smart Health platform.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Users} 
          label="Total Registered Users" 
          value={stats?.total_users || 0} 
          colorClass="bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.3)]"
        />
        <StatCard 
          icon={Link2} 
          label="Active Connections" 
          value={stats?.active_connections || 0} 
          colorClass="bg-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.3)]"
        />
        <StatCard 
          icon={AlertCircle} 
          label="Pending Approvals" 
          value={stats?.pending_approvals || 0} 
          colorClass="bg-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
        />
        <StatCard 
          icon={ActivitySquare} 
          label="Recent Vitals" 
          value={stats?.recent_vitals || 0} 
          colorClass="bg-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        <div className="glass-panel p-6">
          <h2 className="text-xl font-bold text-white mb-6">Distribution Summary</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
