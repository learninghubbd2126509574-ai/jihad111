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

const FilledHomeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
    <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
  </svg>
);

const FilledSubmitIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12.75 9a.75.75 0 0 0-1.5 0v2.25H9a.75.75 0 0 0 0 1.5h2.25V15a.75.75 0 0 0 1.5 0v-2.25H15a.75.75 0 0 0 0-1.5h-2.25V9Z"
    />
  </svg>
);

const FilledWithdrawIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path d="M2.273 5.625A4.483 4.483 0 0 1 5.25 4.5h13.5c1.141 0 2.183.425 2.977 1.125A3 3 0 0 0 18.75 3H5.25a3 3 0 0 0-2.977 2.625ZM2.273 8.625A4.483 4.483 0 0 1 5.25 7.5h13.5c1.141 0 2.183.425 2.977 1.125A3 3 0 0 0 18.75 6H5.25a3 3 0 0 0-2.977 2.625ZM5.25 9a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h13.5a3 3 0 0 0 3-3v-6a3 3 0 0 0-3-3H15a.75.75 0 0 0-.75.75 2.25 2.25 0 0 1-4.5 0A.75.75 0 0 0 9 9H5.25Z" />
  </svg>
);

const FilledSheetIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0 0 16.5 9h-1.875a1.875 1.875 0 0 1-1.875-1.875V5.25A3.75 3.75 0 0 0 9 1.5H5.625ZM7.5 15a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5A.75.75 0 0 1 7.5 15Zm.75 2.25a.75.75 0 0 0 0 1.5H12a.75.75 0 0 0 0-1.5H8.25Z"
    />
    <path d="M12.971 1.816A5.23 5.23 0 0 1 14.25 5.25v1.875c0 .207.168.375.375.375H16.5a5.23 5.23 0 0 1 3.434 1.279 9.768 9.768 0 0 0-6.963-6.963Z" />
  </svg>
);

const FilledAllLinksIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M9.5 6.5A5.5 5.5 0 0 0 4 12a5.5 5.5 0 0 0 5.5 5.5h2a1.25 1.25 0 1 0 0-2.5h-2a3 3 0 1 1 0-6h2a1.25 1.25 0 1 0 0-2.5h-2Zm5 0a1.25 1.25 0 1 0 0 2.5h2a3 3 0 1 1 0 6h-2a1.25 1.25 0 1 0 0 2.5h2A5.5 5.5 0 0 0 20 12a5.5 5.5 0 0 0-5.5-5.5h-2ZM8.25 10.75a1.25 1.25 0 1 0 0 2.5h7.5a1.25 1.25 0 1 0 0-2.5h-7.5Z"
    />
  </svg>
);

const FilledAttendanceIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3A.75.75 0 0 1 18 3v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm8.78 9.28a.75.75 0 1 0-1.06-1.06l-3.47 3.47-1.47-1.47a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l4-4Z"
    />
  </svg>
);

const FilledProfileIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
    />
  </svg>
);

const NAV_THEMES: Record<string, NavColorTheme> = {
  home: {
    activeBg: 'bg-[#EEF5FF] dark:bg-blue-950/60',
    activeBar: 'bg-[#0B4F9C]',
    activeText: 'text-[#0B4F9C] dark:text-[#60A5FA]',
    inactiveIcon: 'text-[#3B76BA] dark:text-[#60A5FA]',
    inactiveText: 'text-[#475569] dark:text-slate-300',
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  submit: {
    activeBg: 'bg-[#E0F2FE] dark:bg-sky-950/50',
    activeBar: 'bg-[#0284C7]',
    activeText: 'text-[#0369A1] dark:text-[#38BDF8]',
    inactiveIcon: 'text-[#0284C7] dark:text-[#38BDF8]',
    inactiveText: 'text-[#475569] dark:text-slate-300',
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  withdraw: {
    activeBg: 'bg-[#ECFDF5] dark:bg-emerald-950/50',
    activeBar: 'bg-[#059669]',
    activeText: 'text-[#047857] dark:text-[#34D399]',
    inactiveIcon: 'text-[#059669] dark:text-[#34D399]',
    inactiveText: 'text-[#475569] dark:text-slate-300',
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  sheet: {
    activeBg: 'bg-[#EEF2FF] dark:bg-indigo-950/50',
    activeBar: 'bg-[#4F46E5]',
    activeText: 'text-[#4338CA] dark:text-[#818CF8]',
    inactiveIcon: 'text-[#6366F1] dark:text-[#818CF8]',
    inactiveText: 'text-[#475569] dark:text-slate-300',
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  'all-links': {
    activeBg: 'bg-[#FFFBEB] dark:bg-amber-950/50',
    activeBar: 'bg-[#D97706]',
    activeText: 'text-[#B45309] dark:text-[#FBBF24]',
    inactiveIcon: 'text-[#D97706] dark:text-[#FBBF24]',
    inactiveText: 'text-[#475569] dark:text-slate-300',
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  attendance: {
    activeBg: 'bg-[#F0FDFA] dark:bg-teal-950/50',
    activeBar: 'bg-[#0D9488]',
    activeText: 'text-[#0F766E] dark:text-[#2DD4BF]',
    inactiveIcon: 'text-[#0D9488] dark:text-[#2DD4BF]',
    inactiveText: 'text-[#475569] dark:text-slate-300',
    hoverBg: 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
  },
  profile: {
    activeBg: 'bg-[#F1F5F9] dark:bg-slate-800',
    activeBar: 'bg-[#334155]',
    activeText: 'text-[#0F172A] dark:text-white',
    inactiveIcon: 'text-[#475569] dark:text-slate-300',
    inactiveText: 'text-[#475569] dark:text-slate-300',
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
    | { kind: 'tab'; id: UserTabType; label: string; icon: React.ReactNode }
    | { kind: 'action'; id: string; label: string; icon: React.ReactNode }
    | { kind: 'link'; id: string; label: string; href: string; icon: React.ReactNode };

  const activeId = isLinksOpen ? 'all-links' : clickedLinkId || userTab;

  const navItems: NavEntry[] = [
    { kind: 'tab', id: 'home', label: 'Home', icon: <FilledHomeIcon /> },
    { kind: 'tab', id: 'submit', label: 'Submit', icon: <FilledSubmitIcon /> },
    {
      kind: 'link',
      id: 'withdraw',
      label: 'Withdraw',
      href: 'https://withdraw-request.vercel.app/',
      icon: <FilledWithdrawIcon />,
    },
    { kind: 'tab', id: 'sheet', label: 'Sheet', icon: <FilledSheetIcon /> },
    { kind: 'action', id: 'all-links', label: 'All Links', icon: <FilledAllLinksIcon /> },
    {
      kind: 'link',
      id: 'attendance',
      label: 'Attendance',
      href: 'https://stl-meetingunity.vercel.app/?report=stl-meeting',
      icon: <FilledAttendanceIcon />,
    },
    { kind: 'tab', id: 'profile', label: 'Profile', icon: <FilledProfileIcon /> },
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
                  {item.icon}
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
