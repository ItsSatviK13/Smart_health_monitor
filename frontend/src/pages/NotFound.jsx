import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Home, AlertCircle } from 'lucide-react';

export default function NotFound() {
  const { user } = useAuthStore();
  const dashboardPath = user ? `/${user.role}/dashboard` : '/login';

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-panel p-16 text-center max-w-md space-y-6">
        <div className="w-20 h-20 mx-auto bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-red-400" />
        </div>
        <h1 className="text-6xl font-black text-white">404</h1>
        <p className="text-slate-400 text-lg">This page doesn't exist or you don't have access.</p>
        <Link
          to={dashboardPath}
          className="glass-btn-primary inline-flex items-center gap-2 px-6 py-3"
        >
          <Home className="w-4 h-4" /> Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
