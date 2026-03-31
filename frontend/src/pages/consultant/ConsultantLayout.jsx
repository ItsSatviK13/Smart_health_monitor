import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Inbox, LogOut, Stethoscope, MessageCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function ConsultantLayout() {
  const { logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const navItems = [
    { to: '/consultant/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/consultant/requests', icon: Inbox, label: 'Incoming Requests' },
    { to: '/consultant/patients', icon: Users, label: 'My Patients' },
    { to: '/consultant/chat', icon: MessageCircle, label: 'Chat' },
  ];

  return (
    <div className="flex h-screen bg-transparent overflow-hidden animate-in slide-in-from-left duration-300">
      {/* Sidebar */}
      <aside className="w-64 glass-panel m-4 flex flex-col pt-8 pb-4">
        <div className="px-6 mb-8 mt-2 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center shadow-lg">
             <Stethoscope className="w-6 h-6 text-white"/>
          </div>
          <div>
             <h2 className="text-xl font-bold text-white">Smart Health</h2>
             <p className="text-xs text-indigo-300 mt-1 uppercase tracking-wider">Consultant Portal</p>
          </div>
        </div>
        
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-semibold shadow-inner' 
                  : 'text-slate-300 hover:bg-white/5 hover:text-white font-medium'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-4 mt-auto">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all font-medium"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8 pl-4">
        <div className="glass-panel min-h-full p-8 relative">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
