import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, Inbox, Activity } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get(`/consultant/${user.id}/dashboard`);
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch dashboard stats", error);
      } finally {
        setLoading(false);
      }
    };
    
    if (user?.id) fetchStats();
  }, [user]);

  if (loading) return <div className="text-white animate-pulse">Loading workspace...</div>;

  const chartData = stats?.capacity_history?.map((val, idx) => ({
    name: `Epoch ${idx + 1}`,
    patients: val
  })) || [];

  const StatCard = ({ icon: Icon, label, value, subtext, colorClass }) => (
    <div className="glass-panel p-6 flex flex-col relative overflow-hidden group">
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full blur-2xl opacity-20 ${colorClass.bg} group-hover:opacity-40 transition-opacity`}></div>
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
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Consultant Workspace</h1>
        <p className="text-slate-400 mt-1">Manage your active pipeline and track capacity progression automatically.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          icon={Users} label="Active Patients" value={stats?.active_patients} subtext={`/ ${stats?.max_capacity} Limit`}
          colorClass={{ bg: 'bg-indigo-500', iconBg: 'bg-indigo-500/20', iconText: 'text-indigo-400' }}
        />
        <StatCard 
          icon={Inbox} label="Pending Requests" value={stats?.pending_requests} subtext="Awaiting Action"
          colorClass={{ bg: 'bg-amber-500', iconBg: 'bg-amber-500/20', iconText: 'text-amber-400' }}
        />
        <StatCard 
          icon={Activity} label="System Status" value={"Stable"} subtext="Live Tracking"
          colorClass={{ bg: 'bg-emerald-500', iconBg: 'bg-emerald-500/20', iconText: 'text-emerald-400' }}
        />
      </div>

      <div className="mt-8">
        <div className="glass-panel p-8 pb-10">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white border-l-4 border-indigo-500 pl-3">Capacity Growth Timeline</h2>
            <p className="text-sm text-slate-400 mt-2">Visualization mapping your patient volumes over system intervals</p>
          </div>
          
          <div className="h-[350px] w-full mt-6">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={chartData} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
                 <defs>
                   <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                 <XAxis dataKey="name" stroke="#94a3b8" tickLine={false} axisLine={false} />
                 <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} domain={[0, 15]} />
                 <Tooltip 
                   contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white' }}
                 />
                 <Area 
                    type="monotone" 
                    dataKey="patients" 
                    stroke="#818cf8" 
                    fillOpacity={1} 
                    fill="url(#colorPatients)" 
                    strokeWidth={3}
                 />
               </AreaChart>
             </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
