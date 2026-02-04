
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { 
  Loader2, 
  Lock, 
  Mail, 
  AlertCircle,
  Leaf,
  ArrowRight,
  UserPlus,
  LogIn,
  ShieldCheck,
  Phone,
  User as UserIcon
} from 'lucide-react';
import { cloudSync } from '../services/cloudService';

interface AuthProps {
  onLogin: (user: User, email: string, password: string, remoteData: any | null) => void;
}

type AuthMode = 'LOGIN' | 'SIGNUP';

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (mode === 'LOGIN') {
        const remoteData = await cloudSync.login(cleanEmail, password);
        if (remoteData?.currentUser) {
          onLogin(remoteData.currentUser, cleanEmail, password, remoteData);
        } else {
          setError("Invalid email or password. Please verify your credentials.");
          setIsLoading(false);
        }
      } else {
        // Signup Validation
        if (password !== confirmPassword) {
          setError("Passwords do not match.");
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          setError("Password must be at least 6 characters.");
          setIsLoading(false);
          return;
        }
        if (!name.trim()) {
          setError("Full name is required.");
          setIsLoading(false);
          return;
        }

        const newUser: User = {
          id: `u-${Date.now()}`,
          name: name.trim(),
          email: cleanEmail,
          phone: phone.trim(),
          photoURL: `https://api.dicebear.com/7.x/initials/svg?seed=${name}`,
          provider: 'email',
          isVerified: true, 
          role: UserRole.AIRBNB_HOST,
          createdAt: new Date().toISOString()
        };

        const success = await cloudSync.createAccount(cleanEmail, password, newUser);
        if (success) {
          // Immediately perform a login handshake to establish the session
          const data = await cloudSync.login(cleanEmail, password);
          if (data) {
            onLogin(newUser, cleanEmail, password, data);
          } else {
            // This case handles rare persistence lag
            onLogin(newUser, cleanEmail, password, null);
          }
        } else {
          setError("This email is already registered. Try signing in instead.");
          setIsLoading(false);
        }
      }
    } catch (err) {
      console.error("Auth Failure:", err);
      setError("Network error: Could not reach the Cloud Vault. Please check your connection.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-inter text-slate-900">
      <div className="max-w-md w-full">
        <div className="text-center mb-10 flex flex-col items-center gap-1">
          <div className="flex items-center justify-center gap-4 mb-2 animate-in slide-in-from-top-4">
             <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-100/50"><Leaf className="w-8 h-8" /></div>
             <span className="text-4xl font-black text-slate-900 tracking-tighter uppercase">HostFlow</span>
          </div>
          <p className="text-[10px] text-emerald-600 font-black uppercase tracking-[0.5em] mt-2">Personal Property Engine</p>
        </div>

        <div className="bg-white border border-slate-100 rounded-[3.5rem] shadow-2xl overflow-hidden min-h-[600px] flex flex-col p-12 relative animate-in zoom-in-95 duration-500">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 to-indigo-500"></div>
          
          <div className="flex-1 flex flex-col justify-center">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">
                {mode === 'LOGIN' ? 'Sign In' : 'Get Started'}
              </h2>
              <p className="text-sm text-slate-500 font-medium mt-2">
                {mode === 'LOGIN' ? 'Access your host dashboard' : 'Create your secure host account'}
              </p>
            </div>

            {error && (
              <div className="mb-8 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 animate-in shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-5">
              {mode === 'SIGNUP' && (
                <>
                  <div className="relative">
                    <UserIcon className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input required type="text" placeholder="Your Full Name" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={name} onChange={e => setName(e.target.value)} />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input required type="tel" placeholder="Contact Number" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={phone} onChange={e => setPhone(e.target.value)} />
                  </div>
                </>
              )}

              <div className="relative">
                <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input required type="email" placeholder="Email Address" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={email} onChange={e => setEmail(e.target.value)} />
              </div>

              <div className="relative">
                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input required type="password" placeholder="Secure Password" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={password} onChange={e => setPassword(e.target.value)} />
              </div>

              {mode === 'SIGNUP' && (
                <div className="relative">
                  <ShieldCheck className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input required type="password" placeholder="Confirm Password" className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 font-bold transition-all" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                </div>
              )}

              <div className="pt-4">
                <button 
                  type="submit" 
                  disabled={isLoading} 
                  className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : mode === 'LOGIN' ? (
                    <>Sign In <ArrowRight className="w-5 h-5" /></>
                  ) : (
                    <>Create Account <UserPlus className="w-5 h-5" /></>
                  )}
                </button>
              </div>

              <div className="text-center pt-6">
                <button 
                  type="button" 
                  onClick={() => {
                    setMode(mode === 'LOGIN' ? 'SIGNUP' : 'LOGIN');
                    setError(null);
                  }} 
                  className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors flex items-center justify-center gap-2 mx-auto"
                >
                  {mode === 'LOGIN' ? (
                    <><UserPlus className="w-3.5 h-3.5" /> New here? register account</>
                  ) : (
                    <><LogIn className="w-3.5 h-3.5" /> Have an account? sign in</>
                  )}
                </button>
              </div>
            </form>
          </div>
          
          <div className="mt-14 flex items-center justify-between text-[9px] text-slate-300 font-black uppercase tracking-[0.3em] border-t border-slate-50 pt-8">
            <span className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5" /> SECURE SYNC</span>
            <span>V30.0 STABLE</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
