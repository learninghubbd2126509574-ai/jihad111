import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Shield,
  UserPlus,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
  X,
  UserCircle,
  Smartphone,
  Save,
  Briefcase,
  ChevronRight,
  CheckCircle2,
  Copy,
  Clock,
  Fingerprint,
} from 'lucide-react';
import { PhoneKeypad, PasswordKeyboard } from './VirtualAuthKeypad';
import { BiometricBinding, getBiometricBinding } from '../utils/biometricAuth';

interface AuthContainerProps {
  customLogo?: string;
  onLogin: (w: string, p: string) => Promise<boolean>;
  onRegister: (d: {
    fullName: string;
    whatsapp: string;
    position: string;
    password: string;
    vacancy?: string;
    teamLeader?: string;
  }) => Promise<boolean>;
  onAdminLogin: (pass: string) => Promise<boolean> | Promise<void> | void;
  onBiometricLogin?: (role: 'user' | 'admin') => Promise<boolean>;
  showMsg?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  availableTeamLeaders?: string[];
}

export const AuthContainer: React.FC<AuthContainerProps> = ({
  customLogo,
  onLogin,
  onRegister,
  onAdminLogin,
  onBiometricLogin,
  showMsg,
}) => {
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const [mode, setMode] = useState<'login' | 'admin' | 'register'>('login');

  useEffect(() => {
    const video = bgVideoRef.current;
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }, []);
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [vacancy, setVacancy] = useState<string>('Team Leader');
  const [showPass, setShowPass] = useState(false);
  const [showInvoicePass, setShowInvoicePass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authenticatingRole, setAuthenticatingRole] = useState<'user' | 'admin' | 'biometric' | null>(null);
  const [activeKeypad, setActiveKeypad] = useState<'phone' | 'password' | 'admin' | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [userBioBinding, setUserBioBinding] = useState<BiometricBinding | null>(() =>
    getBiometricBinding('user')
  );
  const [adminBioBinding, setAdminBioBinding] = useState<BiometricBinding | null>(() =>
    getBiometricBinding('admin')
  );

  const [registrationInvoice, setRegistrationInvoice] = useState<{
    fullName: string;
    whatsapp: string;
    vacancy: string;
    password: string;
    date: string;
    invoiceNo: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem('unity_last_registration_invoice');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [savedAccounts, setSavedAccounts] = useState<{ whatsapp: string; password: string }[]>(() => {
    try {
      const data = localStorage.getItem('unity_saved_accounts');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  });

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (showMsg) showMsg(msg, type);
  };

  const handleBiometricClick = async (role: 'user' | 'admin') => {
    if (!onBiometricLogin || biometricLoading) return;
    setBiometricLoading(true);
    setAuthenticatingRole('biometric');
    try {
      const ok = await onBiometricLogin(role);
      if (!ok) {
        setAuthenticatingRole(null);
      }
    } catch {
      setAuthenticatingRole(null);
    } finally {
      setUserBioBinding(getBiometricBinding('user'));
      setAdminBioBinding(getBiometricBinding('admin'));
      setBiometricLoading(false);
    }
  };

  const handleSaveAccount = () => {
    if (!whatsapp || whatsapp.length < 10) {
      notify('Please enter a valid phone number.', 'error');
      return;
    }
    if (!password) {
      notify('Please enter your password.', 'error');
      return;
    }

    const exists = savedAccounts.some((acc) => acc.whatsapp === whatsapp);
    const updated = exists
      ? savedAccounts.map((acc) => (acc.whatsapp === whatsapp ? { whatsapp, password } : acc))
      : [...savedAccounts, { whatsapp, password }];

    setSavedAccounts(updated);
    localStorage.setItem('unity_saved_accounts', JSON.stringify(updated));
    notify('Account credentials saved successfully!', 'success');
  };

  const handleDeleteSavedAccount = (w: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedAccounts.filter((acc) => acc.whatsapp !== w);
    setSavedAccounts(updated);
    localStorage.setItem('unity_saved_accounts', JSON.stringify(updated));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        setActiveKeypad(null);
        setAuthenticatingRole('user');
        await new Promise((resolve) => setTimeout(resolve, 450));
        const success = await onLogin(whatsapp, password);
        if (success) {
          setShowInvoiceModal(false);
          setRegistrationInvoice(null);
          try {
            localStorage.removeItem('unity_last_registration_invoice');
          } catch {}
          if (rememberMe) {
            setSavedAccounts((prev) => {
              const exists = prev.some((acc) => acc.whatsapp === whatsapp);
              const updated = exists
                ? prev.map((acc) => (acc.whatsapp === whatsapp ? { whatsapp, password } : acc))
                : [...prev, { whatsapp, password }];
              localStorage.setItem('unity_saved_accounts', JSON.stringify(updated));
              return updated;
            });
          }
        } else {
          setAuthenticatingRole(null);
        }
      } else if (mode === 'register') {
        const cleanName = fullName.trim();
        const cleanWa = whatsapp.trim().replace(/\s+/g, '');
        const cleanPass = password.trim();

        if (!cleanName) {
          notify('Please enter your full name.', 'error');
          return;
        }
        if (!cleanWa) {
          notify('Please enter your phone number.', 'error');
          setActiveKeypad('phone');
          return;
        }
        if (cleanWa.length < 10) {
          notify('Please enter a valid phone number (at least 10 digits).', 'error');
          setActiveKeypad('phone');
          return;
        }
        if (!cleanPass) {
          notify('Please enter your password.', 'error');
          setActiveKeypad('password');
          return;
        }

        const resolvedVacancy = vacancy.trim() || 'Team Leader';
        const now = new Date();
        const formattedDate = `${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        const invoiceNo = `UE-REG-${cleanWa.slice(-4) || Math.floor(1000 + Math.random() * 9000)}`;

        const invoice = {
          fullName: cleanName,
          whatsapp: cleanWa,
          vacancy: resolvedVacancy,
          password: cleanPass,
          date: formattedDate,
          invoiceNo,
        };

        // Immediately show the registration invoice modal upon registration submission
        setRegistrationInvoice(invoice);
        setShowInvoiceModal(true);
        try {
          localStorage.setItem('unity_last_registration_invoice', JSON.stringify(invoice));
        } catch {}

        await onRegister({
          fullName: cleanName,
          whatsapp: cleanWa,
          position: resolvedVacancy,
          vacancy: resolvedVacancy,
          password: cleanPass,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07162E] text-white flex flex-col items-center justify-center px-4 pt-6 pb-14 sm:p-6 font-sans">
      {/* Instant Poster Backdrop (Zero Blank Flash While Buffering) */}
      <img
        src="/assets/login-bg-poster.jpg"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 z-0 w-full h-full object-cover object-center md:object-[center_35%] pointer-events-none select-none"
      />

      {/* Continuous Looping Background Video (Faststart Web-Optimized 2.9MB MP4) */}
      <video
        ref={bgVideoRef}
        src="/assets/login-bg.mp4"
        poster="/assets/login-bg-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={(e) => {
          const v = e.currentTarget;
          v.muted = true;
          if (v.paused) v.play().catch(() => {});
        }}
        aria-hidden="true"
        className="fixed inset-0 z-0 w-full h-full object-cover object-center md:object-[center_35%] pointer-events-none select-none"
      />

      {/* Subtle Bottom-Weighted Scrim (Keeps Top/Middle Video Sharp & Vivid) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-gradient-to-b from-transparent via-slate-950/15 to-slate-950/65 pointer-events-none"
      />

      {/* Compact Transparent Wrapper — Blur Applied ONLY to Individual Controls */}
      <div className="relative z-10 w-full max-w-[344px] space-y-3 animate-fade-in">
        {/* Compact Brand Header (No Blur Box, Seamless Circular Logo) */}
        <div className="flex flex-col items-center text-center mb-1">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center overflow-hidden mb-2 ring-1 ring-white/40 shadow-[0_6px_20px_rgba(2,6,23,0.45)] ${
              customLogo ? 'bg-transparent' : 'bg-[#0B4F9C] text-white'
            }`}
          >
            {customLogo ? (
              <img
                src={customLogo}
                alt="Unity Earning"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.08]"
              />
            ) : (
              <span className="font-extrabold text-base tracking-tight">UE</span>
            )}
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Unity <span className="text-sky-300">Earning</span>
          </h1>
          <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-white/90 mt-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
            E-Learning Performance Portal
          </p>
        </div>

        {/* Mode Switcher (Smoky Dark Frosted Blurred Control Bar) */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950/48 backdrop-blur-xl backdrop-saturate-150 border border-white/28 rounded-xl p-1 shadow-[0_8px_24px_rgba(2,6,23,0.34),inset_0_1px_0_rgba(255,255,255,0.16)]">
          {[
            { id: 'login', icon: <User size={12} />, label: 'User Login' },
            { id: 'admin', icon: <Shield size={12} />, label: 'Admin' },
            { id: 'register', icon: <UserPlus size={12} />, label: 'Register' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as 'login' | 'admin' | 'register');
                setActiveKeypad(null);
              }}
              className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                mode === tab.id
                  ? 'bg-white text-[#0B4F9C] shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="shrink-0">{tab.icon}</span>
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          ))}
        </div>

        {mode === 'admin' ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setActiveKeypad(null);
              setLoading(true);
              setAuthenticatingRole('admin');
              try {
                await new Promise((resolve) => setTimeout(resolve, 450));
                const ok = await onAdminLogin(password);
                if (ok === false) {
                  setAuthenticatingRole(null);
                }
              } catch {
                setAuthenticatingRole(null);
              } finally {
                setLoading(false);
              }
            }}
            className="space-y-2.5"
          >
            <div className="flex items-center gap-2 bg-slate-950/48 backdrop-blur-xl backdrop-saturate-150 border border-sky-300/35 rounded-xl py-2 px-3 text-sky-100 shadow-[0_6px_18px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Shield size={14} strokeWidth={1.75} className="shrink-0 text-sky-300" />
              <span className="text-[11px] font-semibold">Admin Authorized Access (Admin Key)</span>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                <Lock size={11} className="text-sky-300" />
                Access Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/75 z-10 pointer-events-none" size={15} />
                <input
                  required
                  readOnly
                  type={showPass ? 'text' : 'password'}
                  inputMode="none"
                  autoComplete="off"
                  placeholder="Enter admin password..."
                  value={password}
                  onFocus={(e) => {
                    e.target.blur();
                    setActiveKeypad('admin');
                  }}
                  onClick={() => setActiveKeypad('admin')}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950/48 hover:bg-slate-950/58 focus:bg-slate-950/64 backdrop-blur-xl backdrop-saturate-150 border border-white/28 focus:border-sky-300/85 focus:ring-2 focus:ring-sky-400/25 rounded-xl py-2 pl-9 pr-9 text-[13px] font-mono text-white placeholder-white/65 outline-none shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all cursor-pointer select-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/75 hover:text-white p-1 cursor-pointer z-10"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="submit"
                disabled={loading || biometricLoading}
                className="flex-1 h-[42px] bg-[#0B4F9C]/85 hover:bg-[#0D5BB5]/95 backdrop-blur-md text-white font-bold text-[13px] rounded-xl border border-white/30 shadow-[0_8px_24px_rgba(11,79,156,0.45)] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? 'Verifying...' : 'Sign In as Admin'}</span>
                {!loading && <ArrowRight size={15} />}
              </button>
              <button
                type="button"
                disabled={loading || biometricLoading}
                onClick={() => handleBiometricClick('admin')}
                aria-label="Admin Fingerprint Login"
                title="ফিঙ্গারপ্রিন্ট দিয়ে অ্যাডমিন লগইন করুন"
                className={`w-11 h-[42px] shrink-0 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 backdrop-blur-xl backdrop-saturate-150 shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] ${
                  adminBioBinding?.enabled
                    ? 'bg-sky-500/35 border-sky-300/65 text-white hover:bg-sky-500/45'
                    : 'bg-slate-950/48 border-white/28 text-white/90 hover:bg-slate-950/60 hover:border-sky-300/60'
                }`}
              >
                <Fingerprint size={20} strokeWidth={1.85} />
              </button>
            </div>

            {adminBioBinding?.enabled && (
              <button
                type="button"
                disabled={loading || biometricLoading}
                onClick={() => handleBiometricClick('admin')}
                className="w-full py-2 px-3 rounded-xl bg-slate-950/48 hover:bg-slate-950/60 backdrop-blur-xl backdrop-saturate-150 border border-white/28 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
              >
                <Fingerprint size={13} className="text-sky-300" />
                <span>{biometricLoading ? 'যাচাই করা হচ্ছে...' : 'অ্যাডমিন ফিঙ্গারপ্রিন্ট লগইন করুন'}</span>
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            {mode === 'login' && savedAccounts.length > 0 && (
              <div className="bg-slate-950/48 backdrop-blur-xl backdrop-saturate-150 border border-white/28 rounded-xl p-2 shadow-[0_6px_18px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)]">
                <div className="flex items-center justify-between mb-1 px-0.5">
                  <span className="text-[10px] font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1">
                    <KeyRound size={10} className="text-sky-300" />
                    Saved Accounts
                  </span>
                  <span className="text-[10px] text-white/75">Tap to fill</span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
                  {savedAccounts.map((acc, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setWhatsapp(acc.whatsapp);
                        setPassword(acc.password);
                      }}
                      className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold text-white shrink-0 transition-colors"
                    >
                      <span className="font-mono tabular-nums">{acc.whatsapp}</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSavedAccount(acc.whatsapp, e)}
                        className="text-white/75 hover:text-rose-300 p-0.5 cursor-pointer"
                        title="Remove"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === 'login' && registrationInvoice && (
              <div
                onClick={() => setShowInvoiceModal(true)}
                className="bg-slate-950/50 backdrop-blur-xl backdrop-saturate-150 border border-amber-300/50 hover:bg-slate-950/60 transition-colors rounded-xl p-2.5 cursor-pointer flex items-center justify-between gap-2 shadow-[0_6px_18px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Clock size={13} className="text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-amber-100 truncate">
                      Registration Pending Admin Approval
                    </p>
                    <p className="text-[10px] text-amber-200/90">Tap to view your invoice slip</p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold text-[#B45309] bg-white/95 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                  Invoice
                </span>
              </div>
            )}

            {/* Field 1: Full Name (Register mode only) */}
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                  <UserCircle size={11} className="text-sky-300" />
                  Full Name
                </label>
                <div className="relative">
                  <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 text-white/75 z-10 pointer-events-none" size={15} />
                  <input
                    required
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-950/48 hover:bg-slate-950/58 focus:bg-slate-950/64 backdrop-blur-xl backdrop-saturate-150 border border-white/28 focus:border-sky-300/85 focus:ring-2 focus:ring-sky-400/25 rounded-xl py-2 pl-9 pr-3.5 text-[13px] text-white placeholder-white/65 outline-none shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all"
                  />
                </div>
              </div>
            )}

            {/* Field 2: Phone Number */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                  <Smartphone size={11} className="text-sky-300" />
                  Phone Number
                </label>
                {mode === 'login' && whatsapp.length >= 1 && password.length >= 1 && (
                  <button
                    type="button"
                    onClick={handleSaveAccount}
                    className="text-[10px] bg-slate-950/45 hover:bg-slate-950/60 backdrop-blur-md text-emerald-200 border border-emerald-300/45 font-bold px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Save size={10} />
                    Save
                  </button>
                )}
              </div>
              <div className="relative">
                <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 text-white/75 z-10 pointer-events-none" size={15} />
                <input
                  required
                  readOnly
                  type="tel"
                  inputMode="none"
                  autoComplete="off"
                  placeholder="017XXXXXXXX"
                  value={whatsapp}
                  onFocus={(e) => {
                    e.target.blur();
                    setActiveKeypad('phone');
                  }}
                  onClick={() => setActiveKeypad('phone')}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full bg-slate-950/48 hover:bg-slate-950/58 focus:bg-slate-950/64 backdrop-blur-xl backdrop-saturate-150 border border-white/28 focus:border-sky-300/85 focus:ring-2 focus:ring-sky-400/25 rounded-xl py-2 pl-9 pr-3.5 text-[13px] font-mono tabular-nums text-white placeholder-white/65 outline-none shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all cursor-pointer select-none"
                />
              </div>
            </div>

            {/* Field 3: Vacancy (Register mode only) */}
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                  <Briefcase size={11} className="text-emerald-300" />
                  Vacancy
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-white/75 z-10 pointer-events-none" size={15} />
                  <select
                    value={vacancy}
                    onChange={(e) => setVacancy(e.target.value)}
                    className="w-full bg-slate-950/48 hover:bg-slate-950/58 focus:bg-slate-950/64 backdrop-blur-xl backdrop-saturate-150 border border-white/28 focus:border-sky-300/85 focus:ring-2 focus:ring-sky-400/25 rounded-xl py-2 pl-9 pr-8 text-[13px] text-white outline-none shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all appearance-none cursor-pointer"
                  >
                    <option value="Team Leader" className="bg-slate-900 text-white">Team Leader</option>
                    <option value="Team Trainer" className="bg-slate-900 text-white">Team Trainer</option>
                    <option value="STL" className="bg-slate-900 text-white">STL</option>
                    <option value="Teacher" className="bg-slate-900 text-white">Teacher</option>
                    <option value="Counsellor" className="bg-slate-900 text-white">Counsellor</option>
                  </select>
                  <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-white/75 pointer-events-none z-10" size={15} />
                </div>
              </div>
            )}

            {/* Field 4: Password */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                <Lock size={11} className="text-sky-300" />
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/75 z-10 pointer-events-none" size={15} />
                <input
                  required
                  readOnly
                  type={showPass ? 'text' : 'password'}
                  inputMode="none"
                  autoComplete="off"
                  placeholder="Enter password..."
                  value={password}
                  onFocus={(e) => {
                    e.target.blur();
                    setActiveKeypad('password');
                  }}
                  onClick={() => setActiveKeypad('password')}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950/48 hover:bg-slate-950/58 focus:bg-slate-950/64 backdrop-blur-xl backdrop-saturate-150 border border-white/28 focus:border-sky-300/85 focus:ring-2 focus:ring-sky-400/25 rounded-xl py-2 pl-9 pr-9 text-[13px] font-mono text-white placeholder-white/65 outline-none shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all cursor-pointer select-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/75 hover:text-white p-1 cursor-pointer z-10"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {mode === 'login' && (
              <div className="flex items-center justify-between text-[11px] pt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                <label className="flex items-center gap-1.5 cursor-pointer text-white font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-white/50 bg-slate-950/40 text-[#0B4F9C] focus:ring-sky-400 w-3.5 h-3.5"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => notify('Please contact Admin to reset or change your password.', 'info')}
                  className="text-sky-200 hover:text-white hover:underline font-bold cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="submit"
                disabled={loading || biometricLoading}
                className="flex-1 h-[42px] bg-[#0B4F9C]/85 hover:bg-[#0D5BB5]/95 backdrop-blur-md text-white font-bold text-[13px] rounded-xl border border-white/30 shadow-[0_8px_24px_rgba(11,79,156,0.45)] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                {!loading && <ArrowRight size={15} />}
              </button>

              {mode === 'login' && (
                <button
                  type="button"
                  disabled={loading || biometricLoading}
                  onClick={() => handleBiometricClick('user')}
                  aria-label="User Fingerprint Login"
                  title="ফিঙ্গারপ্রিন্ট দিয়ে অ্যাকাউন্টে লগইন করুন"
                  className={`w-11 h-[42px] shrink-0 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 backdrop-blur-xl backdrop-saturate-150 shadow-[0_6px_20px_rgba(2,6,23,0.32),inset_0_1px_0_rgba(255,255,255,0.14)] ${
                    userBioBinding?.enabled
                      ? 'bg-sky-500/35 border-sky-300/65 text-white hover:bg-sky-500/45'
                      : 'bg-slate-950/48 border-white/28 text-white/90 hover:bg-slate-950/60 hover:border-sky-300/60'
                  }`}
                >
                  <Fingerprint size={20} strokeWidth={1.85} />
                </button>
              )}
            </div>

            {mode === 'login' && userBioBinding?.enabled && (
              <button
                type="button"
                disabled={loading || biometricLoading}
                onClick={() => handleBiometricClick('user')}
                className="w-full py-2 px-3 rounded-xl bg-slate-950/48 hover:bg-slate-950/60 backdrop-blur-xl backdrop-saturate-150 border border-white/28 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
              >
                <Fingerprint size={13} className="text-sky-300" />
                <span>
                  {biometricLoading
                    ? 'ফিঙ্গারপ্রিন্ট যাচাই হচ্ছে...'
                    : `ফিঙ্গারপ্রিন্ট লগইন (${userBioBinding.userName})`}
                </span>
              </button>
            )}

            <div className="text-center pt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
              <p className="text-[11px] text-white/90 font-medium">
                {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setActiveKeypad(null);
                  }}
                  className="text-sky-300 font-bold hover:text-white hover:underline cursor-pointer"
                >
                  {mode === 'login' ? 'Register' : 'Sign In'}
                </button>
              </p>
            </div>
          </form>
        )}

        <div className="pt-2 flex items-center justify-center gap-1.5 text-[10px] text-white/85 font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
          <Shield size={12} className="text-emerald-300" />
          <span>Unity Earning Platform · Secured Access</span>
        </div>
      </div>

      {/* 1.3s Smooth Login Transition Overlay */}
      {authenticatingRole && (
        <div
          className="fixed inset-0 z-[1300] flex items-center justify-center p-6 bg-slate-950/50 backdrop-blur-sm animate-fade-in select-none"
          role="status"
          aria-live="polite"
        >
          <div className="w-full max-w-[285px] bg-slate-950/65 backdrop-blur-xl border border-white/25 rounded-3xl p-6 text-center shadow-[0_24px_64px_rgba(2,6,23,0.65),inset_0_1px_0_rgba(255,255,255,0.25)] space-y-4">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <svg
                viewBox="0 0 96 96"
                className="absolute inset-0 w-full h-full animate-orbit"
                aria-hidden="true"
              >
                <circle
                  cx="48"
                  cy="48"
                  r="44"
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="44"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="68 210"
                />
              </svg>
              <svg
                viewBox="0 0 96 96"
                className="absolute inset-0 w-full h-full animate-orbit-reverse"
                aria-hidden="true"
              >
                <circle
                  cx="48"
                  cy="48"
                  r="38"
                  fill="none"
                  stroke="#0B4F9C"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="40 200"
                />
              </svg>
              <div
                className={`relative w-[56px] h-[56px] rounded-full overflow-hidden flex items-center justify-center ring-1 ring-white/35 ${
                  customLogo ? 'bg-transparent' : 'bg-[#0B4F9C] text-white'
                }`}
              >
                {customLogo ? (
                  <img
                    src={customLogo}
                    alt="Unity Earning"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.08]"
                  />
                ) : (
                  <span className="font-extrabold text-lg tracking-tight">UE</span>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-white tracking-tight">
                {authenticatingRole === 'admin'
                  ? 'Verifying Admin'
                  : authenticatingRole === 'biometric'
                    ? 'Verifying Biometrics'
                    : 'Signing You In'}
              </h3>
              <p className="text-[11px] font-medium text-slate-300">
                {authenticatingRole === 'admin'
                  ? 'Securing administrative session...'
                  : 'Loading your dashboard...'}
              </p>
            </div>

            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="w-full h-full rounded-full bg-gradient-to-r from-[#0B4F9C] via-[#38BDF8] to-emerald-400 animate-login-progress" />
            </div>
          </div>
        </div>
      )}

      {activeKeypad === 'phone' && (
        <PhoneKeypad
          value={whatsapp}
          onChange={setWhatsapp}
          onClose={() => setActiveKeypad(null)}
          title={mode === 'login' ? 'Phone Number' : 'Personal Phone Number'}
          savedAccounts={savedAccounts}
          onSaveAccount={handleSaveAccount}
          onDeleteSavedAccount={handleDeleteSavedAccount}
          onSelectAccount={(acc) => {
            setWhatsapp(acc.whatsapp);
            setPassword(acc.password);
          }}
        />
      )}

      {(activeKeypad === 'password' || activeKeypad === 'admin') && (
        <PasswordKeyboard
          value={password}
          onChange={setPassword}
          onClose={() => setActiveKeypad(null)}
          title={
            activeKeypad === 'admin'
              ? 'Admin Access Password'
              : mode === 'login'
              ? 'Account Password'
              : 'Create New Password'
          }
          savedAccounts={savedAccounts}
          onSaveAccount={handleSaveAccount}
          onDeleteSavedAccount={handleDeleteSavedAccount}
          onSelectAccount={(acc) => {
            setWhatsapp(acc.whatsapp);
            setPassword(acc.password);
          }}
        />
      )}

      {/* Registration Invoice Modal */}
      {showInvoiceModal && registrationInvoice && (
        <div className="fixed inset-0 z-[1500] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-4 animate-slide-up max-h-[92vh] overflow-y-auto custom-scrollbar">
            {/* Header with Prominent PENDING Badge */}
            <div className="flex items-start justify-between pb-3.5 border-b border-[#E5E7EB] gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B] text-xs font-black uppercase tracking-wider mb-2 shadow-2xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] animate-pulse" />
                  <span>PENDING</span>
                </div>
                <h3 className="text-lg font-black text-[#0F172A] tracking-tight">
                  Registration Invoice
                </h3>
                <p className="text-[11px] font-semibold text-[#64748B] mt-0.5">
                  Invoice ID: <span className="font-mono text-[#0B4F9C] font-bold">{registrationInvoice.invoiceNo}</span> · {registrationInvoice.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowInvoiceModal(false);
                  setMode('login');
                  setWhatsapp(registrationInvoice.whatsapp);
                }}
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F4F6F9] rounded-lg cursor-pointer transition-colors"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Success Status Notice */}
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5 text-xs text-[#065F46] flex items-start gap-2.5">
              <CheckCircle2 size={18} className="shrink-0 text-[#047857] mt-0.5" />
              <div>
                <span className="font-extrabold text-[#047857] block text-xs">
                  Registration Submitted Successfully!
                </span>
                <span className="text-[11px] text-[#065F46] leading-relaxed">
                  Your application has been received and is currently <strong className="text-[#B45309]">Pending Admin Approval</strong>.
                </span>
              </div>
            </div>

            {/* Structured Invoice Table */}
            <div className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center py-1.5 border-b border-[#E5E7EB]">
                <span className="text-[#64748B] font-semibold">Full Name</span>
                <span className="font-extrabold text-[#0F172A] text-right">{registrationInvoice.fullName}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#E5E7EB]">
                <span className="text-[#64748B] font-semibold">Phone Number</span>
                <span className="font-mono font-bold text-[#0F172A] tabular-nums text-right">
                  {registrationInvoice.whatsapp}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#E5E7EB]">
                <span className="text-[#64748B] font-semibold">Vacancy</span>
                <span className="font-bold text-[#047857] text-right">
                  {registrationInvoice.vacancy}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#E5E7EB]">
                <span className="text-[#64748B] font-semibold">Password</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#0F172A] bg-white px-2 py-0.5 rounded border border-[#E5E7EB]">
                    {showInvoicePass ? registrationInvoice.password : '••••••••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowInvoicePass(!showInvoicePass)}
                    className="text-[#64748B] hover:text-[#0F172A] p-0.5 cursor-pointer"
                    title={showInvoicePass ? 'Hide password' : 'Show password'}
                  >
                    {showInvoicePass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-[#64748B] font-semibold">Status</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#B45309] bg-[#FFF9E6] px-2 py-0.5 rounded-md border border-[#FDE68A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                  Pending Approval
                </span>
              </div>
            </div>

            {/* Instruction Callout */}
            <p className="text-[11px] text-[#64748B] text-center leading-relaxed">
              Please save your account details. Once the administrator approves your registration, you can log in directly using this phone number and password.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const text = `==============================\n   UNITY EARNING REGISTRATION INVOICE\n==============================\nStatus: PENDING APPROVAL\nInvoice ID: ${registrationInvoice.invoiceNo}\nDate: ${registrationInvoice.date}\nFull Name: ${registrationInvoice.fullName}\nPhone Number: ${registrationInvoice.whatsapp}\nVacancy: ${registrationInvoice.vacancy}\nPassword: ${registrationInvoice.password}\n==============================`;
                  navigator.clipboard.writeText(text);
                  notify('Invoice details copied to clipboard!', 'success');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#F4F6F9] hover:bg-[#E5E7EB] border border-[#E5E7EB] text-[#334155] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy size={13} />
                <span>Copy Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowInvoiceModal(false);
                  setMode('login');
                  setWhatsapp(registrationInvoice.whatsapp);
                  setPassword('');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowRight size={13} />
                <span>Proceed to Sign In</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
