import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Activity } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState(null);
  
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const onSubmit = async (data) => {
    setLoading(true);
    setLoginError(null);
    
    try {
      const formData = new URLSearchParams();
      formData.append('username', data.email); // OAuth2 expects 'username' instead of 'email'
      formData.append('password', data.password);
      
      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      
      const { access_token, refresh_token, user } = response.data;
      setAuth(user, access_token, refresh_token);
      toast.success(`Welcome back, ${user.role}!`);
      
      // Navigate to respective dashboard
      if (user.role === 'admin') navigate('/admin/dashboard');
      else if (user.role === 'patient') navigate('/patient/dashboard');
      else navigate('/consultant/dashboard');
      
    } catch (err) {
      setLoginError(err.response?.data?.detail || "Incorrect email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="glass-panel w-full max-w-md p-8 relative overflow-hidden">
        {/* Decorative blur elements for apple effect */}
        <div className="absolute top-[-50px] right-[-50px] w-32 h-32 bg-brand-500 rounded-full blur-[80px] opacity-40"></div>
        <div className="absolute bottom-[-50px] left-[-50px] w-40 h-40 bg-blue-500 rounded-full blur-[80px] opacity-20"></div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="bg-white/10 p-4 rounded-2xl mb-6 shadow-lg border border-white/20">
            <Activity className="w-10 h-10 text-brand-500" />
          </div>
          
          <h2 className="text-3xl font-bold text-white mb-2">Welcome Back</h2>
          <p className="text-slate-300 font-medium mb-4">Sign in to your health portal</p>
          
          {loginError && (
             <div className="w-full bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-xl mb-6 text-sm">
                {loginError}
             </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-5">
            <div>
              <input 
                type="email" 
                placeholder="Email Address"
                className="glass-input"
                {...register('email', { required: 'Email is required' })} 
              />
              {errors.email && <span className="text-red-400 text-sm mt-1 ml-2">{errors.email.message}</span>}
            </div>

            <div>
              <input 
                type="password" 
                placeholder="Password"
                className="glass-input"
                {...register('password', { required: 'Password is required' })} 
              />
              {errors.password && <span className="text-red-400 text-sm mt-1 ml-2">{errors.password.message}</span>}
            </div>

            <button type="submit" disabled={loading} className="w-full glass-btn-primary mt-4">
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-slate-300 text-sm">
            Don't have an account?{' '}
            <Link to="/signup" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
