import React, { useState } from 'react';
import {
  X,
  ChevronRight,
  Briefcase,
  Crown,
  Award,
  GraduationCap,
  Trophy,
  Users,
  Presentation,
  Clock,
  Megaphone,
  Calendar,
  Globe,
  Shield,
  ShieldCheck,
  Fingerprint,
  Download,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import CartoonAvatar from './CartoonAvatar';
import { Config, UserRegistration } from '../types';

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentAuthUser: UserRegistration | null;
  config: Config;
  isAdmin: boolean;
  hasStlAccess: boolean;
  stlAuthenticated: boolean;
  onSelectProfile: () => void;
  onOpenApply: () => void;
  onOpenLeaderRanking: () => void;
  onOpenTrainerRanking: () => void;
  onOpenTeacherAttendance: () => void;
  onOpenOverallStats: () => void;
  onOpenSTL: () => void;
  onOpenDemo: () => void;
  onOpenCounselling: () => void;
  onOpenNotice: () => void;
  onOpenPicking: () => void;
  onOpenSocials: () => void;
  onOpenSecurity: () => void;
  onOpenInstallApps: () => void;
  biometricEnabled?: boolean;
  isAppStandalone?: boolean;
  onToggleStlAuth: () => void;
  onOpenAdmin: () => void;
  pendingCount?: number;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  isOpen,
  onClose,
  currentAuthUser,
  config,
  isAdmin,
  hasStlAccess,
  stlAuthenticated,
  onSelectProfile,
  onOpenApply,
  onOpenLeaderRanking,
  onOpenTrainerRanking,
  onOpenTeacherAttendance,
  onOpenOverallStats,
  onOpenSTL,
  onOpenDemo,
  onOpenCounselling,
  onOpenNotice,
  onOpenPicking,
  onOpenSocials,
  onOpenSecurity,
  onOpenInstallApps,
  biometricEnabled = false,
  isAppStandalone = false,
  onToggleStlAuth,
  onOpenAdmin,
  pendingCount = 0,
}) => {
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);

  if (!isOpen) return null;

  const menuRows = [
    {
      label: 'Apply for Position',
      sub: 'Sub-admin application form',
      icon: <Briefcase size={17} strokeWidth={1.75} />,
      onClick: onOpenApply,
      show: true,
    },
    {
      label: 'Leader Ranking',
      sub: 'Team Leader standings board',
      icon: <Crown size={17} strokeWidth={1.75} />,
      onClick: onOpenLeaderRanking,
      show: true,
    },
    {
      label: 'Trainer Ranking',
      sub: 'Team Trainer standings board',
      icon: <Award size={17} strokeWidth={1.75} />,
      onClick: onOpenTrainerRanking,
      show: true,
    },
    {
      label: 'Teacher Attendance',
      sub: 'Teacher attendance & payout records',
      icon: <GraduationCap size={17} strokeWidth={1.75} />,
      onClick: onOpenTeacherAttendance,
      show: true,
    },
    {
      label: 'Total Convert',
      sub: 'Overall progress & performance report',
      icon: <Trophy size={17} strokeWidth={1.75} />,
      onClick: onOpenOverallStats,
      show: true,
    },
    {
      label: 'STL Meeting',
      sub: 'STL meeting attendance & review',
      icon: <Users size={17} strokeWidth={1.75} />,
      onClick: onOpenSTL,
      show: hasStlAccess || !!config.stlActive,
    },
    {
      label: 'Demo Attendance',
      sub: 'Demo class attendance tracking',
      icon: <Presentation size={17} strokeWidth={1.75} />,
      onClick: onOpenDemo,
      show: hasStlAccess || !!config.demoActive,
    },
    {
      label: 'Counselling Schedule',
      sub: 'Meeting schedule & payment rates',
      icon: <Clock size={17} strokeWidth={1.75} />,
      onClick: onOpenCounselling,
      show: true,
    },
    {
      label: 'Official Notice',
      sub: 'Important announcements & updates',
      icon: <Megaphone size={17} strokeWidth={1.75} />,
      onClick: onOpenNotice,
      show: true,
    },
    {
      label: 'Picking Board',
      sub: 'Daily picking schedule list',
      icon: <Calendar size={17} strokeWidth={1.75} />,
      onClick: onOpenPicking,
      show: true,
    },
    {
      label: 'Security',
      sub: biometricEnabled ? 'Fingerprint Lock: Enabled' : 'Fingerprint Lock setup & control',
      icon: <Fingerprint size={17} strokeWidth={1.75} />,
      onClick: onOpenSecurity,
      show: true,
    },
    {
      label: 'Install Apps',
      sub: isAppStandalone ? 'Installed on this device' : 'Download & install app on phone',
      icon: <Download size={17} strokeWidth={1.75} />,
      onClick: onOpenInstallApps,
      show: true,
    },
  ].filter((item) => item.show);

  return (
    <div className="fixed inset-0 z-[450]">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 animate-fade-in"
      />
      <aside className="fixed top-0 right-0 w-full max-w-[310px] h-full bg-[#F4F6F9] border-l border-[#E5E7EB] z-[500] flex flex-col shadow-xl animate-drawer-right">
        <div className="bg-white border-b border-[#E5E7EB] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base text-[#0F172A]">Menu Options</h2>
            <p className="text-[11px] text-[#64748B]">Unity Earning Navigation</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F4F6F9] hover:bg-[#E5E7EB] text-[#475569] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
          {currentAuthUser && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectProfile();
              }}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#EEF5FF] border border-[#D6E6FF] hover:border-[#0B4F9C] transition-colors cursor-pointer mb-1"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-white border border-[#D6E6FF] overflow-hidden shrink-0">
                  <CartoonAvatar src={currentAuthUser.profilePic} name={currentAuthUser.fullName} />
                </div>
                <div className="text-left min-w-0">
                  <span className="block text-sm font-bold text-[#0F172A] truncate">
                    {currentAuthUser.fullName}
                  </span>
                  <span className="block text-[11px] text-[#0B4F9C] font-semibold">
                    View My Profile
                  </span>
                </div>
              </div>
              <ChevronRight size={17} className="text-[#0B4F9C] shrink-0" />
            </button>
          )}

          {menuRows.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onClose();
                item.onClick();
              }}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-white border border-[#E5E7EB] hover:border-[#CBD5E1] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#EEF5FF] text-[#0B4F9C] flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="text-left min-w-0">
                  <span className="block text-sm font-bold text-[#0F172A] truncate">
                    {item.label}
                  </span>
                  <span className="block text-[11px] text-[#64748B] truncate">{item.sub}</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-[#94A3B8] shrink-0" />
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowPrivacyPolicy(true)}
            className="w-full flex items-center justify-between p-3 rounded-2xl bg-white border border-[#E5E7EB] hover:border-[#CBD5E1] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EEF5FF] text-[#0B4F9C] flex items-center justify-center shrink-0">
                <ShieldCheck size={17} strokeWidth={1.75} />
              </div>
              <div className="text-left min-w-0">
                <span className="block text-sm font-bold text-[#0F172A] truncate">
                  Privacy Policy
                </span>
                <span className="block text-[11px] text-[#64748B] truncate">
                  Submission rules &amp; fine policy
                </span>
              </div>
            </div>
            <ChevronRight size={16} className="text-[#94A3B8] shrink-0" />
          </button>

          <div className="pt-3 mt-2 border-t border-[#E5E7EB] space-y-2">
            <div className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider px-1">
              System Control
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSocials();
              }}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#CBD5E1] text-[#0F172A] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Globe size={16} className="text-[#0B4F9C]" />
                <span className="text-sm font-semibold">Social Links</span>
              </div>
              <ChevronRight size={15} className="text-[#94A3B8]" />
            </button>

            {config.stlLoginActive && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onToggleStlAuth();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#CBD5E1] text-[#0F172A] cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Users size={16} className={stlAuthenticated ? 'text-[#047857]' : 'text-[#64748B]'} />
                  <span className="text-sm font-semibold">
                    {stlAuthenticated ? 'STL Logout' : 'STL Login'}
                  </span>
                </div>
                <ChevronRight size={15} className="text-[#94A3B8]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#0B4F9C] text-[#0F172A] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Shield size={16} className={isAdmin ? 'text-[#0B4F9C]' : 'text-[#64748B]'} />
                <span className="text-sm font-semibold">
                  {isAdmin ? 'Admin Panel' : 'Admin Login'}
                </span>
                {isAdmin && pendingCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#DC2626] text-white text-[10px] font-extrabold font-mono tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </div>
              <ChevronRight size={15} className="text-[#94A3B8]" />
            </button>
          </div>
        </div>
      </aside>

      {showPrivacyPolicy && (
        <div
          className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-slate-900/50 animate-fade-in"
          onClick={() => setShowPrivacyPolicy(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-policy-title"
            className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[88vh] modal-scale"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] border border-[#D6E6FF] text-[#0B4F9C] flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <h3 id="privacy-policy-title" className="text-base font-bold text-[#0F172A] truncate">
                    Privacy Policy
                  </h3>
                  <p className="text-xs text-[#64748B] truncate">
                    Daily Submission Rules &amp; Guidelines
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacyPolicy(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X size={17} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar text-[13px] leading-relaxed text-[#334155]">
              {/* Schedule Highlight */}
              <div className="p-3.5 rounded-xl bg-[#EEF5FF] border border-[#D6E6FF] flex items-start gap-3">
                <Clock size={18} className="text-[#0B4F9C] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-[#0B4F9C] uppercase tracking-wide">
                    Daily Submission Window
                  </h4>
                  <p className="text-sm font-bold text-[#0F172A] mt-0.5 font-mono tabular-nums">
                    10:00 PM – 10:30 PM <span className="font-sans font-semibold text-xs text-[#475569]">(30 Minutes Daily)</span>
                  </p>
                  <p className="text-xs text-[#475569] mt-1">
                    Every team member must submit their daily result strictly within this 30-minute session each night.
                  </p>
                </div>
              </div>

              {/* How to Submit */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[#0F172A]">
                  <CheckCircle2 size={16} className="text-[#047857] shrink-0" />
                  <h4 className="text-xs font-bold uppercase tracking-wide">
                    How to Submit Your Result
                  </h4>
                </div>
                <ol className="space-y-1.5 pl-5 list-decimal text-xs text-[#334155]">
                  <li>Log in to your registered account before <span className="font-semibold text-[#0F172A]">10:00 PM</span>.</li>
                  <li>Open the <span className="font-semibold text-[#0F172A]">Submit</span> tab from the bottom navigation bar.</li>
                  <li>Enter your accurate daily Leads, Converts, and Personal Leads counts.</li>
                  <li>Tap <span className="font-semibold text-[#0F172A]">Submit</span> before the timer closes at <span className="font-semibold text-[#0F172A]">10:30 PM</span> and confirm your status shows as <span className="font-semibold text-[#047857]">Submitted</span>.</li>
                </ol>
              </div>

              {/* Fine Policy */}
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-3">
                <AlertTriangle size={18} className="text-[#DC2626] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-[#DC2626] uppercase tracking-wide">
                    Late or Missed Submission Fine
                  </h4>
                  <p className="text-xs text-[#7F1D1D] mt-1">
                    If you fail to submit your result within the 30-minute window (<span className="font-semibold">10:00 PM – 10:30 PM</span>), a fine of <span className="font-bold font-mono tabular-nums text-[#DC2626]">৳10 per day</span> will be automatically applied to your account for each missed day.
                  </p>
                </div>
              </div>

              {/* Privacy Note */}
              <div className="space-y-1.5 pt-1 border-t border-[#E5E7EB]">
                <div className="flex items-center gap-2 text-[#0F172A] pt-2">
                  <Lock size={15} className="text-[#0B4F9C] shrink-0" />
                  <h4 className="text-xs font-bold uppercase tracking-wide">
                    Data Privacy &amp; Accuracy
                  </h4>
                </div>
                <p className="text-xs text-[#475569]">
                  All submitted records and account details are stored securely and used solely for daily attendance tracking, team rankings, and payout verification. Access is restricted to authorized administrators and assigned Senior Team Leaders.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-[#F8FAFC] border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => setShowPrivacyPolicy(false)}
                className="w-full py-2.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
