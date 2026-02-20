import { useState } from 'react';
import { Mail, Lock, Building, User, Loader2, ArrowLeft, Clock } from 'lucide-react';
import { api } from '@/lib/axios';

interface RegisterProps {
  onBackToLogin: () => void;
  onRegisterSuccess: () => void;
}

export const Register = ({ onBackToLogin }: RegisterProps) => {
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError('');

    // Validaciones básicas
    if (!username.trim() || !firstName.trim() || !lastName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);

    try {
      await api.post('register/', {
        username: username.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password: password,
      });

      setIsSuccess(true);
      // No redirigimos automáticamente para que el usuario pueda leer el mensaje de activación pendiente
    } catch (err: any) {
      if (err.response?.data?.username) {
        setError('Username already exists.');
      } else if (err.response?.data?.email) {
        setError('Email is already registered.');
      } else {
        setError('Error registering user. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-4xl shadow-2xl p-12 text-center animate-in zoom-in duration-300">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-blue-600" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Registration Received!</h2>
          <p className="text-slate-500 font-medium mb-8">
            Your account has been created, but it is currently <span className="text-blue-600 font-bold">pending activation</span>. 
            An administrator will review your request shortly.
          </p>
          <button
            onClick={onBackToLogin}
            className="w-full bg-slate-900 text-white font-black py-4 px-6 rounded-2xl transition-all duration-300 shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] uppercase tracking-widest text-[10px]"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 selection:bg-slate-200">
      <div className="w-full max-w-[1000px] bg-white rounded-4xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col md:flex-row min-h-[700px]">
        
        {/* Left Section - Branding (Igual que Login) */}
        <div className="relative hidden md:flex md:w-[45%] bg-slate-900 p-12 flex-col justify-between overflow-hidden">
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
                Join our intelligent infrastructure management platform.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-auto">
            <button 
              onClick={onBackToLogin}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold text-sm uppercase tracking-widest group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Login
            </button>
          </div>
        </div>

        {/* Right Section - Register Form */}
        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center bg-white">
          <div className="max-w-sm mx-auto w-full">
            <div className="mb-10 text-center md:text-left">
              <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Create Account</h2>
              <p className="text-slate-500 text-sm font-medium">
                Sign up to start managing your projects.
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* First Name */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">First Name</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      placeholder="John"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-sm font-medium"
                    />
                  </div>
                </div>

                {/* Last Name */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Last Name</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      placeholder="Doe"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-sm font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Username */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Username</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="Your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    placeholder="example@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Password</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Confirm Password</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 text-slate-400 group-focus-within:text-slate-900">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 focus:bg-white transition-all duration-200 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                  <p className="text-[11px] text-red-600 font-bold flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                    {error}
                  </p>
                </div>
              )}

              {/* Register Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full relative bg-slate-900 text-white font-black py-4 px-6 rounded-2xl transition-all duration-300 shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-4"
              >
                <div className="relative z-10 flex justify-center items-center gap-2">
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span className="uppercase tracking-widest text-[10px]">Creating account...</span>
                    </>
                  ) : (
                    <span className="uppercase tracking-widest text-[10px]">Register now</span>
                  )}
                </div>
              </button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-slate-400 text-xs font-bold">
                Already have an account?{' '}
                <button 
                  onClick={onBackToLogin}
                  className="text-slate-900 hover:underline decoration-2 underline-offset-4"
                >
                  Sign in here
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
