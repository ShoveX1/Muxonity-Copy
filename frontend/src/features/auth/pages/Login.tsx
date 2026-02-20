import { useState } from 'react';
import { Mail, Lock, Building, Eye, EyeOff, Loader2 } from 'lucide-react';
import { jwtDecode } from 'jwt-decode';
// Asegúrate de que esta ruta apunte a tu archivo axios creado anteriormente
import { api } from '@/lib/axios';

interface LoginProps {
  onSignIn: () => void;
  onRegister: () => void;
}

export const Login = ({ onSignIn, onRegister }: LoginProps) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = async () => {
    if (isLoading) return;
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Please enter your username and password');
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.post('token/', {
        username: username.trim(),
        password: password,
      });

      // 1. Guardar el token en el localStorage
      const token = response.data.access;
      localStorage.setItem('access', token);
      localStorage.setItem('refresh', response.data.refresh);

      // 2. Leer permisos del token
      const decoded: any = jwtDecode(token);
      console.log("Permisos del token:", decoded);

      // 3. Notificar éxito y dejar que App.tsx maneje la navegación
      onSignIn();
      
    } catch (err: any) {
      if (err.response?.status === 401) {
        // Personalizar el mensaje si la cuenta no está activa
        const detail = err.response?.data?.detail;
        if (detail === "No active account found with the given credentials") {
          setError('Your account is pending activation or is inactive.');
        } else {
          setError('Invalid credentials. Please check your data.');
        }
      } else if (err.code === "ERR_NETWORK") {
        setError('Server connection error.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 selection:bg-slate-200">
      <div className="w-full max-w-[1000px] bg-white rounded-4xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col md:flex-row min-h-[600px]">
        
        {/* Left Section - Branding */}
        <div className="relative hidden md:flex md:w-[45%] bg-slate-900 p-12 flex-col justify-between overflow-hidden">
          {/* Decorative Background Elements */}
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-20">
            <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-slate-700 blur-3xl"></div>
            <div className="absolute top-1/2 -right-32 w-80 h-80 rounded-full bg-slate-800 blur-3xl"></div>
          </div>

          <div className="relative z-10">
            <div className="mb-12">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-2xl shadow-black/40">
                <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center rotate-12">
                  <Building className="w-6 h-6 text-[#00A19A] -rotate-12" />
                </div>
              </div>
              <h1 className="text-4xl font-black text-white mb-4 tracking-tight">Muxonity</h1>
              <div className="h-1 w-12 bg-[#00A19A] rounded-full mb-6"></div>
              <p className="text-slate-300 text-base leading-relaxed max-w-[280px]">
                Smart Monitoring & Implementation System for infrastructure management.
              </p>
            </div>
          </div>

          <div className="relative z-10">
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">
                Active Project Status
              </h3>
              <div className="flex items-center gap-4">
                <div className="flex -space-x-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="w-9 h-9 rounded-full bg-slate-800 border-2 border-slate-900 flex items-center justify-center text-[10px] font-bold text-slate-300">
                      U{i}
                    </div>
                  ))}
                </div>
                <div className="flex flex-col">
                  <span className="text-white text-xs font-bold">+24 updates</span>
                  <span className="text-slate-500 text-[10px]">Active today</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Section - Login Form */}
        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center bg-white">
          <div className="max-w-sm mx-auto w-full">
            <div className="mb-10 text-center md:text-left">
              <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Welcome</h2>
              <p className="text-slate-500 text-sm font-medium">
                Enter your credentials to access your dashboard.
              </p>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleSignIn(); }} className="space-y-5">
              {/* Username Input */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Username</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                    <Mail className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-slate-900 placeholder:text-slate-400 font-medium"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Password</label>
                </div>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-slate-900 placeholder:text-slate-400 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center gap-2 ml-1">
                <input type="checkbox" id="remember" className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900" />
                <label htmlFor="remember" className="text-xs font-bold text-slate-500 cursor-pointer select-none">Remember this device</label>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                  <p className="text-xs text-red-600 font-bold flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                    {error}
                  </p>
                </div>
              )}

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full relative bg-slate-900 text-white font-black py-4 px-6 rounded-2xl transition-all duration-300 shadow-[0_10px_20px_rgba(15,23,42,0.15)] hover:shadow-[0_15px_30px_rgba(15,23,42,0.2)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 overflow-hidden"
              >
                <div className="relative z-10 flex justify-center items-center gap-2">
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span className="uppercase tracking-widest text-xs">Signing in...</span>
                    </>
                  ) : (
                    <span className="uppercase tracking-widest text-xs">Sign In</span>
                  )}
                </div>
                {/* Subtle button shine effect */}
                <div className="absolute top-0 -left-full w-full h-full bg-linear-to-r from-transparent via-white/10 to-transparent group-hover:left-full transition-all duration-1000"></div>
              </button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-slate-400 text-xs font-bold">
                Don't have an account?{' '}
                <button 
                  onClick={onRegister}
                  className="text-slate-900 hover:underline decoration-2 underline-offset-4"
                >
                  Register here
                </button>
              </p>
            </div>

            <p className="mt-10 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              Authorized personnel only
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
