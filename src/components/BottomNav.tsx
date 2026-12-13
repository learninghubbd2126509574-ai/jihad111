import React, { useState } from 'react';

export type UserTabType = 'home' | 'submit' | 'sheet' | 'profile' | 'community';

interface BottomNavProps {
  userTab: UserTabType;
  onSelectTab: (tab: UserTabType) => void;
  onOpenQuickLinks: () => void;
  isLinksOpen?: boolean;
  communityActive?: boolean;
  userAvatar?: string;
  userName?: string;
}

interface NavColorTheme {
  activeBg: string;
  activeBar: string;
  activeText: string;
  inactiveIcon: string;
  inactiveText: string;
  hoverBg: string;
}

const HomeIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
      <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  );

const SubmitIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12.75 9a.75.75 0 0 0-1.5 0v2.25H9a.75.75 0 0 0 0 1.5h2.25V15a.75.75 0 0 0 1.5 0v-2.25H15a.75.75 0 0 0 0-1.5h-2.25V9Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  );

const WithdrawIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M2.273 5.625A4.483 4.483 0 0 1 5.25 4.5h13.5c1.141 0 2.183.425 2.977 1.125A3 3 0 0 0 18.75 3H5.25a3 3 0 0 0-2.977 2.625ZM2.273 8.625A4.483 4.483 0 0 1 5.25 7.5h13.5c1.141 0 2.183.425 2.977 1.125A3 3 0 0 0 18.75 6H5.25a3 3 0 0 0-2.977 2.625ZM5.25 9a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h13.5a3 3 0 0 0 3-3v-6a3 3 0 0 0-3-3H15a.75.75 0 0 0-.75.75 2.25 2.25 0 0 1-4.5 0A.75.75 0 0 0 9 9H5.25Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M21 12a2.25 2.25 0 0 0-2.25-2.25H15a3 3 0 1 1-6 0H5.25A2.25 2.25 0 0 0 3 12m18 0v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 9m18 0V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v3" />
    </svg>
  );

const SheetIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0 0 16.5 9h-1.875a1.875 1.875 0 0 1-1.875-1.875V5.25A3.75 3.75 0 0 0 9 1.5H5.625ZM7.5 15a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5A.75.75 0 0 1 7.5 15Zm.75 2.25a.75.75 0 0 0 0 1.5H12a.75.75 0 0 0 0-1.5H8.25Z"
      />
      <path d="M12.971 1.816A5.23 5.23 0 0 1 14.25 5.25v1.875c0 .207.168.375.375.375H16.5a5.23 5.23 0 0 1 3.434 1.279 9.768 9.768 0 0 0-6.963-6.963Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  );

const AllLinksIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.5 6.5A5.5 5.5 0 0 0 4 12a5.5 5.5 0 0 0 5.5 5.5h2a1.25 1.25 0 1 0 0-2.5h-2a3 3 0 1 1 0-6h2a1.25 1.25 0 1 0 0-2.5h-2Zm5 0a1.25 1.25 0 1 0 0 2.5h2a3 3 0 1 1 0 6h-2a1.25 1.25 0 1 0 0 2.5h2A5.5 5.5 0 0 0 20 12a5.5 5.5 0 0 0-5.5-5.5h-2ZM8.25 10.75a1.25 1.25 0 1 0 0 2.5h7.5a1.25 1.25 0 1 0 0-2.5h-7.5Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
    </svg>
  );

const AttendanceIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3A.75.75 0 0 1 18 3v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm8.78 9.28a.75.75 0 1 0-1.06-1.06l-3.47 3.47-1.47-1.47a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l4-4Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5m-9-4.5 2.25 2.25L18 12" />
    </svg>
  );

const ProfileIcon: React.FC<{ filled?: boolean }> = ({ filled }) =>
  filled ? (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]" aria-hidden="true">
      <path d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
    </svg>
  );

const UNIFORM_INACTIVE_ICON = 'text-[#64748B] dark:text-slate-400 group-hover:text-[#334155] dark:group-hover:text-slate-200';
const UNIFORM_INACTIVE_TEXT = 'text-[#64748B] dark:text-slate-400 group-hover:text-[#334155] dark:group-hover:text-slate-200';

const NAV_THEMES: Record<string, NavColorTheme> = {
  home: {
    activeBg: 'bg-[#EEF5FF] dark:bg-blue-950/60',
    activeBar: 'bg-[#0B4F9C]',
    activeText: 'text-[#0B4F9C] dark:text-[#60A5FA]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  submit: {
    activeBg: 'bg-[#E0F2FE] dark:bg-sky-950/50',
    activeBar: 'bg-[#0284C7]',
    activeText: 'text-[#0369A1] dark:text-[#38BDF8]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  withdraw: {
    activeBg: 'bg-[#ECFDF5] dark:bg-emerald-950/50',
    activeBar: 'bg-[#059669]',
    activeText: 'text-[#047857] dark:text-[#34D399]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  sheet: {
    activeBg: 'bg-[#EEF2FF] dark:bg-indigo-950/50',
    activeBar: 'bg-[#4F46E5]',
    activeText: 'text-[#4338CA] dark:text-[#818CF8]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  'all-links': {
    activeBg: 'bg-[#FFFBEB] dark:bg-amber-950/50',
    activeBar: 'bg-[#D97706]',
    activeText: 'text-[#B45309] dark:text-[#FBBF24]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  attendance: {
    activeBg: 'bg-[#F0FDFA] dark:bg-teal-950/50',
    activeBar: 'bg-[#0D9488]',
    activeText: 'text-[#0F766E] dark:text-[#2DD4BF]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  profile: {
    activeBg: 'bg-[#F5F3FF] dark:bg-violet-950/50',
    activeBar: 'bg-[#7C3AED]',
    activeText: 'text-[#6D28D9] dark:text-[#A78BFA]',
    inactiveIcon: UNIFORM_INACTIVE_ICON,
    inactiveText: UNIFORM_INACTIVE_TEXT,
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
};

export const BottomNav: React.FC<BottomNavProps> = ({
  userTab,
  onSelectTab,
  onOpenQuickLinks,
  isLinksOpen,
}) => {
  const [clickedLinkId, setClickedLinkId] = useState<string | null>(null);

  type NavEntry =
    | { kind: 'tab'; id: UserTabType; label: string; renderIcon: (filled: boolean) => React.ReactNode }
    | { kind: 'action'; id: string; label: string; renderIcon: (filled: boolean) => React.ReactNode }
    | { kind: 'link'; id: string; label: string; href: string; renderIcon: (filled: boolean) => React.ReactNode };

  const activeId = isLinksOpen ? 'all-links' : clickedLinkId || userTab;

  const navItems: NavEntry[] = [
    { kind: 'tab', id: 'home', label: 'Home', renderIcon: (f) => <HomeIcon filled={f} /> },
    { kind: 'tab', id: 'submit', label: 'Submit', renderIcon: (f) => <SubmitIcon filled={f} /> },
    {
      kind: 'link',
      id: 'withdraw',
      label: 'Withdraw',
      href: 'https://withdraw-request.vercel.app/',
      renderIcon: (f) => <WithdrawIcon filled={f} />,
    },
    { kind: 'tab', id: 'sheet', label: 'Sheet', renderIcon: (f) => <SheetIcon filled={f} /> },
    { kind: 'action', id: 'all-links', label: 'All Links', renderIcon: (f) => <AllLinksIcon filled={f} /> },
    {
      kind: 'link',
      id: 'attendance',
      label: 'Attendance',
      href: 'https://stl-meetingunity.vercel.app/?report=stl-meeting',
      renderIcon: (f) => <AttendanceIcon filled={f} />,
    },
    { kind: 'tab', id: 'profile', label: 'Profile', renderIcon: (f) => <ProfileIcon filled={f} /> },
  ];

  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeId)
  );
  const activeTheme = NAV_THEMES[activeId] || NAV_THEMES.home;

  const handleLinkClick = (id: string) => {
    setClickedLinkId(id);
    window.setTimeout(() => {
      setClickedLinkId((prev) => (prev === id ? null : prev));
    }, 1000);
  };

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-[180] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-[#E5E7EB] dark:border-slate-800 shadow-[0_-2px_12px_rgba(15,23,42,0.04)] pb-[env(safe-area-inset-bottom)] transition-colors"
    >
      <div className="max-w-2xl mx-auto px-1 sm:px-2">
        <div className="relative h-[54px] flex items-center">
          {/* Sleek Soft-Tint Sliding Indicator */}
          <div
            aria-hidden="true"
            className="absolute inset-y-1 left-0 pointer-events-none transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `${100 / navItems.length}%`,
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
          >
            <div
              className={`relative mx-0.5 sm:mx-1 h-full rounded-xl transition-colors duration-200 overflow-hidden ${activeTheme.activeBg}`}
            >
              <div
                className={`absolute top-0 inset-x-3 h-[2.5px] rounded-b-full ${activeTheme.activeBar}`}
              />
            </div>
          </div>

          {navItems.map((item) => {
            const isActive = activeId === item.id;
            const theme = NAV_THEMES[item.id] || NAV_THEMES.home;

            const innerContent = (
              <>
                <span
                  className={`relative z-10 transition-transform duration-150 ${
                    isActive
                      ? `scale-105 ${theme.activeText}`
                      : `${theme.inactiveIcon} group-hover:scale-105`
                  }`}
                >
                  {item.renderIcon(isActive)}
                </span>
                <span
                  className={`relative z-10 text-[9px] sm:text-[10.5px] tracking-[-0.02em] sm:tracking-normal leading-none mt-1 whitespace-nowrap truncate max-w-full transition-colors duration-150 ${
                    isActive
                      ? `font-bold ${theme.activeText}`
                      : `font-medium ${theme.inactiveText}`
                  }`}
                >
                  {item.label}
                </span>
              </>
            );

            if (item.kind === 'link') {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleLinkClick(item.id)}
                  className={`group relative z-10 flex flex-col items-center justify-center flex-1 min-w-0 h-[46px] px-0.5 rounded-xl transition-colors duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                    isActive ? '' : theme.hoverBg
                  }`}
                >
                  {innerContent}
                </a>
              );
            }

            if (item.kind === 'action') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setClickedLinkId(null);
                    onOpenQuickLinks();
                  }}
                  className={`group relative z-10 flex flex-col items-center justify-center flex-1 min-w-0 h-[46px] px-0.5 rounded-xl transition-colors duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                    isActive ? '' : theme.hoverBg
                  }`}
                >
                  {innerContent}
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setClickedLinkId(null);
                  onSelectTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative z-10 flex flex-col items-center justify-center flex-1 min-w-0 h-[46px] px-0.5 rounded-xl transition-colors duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isActive ? '' : theme.hoverBg
                }`}
              >
                {innerContent}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
