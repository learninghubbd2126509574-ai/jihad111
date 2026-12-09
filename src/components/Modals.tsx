import React, { useState, useRef } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Link as LinkIcon,
  Calendar,
  Check,
  Briefcase,
  Trash2,
  GraduationCap,
  History,
  Crown,
  Award,
  Download,
  Loader2,
  Globe,
  Megaphone,
  Clock,
  CreditCard,
  Shield,
  Users,
  Lock,
  Gift,
  Bell,
  Sparkles,
  Copy,
  Search,
} from 'lucide-react';
import RankingExportTemplate from './RankingExportTemplate';
import CartoonAvatar from './CartoonAvatar';
import { generateRankingPdf } from '../utils/exportRankingPdf';
import {
  formatMemberName,
  normalizeName,
  normalizeWhatsapp,
  deduplicateMembers,
  deduplicateRankingMembers,
  copyTextToClipboard,
} from '../utils/helpers';
import {
  Application,
  AttendanceRecord,
  Config,
  Member,
  PickingItem,
  QuickLink,
  RankingMember,
  Result,
  SocialLinks,
  Teacher,
  UserRegistration,
} from '../types';

export const Toast: React.FC<{
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  onClose?: () => void;
}> = ({ toast, onClose }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  const isInfo = toast.type === 'info';

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[1500] max-w-md w-[calc(100%-2rem)] animate-slide-up">
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-xl border text-xs sm:text-sm font-bold ${
          isError
            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            : isInfo
              ? 'bg-[#EEF5FF] border-[#D6E6FF] text-[#0B4F9C]'
              : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isError ? (
            <AlertCircle size={17} className="shrink-0" />
          ) : (
            <CheckCircle2 size={17} className="shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            aria-label="Close notification"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
};

function getLinkPlatformMeta(url: string, name: string) {
  const lower = (url + ' ' + name).toLowerCase();
  if (lower.includes('telegram') || lower.includes('t.me')) {
    return {
      label: 'Telegram',
      badgeBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800/60',
    };
  }
  if (lower.includes('whatsapp') || lower.includes('wa.me') || lower.includes('chat.whatsapp')) {
    return {
      label: 'WhatsApp',
      badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60',
    };
  }
  if (lower.includes('facebook') || lower.includes('fb.com') || lower.includes('fb.watch')) {
    return {
      label: 'Facebook',
      badgeBg: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60',
    };
  }
  if (lower.includes('youtube') || lower.includes('youtu.be')) {
    return {
      label: 'YouTube',
      badgeBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60',
    };
  }
  if (lower.includes('sheet') || lower.includes('spreadsheet') || lower.includes('docs.google.com/spreadsheets')) {
    return {
      label: 'Google Sheet',
      badgeBg: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-800/60',
    };
  }
  if (lower.includes('drive.google.com') || lower.includes('drive')) {
    return {
      label: 'Google Drive',
      badgeBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/60',
    };
  }
  if (lower.includes('form') || lower.includes('forms') || lower.includes('registration') || lower.includes('apply')) {
    return {
      label: 'Official Form',
      badgeBg: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/60',
    };
  }
  return {
    label: 'Portal Resource',
    badgeBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  };
}

export const QuickLinksModal = ({
  links,
  onClose,
}: {
  links: QuickLink[];
  onClose: () => void;
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const displayLinks = links || [];

  const filteredLinks = displayLinks.filter((l) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      (l.name && l.name.toLowerCase().includes(term)) ||
      (l.url && l.url.toLowerCase().includes(term))
    );
  });

  const handleCopy = async (id: string, url: string) => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-[0_24px_60px_rgba(11,79,156,0.2)] overflow-hidden animate-slide-up flex flex-col max-h-[85vh]"
      >
        {/* Royal Blue & Indigo Header Banner */}
        <div className="relative bg-gradient-to-r from-[#072B66] via-[#0B4F9C] to-[#1D4ED8] px-6 py-5 text-white flex items-center justify-between shrink-0">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center gap-3.5 relative z-10 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-inner shrink-0">
              <LinkIcon size={22} className="rotate-45" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-extrabold tracking-wider uppercase mb-1">
                <Sparkles size={11} /> {displayLinks.length} Active Resources
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-white drop-shadow-sm truncate">
                All Links &amp; Portals
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="relative z-10 p-2 rounded-xl bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0 ml-2"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search Bar when links exist */}
        {displayLinks.length > 2 && (
          <div className="px-5 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 shrink-0">
            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search links or portals..."
                className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-[#0B4F9C] focus:ring-2 focus:ring-[#0B4F9C]/15 transition-all shadow-2xs"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Links List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 custom-scrollbar">
          {filteredLinks.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-[#0B4F9C] dark:text-blue-400 border border-blue-200 dark:border-blue-800 flex items-center justify-center mx-auto">
                <LinkIcon size={24} />
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {searchTerm ? 'No matching links found' : 'No links added yet'}
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                {searchTerm
                  ? 'Try searching with a different keyword or name.'
                  : 'Official links added by Admin will appear here for easy access.'}
              </p>
            </div>
          ) : (
            filteredLinks.map((link) => {
              const href = link.url.startsWith('http') ? link.url : `https://${link.url}`;
              const meta = getLinkPlatformMeta(link.url, link.name);
              const isCopied = copiedId === (link.id || link.name);

              let cleanDisplayUrl = link.url;
              try {
                const parsed = new URL(href);
                cleanDisplayUrl = parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '');
              } catch {}

              return (
                <div
                  key={link.id || link.name}
                  className="group relative flex items-center justify-between p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-800/90 hover:bg-[#F8FAFF] dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 shadow-2xs hover:shadow-md transition-all gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${meta.badgeBg}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0B4F9C] dark:group-hover:text-blue-400 transition-colors truncate">
                      {link.name}
                    </h4>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {cleanDisplayUrl}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(link.id || link.name, href)}
                      title={isCopied ? 'Copied to clipboard' : 'Copy link'}
                      className={`p-2 sm:px-2.5 sm:py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                        isCopied
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                          : 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check size={14} className="text-emerald-600 dark:text-emerald-400" />
                          <span className="hidden sm:inline text-[11px] font-bold text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          <span className="hidden sm:inline text-[11px]">Copy</span>
                        </>
                      )}
                    </button>

                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B4F9C] to-[#2563EB] hover:from-[#094182] hover:to-[#1D4ED8] text-white text-xs font-bold transition-all shadow-xs hover:shadow-md active:scale-95 cursor-pointer"
                    >
                      <span>Open</span>
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>Curated links &amp; resources</span>
          <button
            type="button"
            onClick={onClose}
            className="font-bold text-[#0B4F9C] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export const ConfirmModal = ({
  title,
  message,
  isDestructive = true,
  onConfirm,
  onClose,
}: {
  title: string;
  message?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) => (
  <div
    className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-slide-up"
    >
      <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
      {message && <p className="text-xs text-[#64748B] leading-relaxed">{message}</p>}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl bg-[#F4F6F9] hover:bg-[#E5E7EB] text-[#334155] text-xs font-bold transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold transition-colors cursor-pointer ${
            isDestructive
              ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
              : 'bg-[#0B4F9C] hover:bg-[#094182]'
          }`}
        >
          Confirm
        </button>
      </div>
    </div>
  </div>
);

export const PickingBoardModal = ({
  items,
  onClose,
}: {
  items: PickingItem[];
  onClose: () => void;
}) => (
  <div
    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-slide-up"
    >
      <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#EEF5FF] text-[#0B4F9C]">
            <Calendar size={18} />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#0F172A]">Picking Board</h3>
            <p className="text-[11px] text-[#64748B]">Selection & Schedule List</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F4F6F9] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-2 custom-scrollbar">
        {items.length === 0 ? (
          <p className="text-xs text-[#64748B] text-center py-12">No picking schedules available</p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={`flex items-center justify-between p-3.5 rounded-xl border ${
                item.isSelected
                  ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                  : 'bg-[#F8FAFC] border-[#E5E7EB]'
              }`}
            >
              <span
                className={`text-sm font-bold ${
                  item.isSelected ? 'text-[#047857]' : 'text-[#0F172A]'
                }`}
              >
                {item.name}
              </span>
              {item.isSelected && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#047857]">
                  <Check size={14} strokeWidth={2.5} /> Active
                </span>
              )}
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-[#E5E7EB] bg-[#F8FAFC]">
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  </div>
);

export const ApplicationForm = ({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (data: Omit<Application, 'id' | 'createdAt'>) => Promise<void>;
}) => {
  const [formData, setFormData] = useState({
    fullName: '',
    fathersName: '',
    mothersName: '',
    dob: '',
    gender: 'Male',
    age: '',
    maritalStatus: 'Unmarried',
    hasChildren: 'No',
    religion: 'Islam',
    nationality: 'Bangladeshi',
    mobileNumber: '',
    parentMobileNumber: '',
    paymentMethod: 'bKash',
    methodNumber: '',
    email: '',
    presentAddress: '',
    permanentAddress: '',
    highestQualification: '',
    passingYear: '',
    occupation: '',
    timeIssue: 'No',
    regularTime: 'Yes',
    joiningDuration: '',
    totalConverts: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl max-w-xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#EEF5FF] text-[#0B4F9C]">
              <Briefcase size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">Team Member Application</h3>
              <p className="text-[11px] text-[#64748B]">Fill in the form with accurate details</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F4F6F9] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3 custom-scrollbar">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Full Name *"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Father's Name *"
              value={formData.fathersName}
              onChange={(e) => setFormData({ ...formData, fathersName: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Mother's Name *"
              value={formData.mothersName}
              onChange={(e) => setFormData({ ...formData, mothersName: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="date"
              required
              value={formData.dob}
              onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <select
              value={formData.gender}
              onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
            <input
              type="text"
              placeholder="Age"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <select
              value={formData.maritalStatus}
              onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            >
              <option value="Unmarried">Unmarried</option>
              <option value="Married">Married</option>
            </select>
            <select
              value={formData.hasChildren}
              onChange={(e) => setFormData({ ...formData, hasChildren: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            >
              <option value="No">Children: No</option>
              <option value="Yes">Children: Yes</option>
            </select>
            <input
              type="text"
              placeholder="Religion"
              value={formData.religion}
              onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Nationality"
              value={formData.nationality}
              onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number *"
              value={formData.mobileNumber}
              onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
            />
            <input
              type="tel"
              required
              placeholder="Guardian Mobile *"
              value={formData.parentMobileNumber}
              onChange={(e) => setFormData({ ...formData, parentMobileNumber: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
            />
            <select
              value={formData.paymentMethod}
              onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            >
              <option value="bKash">bKash</option>
              <option value="Nagad">Nagad</option>
              <option value="Rocket">Rocket</option>
            </select>
            <input
              type="tel"
              placeholder="Payment Number"
              value={formData.methodNumber}
              onChange={(e) => setFormData({ ...formData, methodNumber: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
            />
            <input
              type="email"
              required
              placeholder="Email Address *"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
            />
            <input
              type="text"
              required
              placeholder="Present Address *"
              value={formData.presentAddress}
              onChange={(e) => setFormData({ ...formData, presentAddress: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Permanent Address"
              value={formData.permanentAddress}
              onChange={(e) => setFormData({ ...formData, permanentAddress: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Highest Qualification"
              value={formData.highestQualification}
              onChange={(e) => setFormData({ ...formData, highestQualification: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Passing Year"
              value={formData.passingYear}
              onChange={(e) => setFormData({ ...formData, passingYear: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Occupation"
              value={formData.occupation}
              onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Any Time Constraint?"
              value={formData.timeIssue}
              onChange={(e) => setFormData({ ...formData, timeIssue: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Available Regularly?"
              value={formData.regularTime}
              onChange={(e) => setFormData({ ...formData, regularTime: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Joining Duration"
              value={formData.joiningDuration}
              onChange={(e) => setFormData({ ...formData, joiningDuration: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Total Converts"
              value={formData.totalConverts}
              onChange={(e) => setFormData({ ...formData, totalConverts: e.target.value })}
              className="fintech-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const ApplicationDetailsModal = ({
  application,
  onClose,
  onRemove,
}: {
  application: Application;
  onClose: () => void;
  onRemove: (id: string) => void;
}) => (
  <div
    className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white border border-[#E5E7EB] rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up"
    >
      <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold text-[#0F172A]">{application.fullName}</h3>
          <p className="text-[11px] text-[#64748B]">Application Details</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs custom-scrollbar">
        {Object.entries(application)
          .filter(([k]) => !['id', 'createdAt'].includes(k))
          .map(([k, v]) => (
            <div key={k} className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB]">
              <span className="block text-[10px] font-semibold text-[#64748B] capitalize mb-0.5">
                {k}
              </span>
              <span className="font-bold text-[#0F172A] break-words">{String(v || 'N/A')}</span>
            </div>
          ))}
      </div>

      <div className="p-4 border-t border-[#E5E7EB] bg-[#F8FAFC] flex gap-2.5">
        <button
          type="button"
          onClick={() => onRemove(application.id)}
          className="px-4 py-2.5 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 size={14} /> Delete
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl bg-[#0B4F9C] text-white text-xs font-bold cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  </div>
);

export const TeacherAttendanceModal = ({
  teachers,
  courses,
  onClose,
  onSubmit,
}: {
  teachers: Teacher[];
  courses: string[];
  onClose: () => void;
  onSubmit: (teacherId: string, teacherName: string, course: string, date: string) => Promise<void>;
}) => {
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || '');
  const [course, setCourse] = useState(courses[0] || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (!selectedTeacherId && teachers.length > 0) {
      setSelectedTeacherId(teachers[0].id);
    }
  }, [teachers, selectedTeacherId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = teachers.find((t) => t.id === selectedTeacherId);
    if (!teacher) {
      setErrorMsg('Please select a teacher.');
      return;
    }
    setErrorMsg('');
    await onSubmit(teacher.id, teacher.name, course, date);
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-slide-up"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#EEF5FF] text-[#0B4F9C]">
              <GraduationCap size={18} />
            </div>
            <h3 className="text-base font-extrabold text-[#0F172A]">Teacher Attendance</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1.5">Teacher</label>
            <select
              value={selectedTeacherId}
              onChange={(e) => {
                setSelectedTeacherId(e.target.value);
                setErrorMsg('');
              }}
              className="w-full fintech-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            >
              <option value="">-- Select Teacher --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1.5">Course</label>
            <select
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-full fintech-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            >
              {courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1.5">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full fintech-input rounded-xl px-3.5 py-2.5 text-xs font-mono"
            />
          </div>

          {errorMsg && <p className="text-xs font-semibold text-[#DC2626]">{errorMsg}</p>}

          <button
            type="submit"
            className="w-full py-3 bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            Submit Attendance
          </button>
        </form>
      </div>
    </div>
  );
};

export const TeacherHistoryModal = ({
  teacher,
  records,
  onClose,
  onDeleteRecord,
}: {
  teacher: Teacher;
  records: AttendanceRecord[];
  onClose: () => void;
  onDeleteRecord: (id: string) => Promise<void>;
}) => (
  <div
    className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white border border-[#E5E7EB] rounded-2xl max-w-lg w-full max-h-[82vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up"
    >
      <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <History size={18} className="text-[#0B4F9C]" />
          <h3 className="text-base font-extrabold text-[#0F172A]">
            {teacher.name} — Class History ({records.length})
          </h3>
        </div>
        <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-5 space-y-2 custom-scrollbar">
        {records.length === 0 ? (
          <p className="text-xs text-[#64748B] text-center py-10">No records found</p>
        ) : (
          records.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB]"
            >
              <div>
                <div className="text-xs font-bold text-[#0F172A]">{r.course}</div>
                <div className="text-[11px] text-[#64748B] font-mono tabular-nums">{r.date}</div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteRecord(r.id)}
                className="p-1.5 text-[#64748B] hover:text-[#DC2626] rounded-lg cursor-pointer"
                aria-label="Delete attendance record"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);

export const SimpleAttendanceModal = ({
  title,
  icon: Icon,
  members,
  onClose,
  onConfirm,
  isActive,
  attendanceRecords,
}: {
  title: string;
  icon: any;
  members: any[];
  onClose: () => void;
  onConfirm: (memberId: string, memberName: string) => void;
  isActive: boolean;
  attendanceRecords: any[];
}) => {
  const dedupedMembers = React.useMemo(() => deduplicateMembers(members, undefined, false), [members]);
  const [selectedId, setSelectedId] = useState(dedupedMembers[0]?.id || '');
  const [viewingRecords, setViewingRecords] = useState<{ name: string; logs: any[] } | null>(null);
  const [emptyNotice, setEmptyNotice] = useState('');

  React.useEffect(() => {
    if ((!selectedId || !dedupedMembers.some((m) => m.id === selectedId)) && dedupedMembers.length > 0) {
      setSelectedId(dedupedMembers[0].id);
    }
  }, [dedupedMembers, selectedId]);

  const handleViewMemberHistory = () => {
    const member = dedupedMembers.find((m) => m.id === selectedId);
    if (!member) return;
    const logs = attendanceRecords.filter((r) => r.memberId === member.id);
    if (logs.length === 0) {
      setEmptyNotice(`No attendance records found for ${member.name}.`);
      return;
    }
    setEmptyNotice('');
    setViewingRecords({ name: member.name, logs });
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-slide-up"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#EEF5FF] text-[#0B4F9C]">
              <Icon size={18} />
            </div>
            <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
            <X size={18} />
          </button>
        </div>

        {!isActive ? (
          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-semibold text-[#B45309] text-center">
            This attendance system is currently disabled by the admin.
          </div>
        ) : (
          <div className="space-y-3">
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setEmptyNotice('');
              }}
              className="w-full fintech-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            >
              {dedupedMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            {emptyNotice && (
              <p className="text-xs font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 rounded-xl">
                {emptyNotice}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleViewMemberHistory}
                className="px-3.5 py-2.5 rounded-xl bg-[#F4F6F9] hover:bg-[#E5E7EB] text-[#334155] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <History size={14} /> History
              </button>
              <button
                type="button"
                onClick={() => {
                  const m = dedupedMembers.find((x) => x.id === selectedId);
                  if (m) onConfirm(m.id, m.name);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Attendance
              </button>
            </div>
          </div>
        )}

        {viewingRecords && (
          <div className="pt-3 border-t border-[#E5E7EB] space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
              <span>{viewingRecords.name} — Logs</span>
              <button
                type="button"
                onClick={() => setViewingRecords(null)}
                className="text-[#64748B] cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            {viewingRecords.logs.map((l) => (
              <div
                key={l.id}
                className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB] flex justify-between text-[11px]"
              >
                <span className="font-semibold text-[#0F172A]">{l.memberName}</span>
                <span className="text-[#64748B] font-mono">
                  {l.submittedAt?.toDate ? l.submittedAt.toDate().toLocaleString() : 'Submitted'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const AttendanceLogsModal = ({
  title,
  records,
  onClose,
}: {
  title: string;
  records: { id: string; memberName: string; submittedAt?: any }[];
  onClose: () => void;
}) => (
  <div
    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-lg w-full max-h-[80vh] flex flex-col shadow-2xl animate-slide-up"
    >
      <div className="flex justify-between items-center pb-3 mb-4 border-b border-[#E5E7EB]">
        <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
        <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
        {records.length === 0 ? (
          <p className="text-xs text-[#64748B] text-center py-10">No logs found</p>
        ) : (
          records.map((a) => (
            <div
              key={a.id}
              className="bg-[#F8FAFC] border border-[#E5E7EB] p-3 rounded-xl flex justify-between items-center text-xs"
            >
              <span className="font-bold text-[#0F172A]">{a.memberName}</span>
              <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
                {a.submittedAt?.toDate ? a.submittedAt.toDate().toLocaleString() : 'Completed'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);

export const RankingBoardModal = ({
  title,
  icon: Icon,
  members,
  allLeaders,
  allTrainers,
  approvedUsers = [],
  rosterMembers = [],
  customLogo,
  onClose,
  isActive,
}: {
  title: string;
  icon: any;
  colorClass?: string;
  members: RankingMember[];
  allLeaders: RankingMember[];
  allTrainers: RankingMember[];
  approvedUsers?: UserRegistration[];
  rosterMembers?: Member[];
  results?: Record<string, Result>;
  customLogo?: string;
  onClose: () => void;
  isActive: boolean;
}) => {
  const findAvatar = (name: string) => {
    const clean = normalizeName(name);
    if (!clean) return undefined;
    const memberMatch = rosterMembers.find(
      (m) => normalizeName(m.name) === clean && (m as any).profilePic
    );
    if ((memberMatch as any)?.profilePic) return (memberMatch as any).profilePic as string;
    return approvedUsers.find(
      (u) => normalizeName(u.fullName) === clean
    )?.profilePic;
  };
  const dedupedMembers = React.useMemo(() => deduplicateRankingMembers(members), [members]);
  const dedupedAllLeaders = React.useMemo(() => deduplicateRankingMembers(allLeaders), [allLeaders]);
  const dedupedAllTrainers = React.useMemo(() => deduplicateRankingMembers(allTrainers), [allTrainers]);
  const sortedMembers = [...dedupedMembers].sort((a, b) => (b.score || 0) - (a.score || 0));
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const exportRef = useRef<HTMLDivElement>(null);

  const handleDownloadPdf = async () => {
    if (!exportRef.current) return;
    setExporting(true);
    setExportStatus('Generating PDF...');
    try {
      const dateStr = new Date().toISOString().split('T')[0];
      await generateRankingPdf({
        element: exportRef.current,
        fileName: `Unity_Earning_Ranking_${dateStr}.pdf`,
        onProgress: (s) => setExportStatus(s),
      });
      setExportStatus('PDF download complete!');
    } catch {
      setExportStatus('Failed to download PDF.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#FFF9E6] text-[#B45309] border border-[#FDE68A]">
              <Icon size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
              <p className="text-[11px] text-[#64748B]">Total Members: {dedupedMembers.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isActive && (
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                <span>PDF</span>
              </button>
            )}
            <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
              <X size={18} />
            </button>
          </div>
        </div>

        {exportStatus && (
          <div className="px-5 py-2 bg-[#EEF5FF] border-b border-[#D6E6FF] text-xs font-semibold text-[#0B4F9C]">
            {exportStatus}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-2 custom-scrollbar">
          {!isActive ? (
            <p className="text-xs text-[#64748B] text-center py-12">
              This ranking board is currently closed.
            </p>
          ) : sortedMembers.length === 0 ? (
            <p className="text-xs text-[#64748B] text-center py-12">No data available</p>
          ) : (
            sortedMembers.map((m, idx) => (
              <div
                key={m.id}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                  idx < 3
                    ? 'bg-[#FFF9E6] border-[#FDE68A]'
                    : 'bg-[#F8FAFC] border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold font-mono tabular-nums shrink-0 ${
                      idx === 0
                        ? 'bg-[#FF6B00] text-white'
                        : idx < 3
                          ? 'bg-[#B45309] text-white'
                          : 'bg-white border border-[#E5E7EB] text-[#64748B]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-[#E2E8F0] bg-white shrink-0">
                    <CartoonAvatar src={findAvatar(m.name)} name={m.name} />
                  </div>
                  <span className="text-sm font-bold text-[#0F172A] leading-snug break-words">
                    {formatMemberName(m.name, title.toLowerCase().includes('leader') ? 'leader' : 'trainer')}
                  </span>
                </div>
                <span
                  className={`shrink-0 min-w-[2.25rem] px-2.5 py-1 rounded-lg text-center text-sm font-extrabold font-mono tabular-nums ${
                    idx < 3
                      ? 'bg-white text-[#B45309] border border-[#FDE68A]'
                      : 'bg-[#EEF5FF] text-[#0B4F9C] border border-[#D6E6FF]'
                  }`}
                >
                  {m.score || 0}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="fixed -left-[9999px] top-0 pointer-events-none">
          <RankingExportTemplate
            ref={exportRef}
            leaderRanking={dedupedAllLeaders}
            trainerRanking={dedupedAllTrainers}
            customLogo={customLogo}
          />
        </div>
      </div>
    </div>
  );
};

export const OverallStatsModal = ({
  onClose,
  leaders,
  trainers,
  approvedUsers = [],
  rosterMembers = [],
  results = {},
  customLogo,
}: {
  onClose: () => void;
  leaders: RankingMember[];
  trainers: RankingMember[];
  approvedUsers?: UserRegistration[];
  rosterMembers?: Member[];
  results?: Record<string, Result>;
  customLogo?: string;
}) => {
  const [tab, setTab] = useState<'leaders' | 'trainers'>('leaders');
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const exportRef = useRef<HTMLDivElement>(null);

  const dedupedLeaders = React.useMemo(() => deduplicateRankingMembers(leaders), [leaders]);
  const dedupedTrainers = React.useMemo(() => deduplicateRankingMembers(trainers), [trainers]);

  const findAvatar = (name: string) => {
    const clean = normalizeName(name);
    if (!clean) return undefined;
    const memberMatch = rosterMembers.find(
      (m) => normalizeName(m.name) === clean && (m as any).profilePic
    );
    if ((memberMatch as any)?.profilePic) return (memberMatch as any).profilePic as string;
    return approvedUsers.find(
      (u) => normalizeName(u.fullName) === clean
    )?.profilePic;
  };

  const findTodayResult = (m: RankingMember): Result | undefined => {
    if (results[m.id]?.submitted) return results[m.id];
    const cleanName = normalizeName(m.name || '');
    const wa = normalizeWhatsapp((m as any).whatsapp || '');
    if (wa) {
      if (results[wa]?.submitted) return results[wa];
      if (results[`member_${wa}`]?.submitted) return results[`member_${wa}`];
    }
    const rosterMatch = rosterMembers.find(
      (rm) =>
        (wa && normalizeWhatsapp(rm.whatsapp) === wa) ||
        (cleanName && normalizeName(rm.name) === cleanName)
    );
    if (rosterMatch && results[rosterMatch.id]?.submitted) {
      return results[rosterMatch.id];
    }
    return results[m.id];
  };

  const list = [...(tab === 'leaders' ? dedupedLeaders : dedupedTrainers)].sort((a, b) => (b.score || 0) - (a.score || 0));

  const handleDownload = async () => {
    if (!exportRef.current) return;
    setExporting(true);
    setExportStatus('Generating report...');
    try {
      const dateStr = new Date().toISOString().split('T')[0];
      await generateRankingPdf({
        element: exportRef.current,
        fileName: `Unity_Earning_Overall_Stats_${dateStr}.pdf`,
        onProgress: (s) => setExportStatus(s),
      });
      setExportStatus('Download complete!');
    } catch {
      setExportStatus('Failed to download report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl max-w-lg w-full max-h-[86vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-[#0F172A]">Monthly Performance Stats</h3>
            <p className="text-[11px] text-[#64748B]">Combined conversion records of Leaders & Trainers</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              <span>PDF</span>
            </button>
            <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F6F9] rounded-xl border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setTab('leaders')}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'leaders' ? 'bg-white text-[#0B4F9C] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              Team Leaders ({dedupedLeaders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('trainers')}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'trainers' ? 'bg-white text-[#0B4F9C] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              Team Trainers ({dedupedTrainers.length})
            </button>
          </div>
        </div>

        {exportStatus && (
          <div className="mx-5 mt-2 px-3 py-1.5 bg-[#EEF5FF] border border-[#D6E6FF] rounded-lg text-xs font-semibold text-[#0B4F9C]">
            {exportStatus}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-2 custom-scrollbar">
          {list.map((m, idx) => {
            const todayRes = findTodayResult(m);
            const todayConv = todayRes?.submitted ? todayRes.convert || 0 : 0;
            return (
              <div
                key={m.id}
                className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center text-xs font-mono font-bold text-[#64748B] tabular-nums">
                    {idx + 1}.
                  </span>
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-[#E2E8F0] bg-white shrink-0">
                    <CartoonAvatar src={findAvatar(m.name)} name={m.name} />
                  </div>
                  <span className="text-xs font-bold text-[#0F172A] truncate">{m.name}</span>
                </div>
                <div className="text-right shrink-0 flex flex-col items-end">
                  {todayConv > 0 && (
                    <span className="text-[10px] font-bold font-mono tabular-nums text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5 rounded-md leading-none mb-1">
                      +{todayConv} Today
                    </span>
                  )}
                  <span className="text-xs font-extrabold font-mono tabular-nums text-[#047857] leading-tight">
                    Total: {m.score || 0} Converts
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="fixed -left-[9999px] top-0 pointer-events-none">
          <RankingExportTemplate
            ref={exportRef}
            leaderRanking={dedupedLeaders}
            trainerRanking={dedupedTrainers}
            customLogo={customLogo}
          />
        </div>
      </div>
    </div>
  );
};

export const SocialLinksModal = ({
  links,
  onClose,
}: {
  links?: SocialLinks;
  onClose: () => void;
}) => {
  const entries = [
    { key: 'facebook', label: 'Facebook Page / Group', url: links?.facebook },
    { key: 'youtube', label: 'YouTube Channel', url: links?.youtube },
    { key: 'whatsapp', label: 'WhatsApp Community', url: links?.whatsapp },
    { key: 'telegram', label: 'Telegram Channel', url: links?.telegram },
    { key: 'tiktok', label: 'TikTok Official', url: links?.tiktok },
  ].filter((item) => item.url && item.url.trim() !== '');

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-slide-up"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#EEF5FF] text-[#0B4F9C]">
              <Globe size={18} />
            </div>
            <h3 className="text-base font-extrabold text-[#0F172A]">Official Social Media</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2">
          {entries.length === 0 ? (
            <p className="text-xs text-[#64748B] text-center py-8">No social links added yet</p>
          ) : (
            entries.map((item) => {
              const absoluteUrl = item.url!.startsWith('http')
                ? item.url!
                : `https://${item.url!}`;
              return (
                <a
                  key={item.key}
                  href={absoluteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF5FF] border border-[#E5E7EB] transition-colors"
                >
                  <span className="text-xs font-bold text-[#0F172A]">{item.label}</span>
                  <ExternalLink size={15} className="text-[#0B4F9C]" />
                </a>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const NoticeModal = ({
  text,
  onClose,
}: {
  text?: string;
  onClose: () => void;
}) => (
  <div
    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 rounded-3xl max-w-lg w-full shadow-[0_20px_50px_rgba(245,158,11,0.18)] overflow-hidden animate-slide-up"
    >
      {/* Festive Header Banner */}
      <div className="relative bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-6 py-5 text-white flex items-center justify-between">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-3.5 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-inner">
            <Gift size={24} className="animate-bounce" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-bold tracking-wider uppercase mb-1">
              <Sparkles size={11} /> Exclusive Reward
            </div>
            <h3 className="text-lg font-extrabold tracking-tight text-white drop-shadow-sm">Special Offer &amp; Notice</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="relative z-10 p-2 rounded-xl bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X size={20} />
        </button>
      </div>

      {/* Body Content */}
      <div className="p-6 space-y-5">
        <div className="relative p-5 rounded-2xl bg-gradient-to-br from-amber-50/80 via-orange-50/40 to-amber-100/50 dark:from-amber-950/30 dark:to-amber-900/10 border border-amber-200/80 dark:border-amber-800/40 text-slate-800 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-wrap max-h-[60vh] overflow-y-auto custom-scrollbar shadow-inner">
          <div className="absolute top-3 right-3 text-amber-400/40 dark:text-amber-500/20 pointer-events-none">
            <Sparkles size={40} />
          </div>
          {text?.trim() || 'No special offers or notices at the moment. Stay active and keep growing with Unity Earning!'}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-orange-500/25 transition-all active:scale-[0.98] cursor-pointer"
        >
          Got It, Thanks!
        </button>
      </div>
    </div>
  </div>
);

export const CounsellingScheduleModal = ({
  config,
  onClose,
}: {
  config: Config;
  onClose: () => void;
}) => (
  <div
    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up"
    >
      <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#EEF5FF] text-[#0B4F9C]">
            <Clock size={18} />
          </div>
          <h3 className="text-base font-extrabold text-[#0F172A]">Counselling & Payment</h3>
        </div>
        <button type="button" onClick={onClose} className="p-1.5 text-[#64748B] cursor-pointer">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-[#64748B]">Counselling Schedule</h4>
          {!config.counsellingSchedules || config.counsellingSchedules.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center bg-[#F8FAFC] rounded-xl border border-[#E5E7EB]">
              No schedules added yet
            </p>
          ) : (
            config.counsellingSchedules.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs font-semibold text-[#0F172A]"
              >
                {s.text}
              </div>
            ))
          )}
        </div>

        <div className="space-y-2 pt-3 border-t border-[#E5E7EB]">
          <h4 className="text-xs font-bold text-[#64748B] flex items-center gap-1.5">
            <CreditCard size={14} className="text-[#047857]" /> Payment Numbers
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {(['bkash', 'nagad', 'rocket', 'upay'] as const).map((key) => {
              const num = config.paymentMethods?.[key];
              if (!num) return null;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0]"
                >
                  <span className="text-xs font-bold text-[#047857] uppercase">{key}</span>
                  <span className="text-sm font-extrabold font-mono tabular-nums text-[#0F172A]">
                    {num}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const StlLoginModal = ({
  onClose,
  onSuccess,
  config,
}: {
  onClose: () => void;
  onSuccess: () => void;
  config: Config;
}) => {
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = config.stlPassword || 'stl2024';
    if (pass === expected) {
      onSuccess();
    } else {
      setError('Incorrect STL password!');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-slide-up"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-[#0B4F9C]" />
            <h3 className="text-base font-extrabold text-[#0F172A]">STL Login</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#64748B] cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            value={pass}
            onChange={(e) => {
              setPass(e.target.value);
              setError('');
            }}
            placeholder="Enter STL password..."
            required
            className="w-full fintech-input rounded-xl px-4 py-2.5 text-sm"
          />
          {error && <p className="text-xs font-bold text-[#DC2626]">{error}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold cursor-pointer"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};

export const AdminLoginModal = ({
  onClose,
  onSuccess,
  initialAdminPass,
}: {
  onClose: () => void;
  onSuccess: () => Promise<void>;
  initialAdminPass: string;
}) => {
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (pass === initialAdminPass) {
        await onSuccess();
      } else {
        setError('Incorrect Admin password!');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/45 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-slide-up"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-[#0B4F9C]" />
            <h3 className="text-base font-extrabold text-[#0F172A]">Admin Verification</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#64748B] cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="password"
              value={pass}
              onChange={(e) => {
                setPass(e.target.value);
                setError('');
              }}
              placeholder="Enter admin PIN..."
              required
              className="w-full fintech-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          {error && <p className="text-xs font-bold text-[#DC2626]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Enter Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const NotificationPermissionModal = ({
  isOpen,
  onAllow,
  onCancel,
}: {
  isOpen: boolean;
  onAllow: () => Promise<void>;
  onCancel: () => void;
}) => {
  if (!isOpen) return null;

  const isDenied =
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'denied';

  return (
    <div
      className="fixed inset-0 z-[1400] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade-in select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notification-perm-title"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E2E8F0] rounded-2xl max-w-[380px] w-full overflow-hidden shadow-[0_24px_60px_rgba(7,22,48,0.28)] animate-slide-up"
      >
        {/* Formal Corporate Header */}
        <div className="bg-gradient-to-r from-[#071D42] via-[#0B3574] to-[#0B4F9C] px-5 py-4 text-white flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
              <Bell size={20} strokeWidth={2} className="text-[#FDE68A]" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/90">
                System Alerts
              </div>
              <h3
                id="notification-perm-title"
                className="text-sm sm:text-base font-bold text-white truncate"
              >
                নোটিফিকেশন পারমিশন
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {isDenied ? (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-left space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#B91C1C]">
                <AlertCircle size={15} className="shrink-0" />
                <span>ব্রাউজারে নোটিফিকেশন ব্লক করা আছে</span>
              </div>
              <p className="text-xs text-[#7F1D1D] leading-relaxed">
                নোটিফিকেশন চালু করতে ব্রাউজারের অ্যাড্রেস বারের{' '}
                <span className="font-bold">লক বা সেটিংস আইকন</span> থেকে{' '}
                <span className="font-bold">Notifications → Allow</span> সিলেক্ট করে পেজ রিলোড করুন।
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#475569] leading-relaxed">
                সঠিক সময়ে কাজের আপডেট ও রিমাইন্ডার পেতে আপনার ব্রাউজারের নোটিফিকেশন পারমিশন চালু রাখা জরুরি।
              </p>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
                <div className="flex items-center gap-3 p-3">
                  <div className="w-7 h-7 rounded-lg bg-[#EEF5FF] text-[#0B4F9C] flex items-center justify-center shrink-0">
                    <CheckCircle2 size={15} />
                  </div>
                  <span className="text-xs font-semibold text-[#1E293B]">
                    সেশন টাইমার অন হওয়ার সাথে সাথে ইনস্ট্যান্ট অ্যালার্ট
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3">
                  <div className="w-7 h-7 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                    <Clock size={15} />
                  </div>
                  <span className="text-xs font-semibold text-[#1E293B]">
                    সময় শেষ হওয়ার ৫ মিনিট আগে অটো রিমাইন্ডার
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={onAllow}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
            >
              {isDenied ? 'পুনরায় যাচাই করুন' : 'Allow Notifications'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2.5 px-4 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#475569] font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


