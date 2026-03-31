import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { HeartPulse, Stethoscope, Mail, Lock, User, Calendar, Ruler, Weight, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Signup() {
  const [mode, setMode] = useState('patient'); // 'patient' | 'consultant'
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '',
    // Patient fields
    dob: '', gender: 'male', height_cm: '', weight_kg: '',
    // Consultant fields
    specialization: '', license_number: '', bio: ''
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'patient') {
        await api.post('/auth/signup/patient', {
          name: form.name,
          email: form.email,
          password: form.password,
          dob: form.dob,
          gender: form.gender,
          height_cm: parseFloat(form.height_cm),
          weight_kg: parseFloat(form.weight_kg)
        });
        toast.success('Account created! You can now log in.');
        navigate('/login');
      } else {
        await api.post('/auth/signup/consultant', {
          name: form.name,
          email: form.email,
          password: form.password,
          specialization: form.specialization,
          license_number: form.license_number,
          bio: form.bio
        });
        toast.success('Application submitted! Await admin approval.');
        navigate('/login');
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const InputField = ({ icon: Icon, ...props }) => (
    <div className="relative">
      <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input
        {...props}
        onChange={handleChange}
        className="glass-input w-full pl-11 py-3 text-sm"
      />
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-lg p-10 space-y-8">
        {/* Logo */}
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-brand-400 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-brand-500/30">
            <HeartPulse className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create Account</h1>
          <p className="text-slate-400 text-sm mt-1">Join the Smart Health Platform</p>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-white/5 rounded-xl p-1 border border-white/10">
          <button
            onClick={() => setMode('patient')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors ${mode === 'patient' ? 'bg-brand-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
          >
            <HeartPulse className="w-4 h-4" /> Patient
          </button>
          <button
            onClick={() => setMode('consultant')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors ${mode === 'consultant' ? 'bg-indigo-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
          >
            <Stethoscope className="w-4 h-4" /> Consultant
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Common Fields */}
          <InputField icon={User} name="name" placeholder="Full Name" value={form.name} required />
          <InputField icon={Mail} name="email" type="email" placeholder="Email Address" value={form.email} required />
          <InputField icon={Lock} name="password" type="password" placeholder="Password" value={form.password} required />

          {mode === 'patient' ? (
            <>
              <InputField icon={Calendar} name="dob" type="date" placeholder="Date of Birth" value={form.dob} required />
              <div className="relative">
                <select name="gender" value={form.gender} onChange={handleChange} className="glass-input w-full py-3 text-sm">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <InputField icon={Ruler} name="height_cm" type="number" placeholder="Height (cm)" value={form.height_cm} required />
                <InputField icon={Weight} name="weight_kg" type="number" placeholder="Weight (kg)" value={form.weight_kg} required />
              </div>
            </>
          ) : (
            <>
              <InputField icon={Stethoscope} name="specialization" placeholder="Specialization (e.g. Cardiology)" value={form.specialization} required />
              <InputField icon={FileText} name="license_number" placeholder="License Number" value={form.license_number} required />
              <textarea
                name="bio"
                placeholder="Short bio about your practice..."
                value={form.bio}
                onChange={handleChange}
                rows={3}
                className="glass-input w-full py-3 text-sm resize-none"
              />
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="glass-btn-primary w-full py-3 mt-2 disabled:opacity-50"
          >
            {loading ? 'Creating...' : mode === 'patient' ? 'Create Patient Account' : 'Apply as Consultant'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
