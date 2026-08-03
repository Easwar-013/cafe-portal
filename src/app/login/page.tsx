'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Lock, Mail, User, Phone, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleRoleRedirect = (userData: any) => {
    const role = userData?.role?.toUpperCase();

    switch (role) {
      case 'ADMIN':
        router.push('/admin/dashboard');
        break;
      case 'CHEF':
        router.push('/chef/kds');
        break;
      case 'CUSTOMER':
      default:
        router.push('/customer/dashboard');
        break;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegister
      ? { name, email: identifier, phone, password, role: 'CUSTOMER' }
      : { identifier, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        if (isRegister) {
          setSuccessMsg('Account created successfully! Please sign in with your credentials.');
          setIsRegister(false);
          setPassword('');
        } else if (data.token) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));

          document.cookie = `token=${data.token}; path=/; max-age=604800; SameSite=Lax`;
          document.cookie = `user_session=${encodeURIComponent(
            JSON.stringify(data.user)
          )}; path=/; max-age=604800; SameSite=Lax`;

          handleRoleRedirect(data.user);
        }
      } else {
        setError(data.error || `${isRegister ? 'Registration' : 'Login'} failed.`);
      }
    } catch (err) {
      setError('Server error. Please verify database connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = '/api/auth/google';
  };

  if (!mounted) return null;

  return (
    <div
      className="min-h-screen bg-[#faf7f2] flex items-center justify-center p-4 text-[#3d271d] font-sans"
      suppressHydrationWarning
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="bg-white border border-[#e8dfd1] rounded-3xl p-8 max-w-md w-full shadow-xl space-y-6 overflow-hidden"
        suppressHydrationWarning
      >
        {/* Café Header */}
        <div className="text-center space-y-2">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="inline-flex p-3 bg-[#f3e8d8] text-[#8c5628] rounded-2xl mb-1 shadow-inner"
          >
            <Coffee className="w-8 h-8" />
          </motion.div>
          <h1 className="text-2xl font-black text-[#3d271d] tracking-tight">Artisan Café Portal</h1>
          <motion.p
            key={isRegister ? 'reg' : 'login'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="text-xs text-[#8c7462]"
          >
            {isRegister
              ? 'Create a customer account to order & earn loyalty points'
              : 'Welcome back! Sign in to view your dashboard.'}
          </motion.p>
        </div>

        {/* Tab Toggle: Sign In vs Register with smooth layout animation */}
        <div
          className="flex relative bg-[#f3e8d8]/60 p-1.5 rounded-2xl border border-[#e8dfd1]"
          suppressHydrationWarning
        >
          {/* Animated active background pill */}
          <motion.div
            className="absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-md z-0"
            animate={{ left: isRegister ? 'calc(50% + 3px)' : '6px' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />

          <button
            type="button"
            suppressHydrationWarning
            onClick={() => {
              setIsRegister(false);
              setError('');
              setSuccessMsg('');
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-colors relative z-10 cursor-pointer ${
              !isRegister ? 'text-[#3d271d]' : 'text-[#8c7462] hover:text-[#3d271d]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => {
              setIsRegister(true);
              setError('');
              setSuccessMsg('');
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-colors relative z-10 cursor-pointer ${
              isRegister ? 'text-[#3d271d]' : 'text-[#8c7462] hover:text-[#3d271d]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Success Banner */}
        <AnimatePresence>
          {successMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs text-center font-bold flex items-center justify-center gap-2 overflow-hidden"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs text-center font-semibold overflow-hidden"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Google OAuth Button */}
        <motion.button
          whileHover={{ scale: 1.02, backgroundColor: '#f9fafb' }}
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={handleGoogleSignIn}
          className="w-full py-2.5 px-4 bg-white border border-gray-300 rounded-xl text-xs font-bold text-gray-700 transition flex items-center justify-center gap-3 shadow-sm cursor-pointer"
          suppressHydrationWarning
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Continue with Google
        </motion.button>

        <div className="relative flex items-center justify-center my-2">
          <div className="border-t border-gray-200 w-full" />
          <span className="bg-white px-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider absolute">
            Or
          </span>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4" suppressHydrationWarning>
          <AnimatePresence mode="popLayout">
            {isRegister && (
              <motion.div
                initial={{ opacity: 0, y: -10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -10, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <label className="block text-xs font-bold text-[#3d271d] mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={isRegister}
                    className="w-full bg-[#fcfbfa] border border-[#e8dfd1] rounded-xl pl-9 pr-3 py-2 text-sm text-[#3d271d] focus:outline-none focus:border-[#8c5628] transition"
                    placeholder="John Doe"
                    suppressHydrationWarning
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-xs font-bold text-[#3d271d] mb-1">
              {isRegister ? 'Email Address' : 'Email, Phone or Username'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="w-full bg-[#fcfbfa] border border-[#e8dfd1] rounded-xl pl-9 pr-3 py-2 text-sm text-[#3d271d] focus:outline-none focus:border-[#8c5628] transition"
                placeholder={isRegister ? 'johndoe@gmail.com' : 'customer@example.com'}
                suppressHydrationWarning
              />
            </div>
          </div>

          <AnimatePresence mode="popLayout">
            {isRegister && (
              <motion.div
                initial={{ opacity: 0, y: -10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -10, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <label className="block text-xs font-bold text-[#3d271d] mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required={isRegister}
                    className="w-full bg-[#fcfbfa] border border-[#e8dfd1] rounded-xl pl-9 pr-3 py-2 text-sm text-[#3d271d] focus:outline-none focus:border-[#8c5628] transition"
                    placeholder="9874562133"
                    suppressHydrationWarning
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-xs font-bold text-[#3d271d] mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-[#fcfbfa] border border-[#e8dfd1] rounded-xl pl-9 pr-3 py-2 text-sm text-[#3d271d] focus:outline-none focus:border-[#8c5628] transition"
                placeholder="••••••••"
                suppressHydrationWarning
              />
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            type="submit"
            disabled={loading}
            suppressHydrationWarning
            className="w-full py-3 bg-[#8c5628] hover:bg-[#72431d] text-white font-bold rounded-xl text-xs transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <motion.div
                key={isRegister ? 'reg-btn' : 'login-btn'}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2"
              >
                {isRegister ? 'Create Account' : 'Sign In'} <ArrowRight className="w-4 h-4" />
              </motion.div>
            )}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}