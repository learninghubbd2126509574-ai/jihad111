import React, { useState, useRef, useEffect } from 'react';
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

type LinkCategory = 'all' | 'forms' | 'workspace' | 'social';

interface LinkPlatformMeta {
  label: string;
  category: Exclude<LinkCategory, 'all'>;
  iconWrap: string;
  accentText: string;
  icon: React.ReactNode;
}

function getLinkPlatformMeta(url: string, name: string): LinkPlatformMeta {
  const lower = (url + ' ' + name).toLowerCase();

  if (lower.includes('telegram') || lower.includes('t.me')) {
    return {
      label: 'Telegram',
      category: 'social',
      iconWrap:
        'bg-gradient-to-br from-[#34B7F1] to-[#1D93D2] text-white border-[#229ED9]/40 shadow-[0_3px_10px_rgba(34,158,217,0.28)]',
      accentText: 'text-sky-700 dark:text-sky-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M20.665 3.717 2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434Z" />
        </svg>
      ),
    };
  }

  if (lower.includes('whatsapp') || lower.includes('wa.me') || lower.includes('chat.whatsapp')) {
    return {
      label: 'WhatsApp',
      category: 'social',
      iconWrap:
        'bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white border-[#128C7E]/40 shadow-[0_3px_10px_rgba(18,140,126,0.28)]',
      accentText: 'text-emerald-700 dark:text-emerald-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12.04 2a9.93 9.93 0 0 0-8.6 14.9L2 22l5.25-1.38A9.94 9.94 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.4-5.21-4.6-.15-.21-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.81-.38h.59c.19 0 .44-.07.69.53.26.62.88 2.15.96 2.31.08.15.13.34.02.55-.1.21-.15.34-.3.52-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.31.15.49.13.67-.08.18-.2.78-.91.99-1.22.21-.3.41-.25.69-.15.28.1 1.78.84 2.09.99.3.15.51.23.58.36.08.13.08.76-.16 1.44Z" />
        </svg>
      ),
    };
  }

  if (lower.includes('facebook') || lower.includes('fb.com') || lower.includes('fb.watch')) {
    return {
      label: 'Facebook',
      category: 'social',
      iconWrap:
        'bg-gradient-to-br from-[#1877F2] to-[#0C5AC7] text-white border-[#1877F2]/40 shadow-[0_3px_10px_rgba(24,119,242,0.28)]',
      accentText: 'text-blue-700 dark:text-blue-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.95c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4V11H7.8v3h2.66v8h3.04Z" />
        </svg>
      ),
    };
  }

  if (lower.includes('instagram') || lower.includes('instagr.am')) {
    return {
      label: 'Instagram',
      category: 'social',
      iconWrap:
        'bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white border-pink-400/40 shadow-[0_3px_10px_rgba(221,42,123,0.28)]',
      accentText: 'text-pink-700 dark:text-pink-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
        </svg>
      ),
    };
  }

  if (lower.includes('youtube') || lower.includes('youtu.be')) {
    return {
      label: 'YouTube',
      category: 'social',
      iconWrap:
        'bg-gradient-to-br from-[#FF1A40] to-[#C80021] text-white border-rose-400/40 shadow-[0_3px_10px_rgba(225,29,72,0.28)]',
      accentText: 'text-rose-700 dark:text-rose-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81ZM10 15V9l5.2 3-5.2 3Z" />
        </svg>
      ),
    };
  }

  if (lower.includes('tiktok')) {
    return {
      label: 'TikTok',
      category: 'social',
      iconWrap:
        'bg-gradient-to-br from-[#1E293B] to-[#09090B] text-white border-slate-700 shadow-[0_3px_10px_rgba(15,23,42,0.28)]',
      accentText: 'text-slate-800 dark:text-slate-200',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.84 4.84 0 0 1-1-.1Z"
            fill="#25F4EE"
            transform="translate(-0.7, -0.5)"
          />
          <path
            d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.84 4.84 0 0 1-1-.1Z"
            fill="#FE2C55"
            transform="translate(0.7, 0.5)"
          />
          <path
            d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.84 4.84 0 0 1-1-.1Z"
            fill="#FFFFFF"
          />
        </svg>
      ),
    };
  }

  if (lower.includes('zoom.us')) {
    return {
      label: 'Zoom Meeting',
      category: 'forms',
      iconWrap:
        'bg-gradient-to-br from-[#2D8CFF] to-[#0B5CFF] text-white border-[#2D8CFF]/40 shadow-[0_3px_10px_rgba(45,140,255,0.28)]',
      accentText: 'text-blue-700 dark:text-blue-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M4.5 7A2.5 2.5 0 0 0 2 9.5v5A2.5 2.5 0 0 0 4.5 17h9a2 2 0 0 0 2-2V9.5A2.5 2.5 0 0 0 13 7H4.5Zm12.2 3.3 3.7-2.4A1 1 0 0 1 22 8.75v6.5a1 1 0 0 1-1.6.85l-3.7-2.4V10.3Z" />
        </svg>
      ),
    };
  }

  if (lower.includes('meet.google') || lower.includes('meeting') || lower.includes('live class')) {
    return {
      label: 'Google Meet',
      category: 'forms',
      iconWrap:
        'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800/60 shadow-[0_3px_10px_rgba(16,185,129,0.16)]',
      accentText: 'text-emerald-700 dark:text-emerald-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M14.5 11.2 18.8 7.6A1 1 0 0 1 20.5 8.4v7.2a1 1 0 0 1-1.7.8l-4.3-3.6v-1.6Z" fill="#00832D" />
          <path d="M5 7h5.5v4H4V8a1 1 0 0 1 1-1Z" fill="#0066DA" />
          <path d="M4 11h6.5v6H5a1 1 0 0 1-1-1v-5Z" fill="#2684FC" />
          <path d="M10.5 7H14a1.5 1.5 0 0 1 1.5 1.5V11h-5V7Z" fill="#FFBA00" />
          <path d="M10.5 11h5v4.5A1.5 1.5 0 0 1 14 17h-3.5v-6Z" fill="#00AC47" />
          <path d="M15.5 11 18.8 7.6A1 1 0 0 1 20.5 8.4v2.6h-5Z" fill="#00AC47" />
        </svg>
      ),
    };
  }

  if (lower.includes('sheet') || lower.includes('spreadsheet') || lower.includes('docs.google.com/spreadsheets')) {
    return {
      label: 'Google Sheet',
      category: 'workspace',
      iconWrap:
        'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800/60 shadow-[0_3px_10px_rgba(15,157,88,0.16)]',
      accentText: 'text-emerald-700 dark:text-emerald-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M6 2.5h8.2L19.5 7.8V19.5A2 2 0 0 1 17.5 21.5h-11A2 2 0 0 1 4.5 19.5v-15A2 2 0 0 1 6 2.5Z" fill="#0F9D58" />
          <path d="M14.2 2.5V7.8H19.5L14.2 2.5Z" fill="#87CEAC" />
          <rect x="7.5" y="10.5" width="9" height="7.5" rx="0.8" fill="none" stroke="#FFFFFF" strokeWidth="1.35" />
          <path d="M7.5 13.5h9M11.5 10.5v7.5" stroke="#FFFFFF" strokeWidth="1.3" />
        </svg>
      ),
    };
  }

  if (lower.includes('docs.google.com/document') || (lower.includes('doc') && !lower.includes('drive'))) {
    return {
      label: 'Google Docs',
      category: 'workspace',
      iconWrap:
        'bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800/60 shadow-[0_3px_10px_rgba(66,133,244,0.16)]',
      accentText: 'text-blue-700 dark:text-blue-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M6 2.5h8.2L19.5 7.8V19.5A2 2 0 0 1 17.5 21.5h-11A2 2 0 0 1 4.5 19.5v-15A2 2 0 0 1 6 2.5Z" fill="#4285F4" />
          <path d="M14.2 2.5V7.8H19.5L14.2 2.5Z" fill="#A1C2FA" />
          <path d="M8 11.2h8M8 14h8M8 16.8h5.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  if (lower.includes('drive.google.com') || lower.includes('drive')) {
    return {
      label: 'Google Drive',
      category: 'workspace',
      iconWrap:
        'bg-white dark:bg-slate-800 border-amber-200 dark:border-amber-800/60 shadow-[0_3px_10px_rgba(245,158,11,0.16)]',
      accentText: 'text-amber-700 dark:text-amber-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M8.7 4h6.6l5.9 10.2-3.2 5.6H6L2.8 14.2 8.7 4Z" fill="#0F9D58" fillOpacity="0.1" />
          <path d="M8.8 4h6.4l6 10.3h-6.4L8.8 4Z" fill="#FBBC04" />
          <path d="M2.8 14.3 8.8 4l3.2 5.5-6 10.3-3.2-5.5Z" fill="#0F9D58" />
          <path d="M6 19.8l3.2-5.5h12L18 19.8H6Z" fill="#4285F4" />
        </svg>
      ),
    };
  }

  if (
    lower.includes('docs.google.com/forms') ||
    lower.includes('forms.gle') ||
    lower.includes('form') ||
    lower.includes('registration') ||
    lower.includes('apply')
  ) {
    return {
      label: 'Google Form',
      category: 'forms',
      iconWrap:
        'bg-white dark:bg-slate-800 border-purple-200 dark:border-purple-800/60 shadow-[0_3px_10px_rgba(114,72,185,0.18)]',
      accentText: 'text-purple-700 dark:text-purple-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M6 2.5h8.2L19.5 7.8V19.5A2 2 0 0 1 17.5 21.5h-11A2 2 0 0 1 4.5 19.5v-15A2 2 0 0 1 6 2.5Z" fill="#7248B9" />
          <path d="M14.2 2.5V7.8H19.5L14.2 2.5Z" fill="#C4B5FD" />
          <circle cx="8.6" cy="11.5" r="0.9" fill="#FFFFFF" />
          <path d="M10.8 11.5h5.2" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8.6" cy="14.3" r="0.9" fill="#FFFFFF" />
          <path d="M10.8 14.3h5.2" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8.6" cy="17.1" r="0.9" fill="#FFFFFF" />
          <path d="M10.8 17.1h3.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  if (lower.includes('attendance') || lower.includes('submit') || lower.includes('report') || lower.includes('check')) {
    return {
      label: 'Submission Portal',
      category: 'forms',
      iconWrap:
        'bg-gradient-to-br from-[#0B4F9C] to-[#2563EB] text-white border-blue-400/40 shadow-[0_3px_10px_rgba(11,79,156,0.24)]',
      accentText: 'text-[#0B4F9C] dark:text-blue-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
          <rect x="5" y="4" width="14" height="17" rx="2.5" />
          <path d="M9 4.5h6a1 1 0 0 0 1-1v0a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v0a1 1 0 0 0 1 1Z" fill="currentColor" stroke="none" />
          <path d="m9 13 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    };
  }

  if (lower.includes('class') || lower.includes('course') || lower.includes('training') || lower.includes('learn')) {
    return {
      label: 'Training Portal',
      category: 'forms',
      iconWrap:
        'bg-gradient-to-br from-[#4F46E5] to-[#6366F1] text-white border-indigo-400/40 shadow-[0_3px_10px_rgba(79,70,229,0.24)]',
      accentText: 'text-indigo-700 dark:text-indigo-400',
      icon: <GraduationCap size={20} strokeWidth={2} />,
    };
  }

  return {
    label: 'Web Portal',
    category: 'forms',
    iconWrap:
      'bg-gradient-to-br from-[#0B4F9C] to-[#1D4ED8] text-white border-blue-400/40 shadow-[0_3px_10px_rgba(11,79,156,0.24)]',
    accentText: 'text-[#0B4F9C] dark:text-blue-400',
    icon: <Globe size={20} strokeWidth={2} />,
  };
}

const LINK_GROUP_META: Record<Exclude<LinkCategory, 'all'>, { title: string; subtitle: string }> = {
  forms: { title: 'Forms & Portals', subtitle: 'Submission & attendance portals' },
  workspace: { title: 'Sheets & Workspaces', subtitle: 'Live team records & documents' },
  social: { title: 'Official Channels', subtitle: 'Team communication & updates' },
};

const LINK_GROUP_ORDER: Exclude<LinkCategory, 'all'>[] = ['forms', 'workspace', 'social'];

export const QuickLinksModal = ({
  links,
  onClose,
}: {
  links: QuickLink[];
  onClose: () => void;
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<LinkCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const displayLinks = links || [];

  const enrichedLinks = React.useMemo(() => {
    return displayLinks.map((link) => {
      const href = link.url.startsWith('http') ? link.url : `https://${link.url}`;
      const meta = getLinkPlatformMeta(link.url, link.name);
      let cleanHost = link.url;
      let cleanPath = '';
      try {
        const parsed = new URL(href);
        cleanHost = parsed.hostname.replace(/^www\./, '');
        cleanPath = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
      } catch {}
      const cleanDisplayUrl = cleanHost + cleanPath;
      return {
        link,
        href,
        meta,
        cleanHost,
        cleanDisplayUrl,
        rowKey: link.id || `${link.name}_${link.url}`,
      };
    });
  }, [displayLinks]);

  const availableCategories = React.useMemo(() => {
    const counts: Record<Exclude<LinkCategory, 'all'>, number> = {
      forms: 0,
      workspace: 0,
      social: 0,
    };
    enrichedLinks.forEach((item) => {
      counts[item.meta.category] += 1;
    });
    const tabs: { id: LinkCategory; label: string; count: number }[] = [
      { id: 'all', label: 'All', count: enrichedLinks.length },
    ];
    if (counts.forms > 0) tabs.push({ id: 'forms', label: 'Portals', count: counts.forms });
    if (counts.workspace > 0) tabs.push({ id: 'workspace', label: 'Sheets & Docs', count: counts.workspace });
    if (counts.social > 0) tabs.push({ id: 'social', label: 'Channels', count: counts.social });
    return tabs;
  }, [enrichedLinks]);

  const filteredLinks = enrichedLinks.filter(({ link, meta }) => {
    const matchesCategory = activeCategory === 'all' || meta.category === activeCategory;
    if (!matchesCategory) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      (link.name && link.name.toLowerCase().includes(term)) ||
      (link.url && link.url.toLowerCase().includes(term)) ||
      meta.label.toLowerCase().includes(term)
    );
  });

  const groupedSections = React.useMemo(() => {
    if (activeCategory !== 'all') {
      return [
        {
          id: activeCategory,
          title: LINK_GROUP_META[activeCategory].title,
          items: filteredLinks,
        },
      ];
    }
    const groups = LINK_GROUP_ORDER.map((categoryKey) => ({
      id: categoryKey,
      title: LINK_GROUP_META[categoryKey].title,
      items: filteredLinks.filter((item) => item.meta.category === categoryKey),
    })).filter((group) => group.items.length > 0);
    return groups;
  }, [activeCategory, filteredLinks]);

  const showSectionHeaders = activeCategory === 'all' && groupedSections.length > 1;

  const handleCopy = async (id: string, url: string) => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  const handleCopyAll = async () => {
    if (filteredLinks.length === 0) return;
    const formatted = filteredLinks
      .map((item, idx) => `${idx + 1}. ${item.link.name}\n${item.href}`)
      .join('\n\n');
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/55 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-links-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-w-xl w-full shadow-[0_24px_64px_rgba(15,23,42,0.22)] overflow-hidden animate-slide-up flex flex-col max-h-[88vh] sm:max-h-[84vh]"
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        </div>

        {/* Clean Architectural Header */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#0B4F9C] text-white flex items-center justify-center shadow-xs shrink-0">
              <LinkIcon size={20} />
            </div>
            <div className="min-w-0">
              <h3
                id="quick-links-modal-title"
                className="text-base sm:text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-slate-100 truncate"
              >
                Official Links Directory
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 mt-0.5 tabular-nums">
                <span className="font-semibold text-[#0B4F9C] dark:text-blue-400">
                  {displayLinks.length} {displayLinks.length === 1 ? 'Resource' : 'Resources'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">Verified portals &amp; workspaces</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close directory"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Category Filter Toolbar */}
        {displayLinks.length > 0 && (
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 space-y-2.5 shrink-0">
            {displayLinks.length > 2 && (
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by link title, platform, or URL..."
                  className="w-full h-11 pl-10 pr-10 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-medium text-[#0F172A] dark:text-slate-100 placeholder-slate-400 outline-none focus:border-[#0B4F9C] focus:ring-2 focus:ring-[#0B4F9C]/15 transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}

            {availableCategories.length > 2 && (
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar">
                {availableCategories.map((tab) => {
                  const isActive = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveCategory(tab.id)}
                      className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          isActive
                            ? 'text-[#0B4F9C] dark:text-blue-400 font-bold'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Structured Directory Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 custom-scrollbar bg-[#F8FAFC]/50 dark:bg-slate-950/30">
          {filteredLinks.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF5FF] dark:bg-blue-950/50 text-[#0B4F9C] dark:text-blue-400 border border-[#D6E6FF] dark:border-blue-800/60 flex items-center justify-center mx-auto">
                <LinkIcon size={22} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100">
                  {searchTerm || activeCategory !== 'all'
                    ? 'No matching resources found'
                    : 'No links published yet'}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {searchTerm || activeCategory !== 'all'
                    ? 'Try clearing your filter or searching with another keyword.'
                    : 'Official team links added by Admin will appear here for instant access.'}
                </p>
              </div>
              {(searchTerm || activeCategory !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setActiveCategory('all');
                  }}
                  className="inline-flex items-center justify-center px-4 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-[#0F172A] dark:text-slate-100 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            groupedSections.map((section) => (
              <section key={section.id} className="space-y-2">
                {showSectionHeaders && (
                  <div className="flex items-center justify-between px-1">
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] dark:text-slate-400">
                      {section.title}
                    </h4>
                    <span className="text-[11px] font-mono font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
                      {section.items.length}
                    </span>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/90 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  {section.items.map(({ link, href, meta, cleanDisplayUrl, rowKey }) => {
                    const isCopied = copiedId === rowKey;

                    return (
                      <div
                        key={rowKey}
                        className="group flex items-start sm:items-center justify-between gap-3 px-3.5 py-3.5 sm:px-4 sm:py-3.5 hover:bg-[#F8FAFF] dark:hover:bg-slate-800/50 transition-colors"
                      >
                        {/* Platform Tile + Scannable Two-Line Directory Info */}
                        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                          <div
                            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 transition-transform duration-150 group-hover:scale-[1.03] ${meta.iconWrap}`}
                          >
                            {meta.icon}
                          </div>

                          <div className="min-w-0 flex-1">
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block text-[14px] sm:text-[15px] font-bold leading-snug text-[#0F172A] dark:text-slate-100 group-hover:text-[#0B4F9C] dark:group-hover:text-blue-400 transition-colors line-clamp-2 break-words"
                            >
                              {link.name}
                            </a>
                            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 mt-1 min-w-0">
                              <span className={`font-semibold shrink-0 ${meta.accentText}`}>
                                {meta.label}
                              </span>
                              <span aria-hidden="true" className="shrink-0 text-slate-300 dark:text-slate-600">
                                ·
                              </span>
                              <span className="font-mono text-[11px] truncate text-slate-500 dark:text-slate-400">
                                {cleanDisplayUrl}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Accessible Action Controls */}
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => handleCopy(rowKey, href)}
                            title={isCopied ? 'Copied to clipboard' : 'Copy link URL'}
                            aria-label={isCopied ? `Copied ${link.name}` : `Copy ${link.name} URL`}
                            className={`min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                              isCopied
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                                : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="hidden sm:inline font-bold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={14} className="shrink-0" />
                                <span className="hidden sm:inline">Copy</span>
                              </>
                            )}
                          </button>

                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Open</span>
                            <ExternalLink size={13} className="shrink-0" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Clean Footer */}
        <div className="px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2.5 text-xs text-[#64748B] dark:text-slate-400 shrink-0">
          <span className="tabular-nums truncate">
            Showing <strong className="font-bold text-[#0F172A] dark:text-slate-200">{filteredLinks.length}</strong> of{' '}
            <strong className="font-bold text-[#0F172A] dark:text-slate-200">{displayLinks.length}</strong> links
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {filteredLinks.length > 1 && (
              <button
                type="button"
                onClick={handleCopyAll}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  copiedAll
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-slate-100'
                }`}
              >
                {copiedAll ? (
                  <>
                    <Check size={13} className="shrink-0" />
                    <span>Copied All</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} className="shrink-0" />
                    <span>Copy All</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0F172A] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Close
            </button>
          </div>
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

  const labelClass =
    'block text-[11px] font-bold text-[#334155] dark:text-slate-300 mb-1.5 tracking-tight';
  const inputClass =
    'w-full h-10 bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-xl px-3 text-xs font-medium text-[#0F172A] dark:text-slate-100 placeholder-slate-400 outline-none focus:border-[#0B4F9C] focus:ring-2 focus:ring-[#0B4F9C]/15 transition-all';

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/55 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-position-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border-t sm:border border-[#CBD5E1] dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-[0_24px_64px_rgba(15,23,42,0.28)] overflow-hidden animate-slide-up"
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-2.5 pb-1 bg-[#072B66] flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/30" aria-hidden="true" />
        </div>

        {/* Branded Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#072B66] via-[#0B4F9C] to-[#1363C6] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-amber-200 flex items-center justify-center shrink-0">
              <Briefcase size={19} />
            </div>
            <div className="min-w-0">
              <h3
                id="apply-position-title"
                className="text-base sm:text-lg font-extrabold tracking-tight truncate"
              >
                Apply for Position
              </h3>
              <p className="text-[11px] text-sky-100/85 truncate">
                Official Unity Earning recruitment &amp; verification form
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Structured Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 bg-[#F8FAFC] dark:bg-slate-950/40 custom-scrollbar">
            {/* Section 1: Personal Identity */}
            <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F1F5F9] dark:border-slate-800">
                <div className="w-7 h-7 rounded-lg bg-[#EEF5FF] dark:bg-blue-950/60 text-[#0B4F9C] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Users size={15} />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-slate-100">
                    1. Personal Identity
                  </h4>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Legal identity &amp; family details
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Full Name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Father&apos;s Name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Father's full name"
                    value={formData.fathersName}
                    onChange={(e) => setFormData({ ...formData, fathersName: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Mother&apos;s Name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Mother's full name"
                    value={formData.mothersName}
                    onChange={(e) => setFormData({ ...formData, mothersName: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Date of Birth <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Age (Years)</label>
                  <input
                    type="text"
                    placeholder="e.g. 22"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className={inputClass}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Marital Status</label>
                  <select
                    value={formData.maritalStatus}
                    onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                    className={inputClass}
                  >
                    <option value="Unmarried">Unmarried</option>
                    <option value="Married">Married</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Do You Have Children?</label>
                  <select
                    value={formData.hasChildren}
                    onChange={(e) => setFormData({ ...formData, hasChildren: e.target.value })}
                    className={inputClass}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Religion</label>
                  <input
                    type="text"
                    placeholder="e.g. Islam"
                    value={formData.religion}
                    onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Nationality</label>
                  <input
                    type="text"
                    placeholder="e.g. Bangladeshi"
                    value={formData.nationality}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Contact, Address & Payout */}
            <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F1F5F9] dark:border-slate-800">
                <div className="w-7 h-7 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CreditCard size={15} />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-slate-100">
                    2. Contact, Address &amp; Payout
                  </h4>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Communication numbers, residential address &amp; payment account
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>
                    Mobile Number <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="01XXXXXXXXX"
                    value={formData.mobileNumber}
                    onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Guardian Mobile Number <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="01XXXXXXXXX"
                    value={formData.parentMobileNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, parentMobileNumber: e.target.value })
                    }
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Email Address <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Payment Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className={inputClass}
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Payment Account Number</label>
                  <input
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={formData.methodNumber}
                    onChange={(e) => setFormData({ ...formData, methodNumber: e.target.value })}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Present Address <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="House / Road / Area / District"
                    value={formData.presentAddress}
                    onChange={(e) => setFormData({ ...formData, presentAddress: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Permanent Address</label>
                  <input
                    type="text"
                    placeholder="Village / Post / Thana / District"
                    value={formData.permanentAddress}
                    onChange={(e) => setFormData({ ...formData, permanentAddress: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Section 3: Education & Occupation */}
            <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F1F5F9] dark:border-slate-800">
                <div className="w-7 h-7 rounded-lg bg-[#EDE9FE] dark:bg-indigo-950/60 text-[#5B21B6] dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <GraduationCap size={15} />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-slate-100">
                    3. Education &amp; Background
                  </h4>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Academic qualification &amp; current profession
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Highest Qualification</label>
                  <input
                    type="text"
                    placeholder="e.g. HSC / Honours / Masters"
                    value={formData.highestQualification}
                    onChange={(e) =>
                      setFormData({ ...formData, highestQualification: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Passing Year</label>
                  <input
                    type="text"
                    placeholder="e.g. 2024"
                    value={formData.passingYear}
                    onChange={(e) => setFormData({ ...formData, passingYear: e.target.value })}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Current Occupation</label>
                  <input
                    type="text"
                    placeholder="e.g. Student / Freelancer / Job Holder"
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Section 4: Availability & Performance Track Record */}
            <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F1F5F9] dark:border-slate-800">
                <div className="w-7 h-7 rounded-lg bg-[#FFF7ED] dark:bg-amber-950/60 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock size={15} />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-slate-100">
                    4. Availability &amp; Experience
                  </h4>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Work schedule &amp; past conversion record
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Any Time Constraint?</label>
                  <select
                    value={formData.timeIssue}
                    onChange={(e) => setFormData({ ...formData, timeIssue: e.target.value })}
                    className={inputClass}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Available Regularly?</label>
                  <select
                    value={formData.regularTime}
                    onChange={(e) => setFormData({ ...formData, regularTime: e.target.value })}
                    className={inputClass}
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Joining Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 6 Months / 1 Year"
                    value={formData.joiningDuration}
                    onChange={(e) => setFormData({ ...formData, joiningDuration: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Total Verified Converts</label>
                  <input
                    type="text"
                    placeholder="e.g. 25"
                    value={formData.totalConverts}
                    onChange={(e) => setFormData({ ...formData, totalConverts: e.target.value })}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Footer Actions */}
          <div className="px-4 py-3.5 sm:px-5 bg-white dark:bg-slate-900 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#475569] dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 min-h-[44px] bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(11,79,156,0.24)] transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Submitting Application...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Submit Application</span>
                </>
              )}
            </button>
          </div>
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
  results = {},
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
  const isLeaderBoard = title.toLowerCase().includes('leader');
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
  const dedupedMembers = React.useMemo(() => deduplicateRankingMembers(members), [members]);
  const dedupedAllLeaders = React.useMemo(() => deduplicateRankingMembers(allLeaders), [allLeaders]);
  const dedupedAllTrainers = React.useMemo(() => deduplicateRankingMembers(allTrainers), [allTrainers]);
  const sortedMembers = [...dedupedMembers].sort((a, b) => (b.score || 0) - (a.score || 0));
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [selectedMember, setSelectedMember] = useState<{ member: RankingMember; rank: number } | null>(null);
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
              <button
                type="button"
                key={m.id}
                onClick={() => setSelectedMember({ member: m, rank: idx + 1 })}
                className={`w-full text-left flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                  idx < 3
                    ? 'bg-[#FFF9E6] hover:bg-[#FEF3C7]/70 border-[#FDE68A]'
                    : 'bg-[#F8FAFC] hover:bg-[#EEF5FF]/60 border-[#E5E7EB]'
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
                    {formatMemberName(m.name, isLeaderBoard ? 'leader' : 'trainer')}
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
              </button>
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

      {selectedMember && (() => {
        const { member, rank } = selectedMember;
        const todayRes = findTodayResult(member);
        const todayConv = todayRes?.submitted ? todayRes.convert || 0 : 0;
        const todayLeads = todayRes?.submitted
          ? (todayRes.lead || 0) + (todayRes.personalLead || 0)
          : 0;
        return (
          <div
            className="fixed inset-0 z-[1050] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedMember(null);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-[#E5E7EB] rounded-t-3xl sm:rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl animate-slide-up"
            >
              <div className="px-5 py-4 border-b border-[#E5E7EB] bg-[#F8FAFC] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#0B4F9C]/25 bg-white shrink-0">
                    <CartoonAvatar src={findAvatar(member.name)} name={member.name} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-base font-extrabold text-[#0F172A] truncate">
                      {formatMemberName(member.name, isLeaderBoard ? 'leader' : 'trainer')}
                    </h4>
                    <div className="flex items-center gap-1.5 text-xs text-[#64748B] font-medium mt-0.5">
                      <span>{isLeaderBoard ? 'Team Leader' : 'Team Trainer'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-[#0B4F9C]">Rank #{rank}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="min-w-[40px] min-h-[40px] rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-white flex items-center justify-center cursor-pointer"
                  aria-label="Close member profile"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="px-5 py-3 divide-y divide-[#E5E7EB]">
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] font-medium">Total Verified Converts</span>
                  <span className="font-mono tabular-nums font-extrabold text-[#0B4F9C]">
                    {member.score || 0}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] font-medium">Today&apos;s Converts</span>
                  <span className="font-mono tabular-nums font-extrabold text-[#047857]">
                    +{todayConv}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] font-medium">Today&apos;s Leads</span>
                  <span className="font-mono tabular-nums font-bold text-[#0F172A]">
                    {todayLeads}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] font-medium">Session Status</span>
                  <span className={`font-semibold ${todayRes?.submitted ? 'text-[#047857]' : 'text-[#64748B]'}`}>
                    {todayRes?.submitted ? 'Submitted' : 'Pending'}
                  </span>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="w-full min-h-[42px] rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        );
      })()}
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

const SOCIAL_PLATFORMS: {
  key: keyof SocialLinks;
  name: string;
  subtitle: string;
  iconWrap: string;
  accentText: string;
  icon: React.ReactNode;
}[] = [
  {
    key: 'facebook',
    name: 'Facebook',
    subtitle: 'Official Page & Community Group',
    iconWrap: 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1877F2] dark:text-blue-400 border-blue-200/80 dark:border-blue-800/60',
    accentText: 'text-[#1877F2] dark:text-blue-400',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.95c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4V11H7.8v3h2.66v8h3.04Z" />
      </svg>
    ),
  },
  {
    key: 'youtube',
    name: 'YouTube',
    subtitle: 'Training Videos & Tutorials',
    iconWrap: 'bg-[#FEF2F2] dark:bg-rose-950/60 text-[#E11D48] dark:text-rose-400 border-rose-200/80 dark:border-rose-800/60',
    accentText: 'text-[#E11D48] dark:text-rose-400',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
        <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81ZM10 15V9l5.2 3-5.2 3Z" />
      </svg>
    ),
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp',
    subtitle: 'Official Community & Support',
    iconWrap: 'bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#16A34A] dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60',
    accentText: 'text-[#15803D] dark:text-emerald-400',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
        <path d="M12.04 2a9.93 9.93 0 0 0-8.6 14.9L2 22l5.25-1.38A9.94 9.94 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.4-5.21-4.6-.15-.21-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.81-.38h.59c.19 0 .44-.07.69.53.26.62.88 2.15.96 2.31.08.15.13.34.02.55-.1.21-.15.34-.3.52-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.31.15.49.13.67-.08.18-.2.78-.91.99-1.22.21-.3.41-.25.69-.15.28.1 1.78.84 2.09.99.3.15.51.23.58.36.08.13.08.76-.16 1.44Z" />
      </svg>
    ),
  },
  {
    key: 'telegram',
    name: 'Telegram',
    subtitle: 'Official Updates & Broadcast Channel',
    iconWrap: 'bg-[#F0F9FF] dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-400 border-sky-200/80 dark:border-sky-800/60',
    accentText: 'text-[#0369A1] dark:text-sky-400',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
        <path d="M21.93 3.24a1 1 0 0 0-1.08-.15L2.6 10.67a1 1 0 0 0 .08 1.88l4.53 1.43 1.72 5.38a1 1 0 0 0 1.66.4l2.58-2.5 4.65 3.43a1 1 0 0 0 1.57-.58l3.15-15.65a1 1 0 0 0-.61-1.22Zm-4.3 4.35-7.61 6.72-.52 3.12-1.15-3.6 9.28-6.24Z" />
      </svg>
    ),
  },
  {
    key: 'tiktok',
    name: 'TikTok',
    subtitle: 'Short Reels & Official Highlights',
    iconWrap: 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-white border-slate-200/90 dark:border-slate-700',
    accentText: 'text-[#0F172A] dark:text-slate-200',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V9.02a6.35 6.35 0 0 0-.96-.08A6.33 6.33 0 0 0 3 15.28 6.33 6.33 0 0 0 9.34 21.6a6.33 6.33 0 0 0 6.34-6.34V8.78a8.26 8.26 0 0 0 4.82 1.55V6.89c-.31 0-.62-.07-.91-.2Z" />
      </svg>
    ),
  },
];

export const SocialLinksModal = ({
  links,
  onClose,
}: {
  links?: SocialLinks;
  onClose: () => void;
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const entries = SOCIAL_PLATFORMS.map((platform) => {
    const rawUrl = links?.[platform.key]?.trim() || '';
    const href = rawUrl ? (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`) : '';
    let cleanUrl = rawUrl;
    if (href) {
      try {
        const parsed = new URL(href);
        const path = parsed.pathname !== '/' ? parsed.pathname : '';
        cleanUrl = parsed.hostname.replace(/^www\./, '') + path;
      } catch {}
    }
    return {
      ...platform,
      rawUrl,
      href,
      cleanUrl,
    };
  }).filter((item) => Boolean(item.href));

  const handleCopy = async (key: string, href: string) => {
    const ok = await copyTextToClipboard(href);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/55 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="social-links-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-w-lg w-full shadow-[0_24px_64px_rgba(15,23,42,0.22)] overflow-hidden animate-slide-up flex flex-col max-h-[88vh] sm:max-h-[84vh]"
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        </div>

        {/* Clean Architectural Header */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#0B4F9C] text-white flex items-center justify-center shadow-xs shrink-0">
              <Globe size={20} />
            </div>
            <div className="min-w-0">
              <h3
                id="social-links-modal-title"
                className="text-base sm:text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-slate-100 truncate"
              >
                Official Social Channels
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 mt-0.5 tabular-nums">
                <span className="font-semibold text-[#0B4F9C] dark:text-blue-400">
                  {entries.length} {entries.length === 1 ? 'Channel' : 'Channels'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">Connect with Unity Earning</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close social channels"
          >
            <X size={18} />
          </button>
        </div>

        {/* Social Platforms List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5 custom-scrollbar bg-white dark:bg-slate-900">
          {entries.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-4">
              <div className="flex items-center justify-center gap-2.5">
                {SOCIAL_PLATFORMS.map((p) => (
                  <div
                    key={p.key}
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${p.iconWrap}`}
                    title={p.name}
                  >
                    {p.icon}
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100">
                  No social links added yet
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Official Facebook, YouTube, WhatsApp, Telegram, and TikTok channels will appear here once published by Admin.
                </p>
              </div>
            </div>
          ) : (
            entries.map((item) => {
              const isCopied = copiedKey === item.key;

              return (
                <div
                  key={item.key}
                  className="group flex items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl bg-[#F8FAFC]/80 dark:bg-slate-800/60 hover:bg-[#F1F6FF] dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 hover:border-[#BFD7F7] dark:hover:border-blue-700 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.04] ${item.iconWrap}`}
                    >
                      {item.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-[#0F172A] dark:text-slate-100 group-hover:text-[#0B4F9C] dark:group-hover:text-blue-400 transition-colors truncate">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 mt-0.5 min-w-0">
                        <span className={`font-semibold shrink-0 ${item.accentText}`}>
                          Official
                        </span>
                        <span aria-hidden="true" className="shrink-0">·</span>
                        <span className="truncate">{item.cleanUrl || item.subtitle}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.key, item.href)}
                      title={isCopied ? 'Copied to clipboard' : `Copy ${item.name} link`}
                      aria-label={isCopied ? `Copied ${item.name}` : `Copy ${item.name} URL`}
                      className={`min-h-[40px] min-w-[40px] sm:px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                        isCopied
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                          : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="hidden sm:inline font-bold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} className="shrink-0" />
                          <span className="hidden sm:inline">Copy</span>
                        </>
                      )}
                    </button>

                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Open</span>
                      <ExternalLink size={13} className="shrink-0" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Clean Footer */}
        <div className="px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/80 flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
            <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Verified social media directory
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0F172A] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Close
          </button>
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
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reward-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/50 rounded-3xl max-w-md w-full shadow-[0_24px_64px_rgba(245,158,11,0.22)] overflow-hidden animate-slide-up flex flex-col"
      >
        {/* Festive Header Banner */}
        <div className="relative bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-6 py-5 text-white shrink-0">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-inner shrink-0">
                <Gift size={24} className="animate-bounce" />
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-extrabold tracking-wider uppercase mb-1 text-amber-100">
                  <Sparkles size={11} /> Exclusive Reward
                </div>
                <h3
                  id="reward-modal-title"
                  className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate drop-shadow-xs"
                >
                  Special Offer &amp; Notice
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="relative p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/70 via-orange-50/30 to-amber-100/40 dark:from-amber-950/35 dark:to-slate-900 border border-amber-200/90 dark:border-amber-900/50 text-[#0F172A] dark:text-slate-100 text-sm leading-relaxed whitespace-pre-wrap max-h-[55vh] overflow-y-auto custom-scrollbar shadow-inner">
            <div className="absolute top-3 right-3 text-amber-400/30 dark:text-amber-500/20 pointer-events-none">
              <Sparkles size={36} />
            </div>
            {text?.trim() ||
              '🎉 Welcome to Unity Earning! Keep working hard, submit your daily results on time, and unlock exclusive bonuses and rewards.'}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs sm:text-sm font-extrabold tracking-wide uppercase shadow-[0_6px_20px_rgba(245,158,11,0.32)] transition-all active:scale-[0.99] cursor-pointer"
          >
            Got It, Thanks!
          </button>
        </div>
      </div>
    </div>
  );
};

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


