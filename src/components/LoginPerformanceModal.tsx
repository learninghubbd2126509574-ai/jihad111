import React, { useEffect } from 'react';
import {
  X,
  Trophy,
  Target,
  Calendar,
  Wallet,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import CartoonAvatar from './CartoonAvatar';

interface LoginPerformanceModalProps {
  user: {
    fullName: string;
    whatsapp: string;
    position: string;
    profilePic?: string;
  };
  totalConverts: number;
  monthlyTarget?: number;
  onClose: () => void;
}

export default function LoginPerformanceModal({
  user,
  totalConverts,
  monthlyTarget: propTarget,
  onClose,
}: LoginPerformanceModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const currentDay = now.getDate();
  const daysRemaining = Math.max(0, lastDayOfMonth - currentDay);
  const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  let ratePerConvert = 60;
  let roleTitle = 'Team Leader';

  const pos = (user.position || '').toLowerCase();
  if (pos.includes('trainer')) {
    ratePerConvert = 50;
    roleTitle = 'Team Trainer';
  } else if (pos.includes('stl') || pos.includes('senior')) {
    ratePerConvert = 25;
    roleTitle = 'Senior Team Leader (STL)';
  }

  const calculatedEarnings = totalConverts * ratePerConvert;
  const monthlyTarget = propTarget !== undefined && propTarget > 0 ? propTarget : 30;
  const targetProgress = Math.min(100, Math.round((totalConverts / monthlyTarget) * 100));
  const remainingConverts = Math.max(0, monthlyTarget - totalConverts);
  const targetReached = totalConverts >= monthlyTarget;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto modal-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Member Monthly Performance Summary"
    >
      <div
        className="relative w-full max-w-[420px] bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-800 rounded-2xl shadow-[0_24px_60px_rgba(15,23,42,0.32)] overflow-hidden flex flex-col max-h-[92vh] my-auto modal-scale"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Executive Branded Header */}
        <div className="relative px-5 pt-5 pb-4 bg-gradient-to-r from-[#072B66] via-[#0B4F9C] to-[#1363C6] text-white shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-13 h-13 rounded-full p-[2px] bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#38BDF8] shrink-0 shadow-sm">
                <div className="w-full h-full rounded-full overflow-hidden bg-white">
                  <CartoonAvatar
                    src={user.profilePic}
                    name={user.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200 truncate">
                  {roleTitle}
                </p>
                <h2 className="text-lg font-extrabold text-white truncate leading-tight mt-0.5">
                  {user.fullName}
                </h2>
                <p className="text-[11px] text-sky-100/80 font-medium mt-0.5 truncate">
                  {monthLabel} Overview
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 text-[#0F172A] dark:text-slate-100">
          {/* Symmetrical Hairline-Divided Metric Strip */}
          <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] dark:divide-slate-800 bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-[#0B4F9C] dark:text-blue-400">
                <Trophy size={14} className="shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                  Total Converts
                </span>
              </div>
              <div className="text-2xl sm:text-[26px] font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-white mt-1 leading-none">
                {totalConverts}
              </div>
              <div className="text-[11px] font-medium text-[#64748B] dark:text-slate-400 mt-1.5">
                Verified submissions
              </div>
            </div>

            <div className="p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-[#047857] dark:text-emerald-400">
                <Wallet size={14} className="shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                  Est. Earnings
                </span>
              </div>
              <div className="text-2xl sm:text-[26px] font-extrabold font-mono tabular-nums text-[#047857] dark:text-emerald-400 mt-1 leading-none">
                ৳{calculatedEarnings.toLocaleString('en-US')}
              </div>
              <div className="text-[11px] font-semibold text-[#047857] dark:text-emerald-400 mt-1.5">
                ৳{ratePerConvert}/convert{(pos.includes('stl') || pos.includes('senior')) ? ' + bonus' : ''}
              </div>
            </div>
          </div>

          {/* Monthly Target Card */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F172A] dark:text-slate-100">
                <Target size={15} className="text-[#0B4F9C] dark:text-blue-400 shrink-0" />
                Monthly Target
              </span>
              <div className="flex items-center gap-2 font-mono tabular-nums text-xs">
                <span className="font-bold text-[#64748B] dark:text-slate-400">
                  {totalConverts} / {monthlyTarget}
                </span>
                <span
                  className={`font-extrabold ${
                    targetReached
                      ? 'text-[#047857] dark:text-emerald-400'
                      : 'text-[#0B4F9C] dark:text-blue-300'
                  }`}
                >
                  {targetProgress}%
                </span>
              </div>
            </div>

            <div className="w-full h-2.5 bg-[#E2E8F0] dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  targetReached
                    ? 'bg-gradient-to-r from-[#047857] to-[#10B981]'
                    : 'bg-gradient-to-r from-[#0B4F9C] to-[#2563EB]'
                }`}
                style={{ width: `${targetProgress}%` }}
              />
            </div>

            <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0 font-medium text-[#334155] dark:text-slate-300">
                {targetReached ? (
                  <>
                    <CheckCircle2 size={14} className="text-[#047857] shrink-0" />
                    <span className="text-[#047857] dark:text-emerald-400 font-bold truncate">
                      Monthly target achieved!
                    </span>
                  </>
                ) : (
                  <span className="truncate">
                    <strong className="text-[#0B4F9C] dark:text-blue-300 font-mono tabular-nums">
                      {remainingConverts}
                    </strong>{' '}
                    more needed for goal
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 text-[#64748B] dark:text-slate-400 font-medium">
                <Calendar size={13} className="text-[#D97706] shrink-0" />
                <span className="font-mono tabular-nums font-bold text-[#0F172A] dark:text-slate-200">
                  {daysRemaining}d left
                </span>
              </div>
            </div>
          </div>

          {/* Coaching Note */}
          <div className="px-3.5 py-2.5 rounded-xl bg-[#EEF5FF] dark:bg-blue-950/35 border border-[#D6E6FF] dark:border-blue-800/40 text-xs text-[#0B4F9C] dark:text-blue-300 flex items-center gap-2.5 font-semibold">
            <TrendingUp size={15} className="shrink-0" />
            <span>Stay consistent with daily conversions to hit your monthly goal.</span>
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-[#0B4F9C] hover:bg-[#094182] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(11,79,156,0.24)] transition-all cursor-pointer"
          >
            <span>Enter Dashboard</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
