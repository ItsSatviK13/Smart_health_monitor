import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, FileSignature, Link2, LogOut, FileText } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function AdminLayout() {
  const { logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const navItems = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/users', icon: Users, label: 'Manage Users' },
    { to: '/admin/signup-requests', icon: FileSignature, label: 'Approvals' },
    { to: '/admin/connections', icon: Link2, label: 'Connections' },
    { to: '/admin/rag-documents', icon: FileText, label: 'RAG Documents' },
  ];

  return (
    <div className="flex h-screen bg-transparent overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 glass-panel m-4 flex flex-col pt-8 pb-4">
        <div className="px-6 mb-8">
          <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-400 to-blue-400">
            Smart Health
          </h2>
          <p className="text-xs text-brand-200 mt-1 uppercase tracking-wider">Admin Portal</p>
        </div>
        
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' 
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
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
        <div className="glass-panel min-h-full p-8 border border-white/10 relative">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
