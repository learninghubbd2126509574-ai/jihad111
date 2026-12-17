import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Crown,
  Trophy,
  GraduationCap,
  Users,
  CheckCircle2,
  BarChart3,
  ArrowRight,
  X,
} from 'lucide-react';
import CartoonAvatar from './CartoonAvatar';
import { Config, Member, Result, UserRegistration } from '../types';
import { formatMemberName, normalizeName } from '../utils/helpers';

export interface RankedDisplayMember {
  id: string;
  name: string;
  type: 'leader' | 'trainer';
  score: number;
  leads?: number;
  result: Result;
}

interface HomeSectionProps {
  stats: {
    leaders: number;
    trainers: number;
    todayLeads: number;
    converts: number;
  };
  config: Config;
  results: Record<string, Result>;
  members?: Member[];
  approvedUsers: UserRegistration[];
  topLeader: RankedDisplayMember | null;
  topTrainer: RankedDisplayMember | null;
  topOverall: RankedDisplayMember | null;
  sortedLeadersByRanking: RankedDisplayMember[];
  sortedTrainersByRanking: RankedDisplayMember[];
  onGoSubmit: () => void;
  onOpenNotice: () => void;
  onOpenLeaderRanking: () => void;
  onOpenTrainerRanking: () => void;
  onOpenOverallStats: () => void;
}


const EliteLeaderEmblem: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="eliteLeaderShield" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1D6CE0" />
        <stop offset="55%" stopColor="#0B4F9C" />
        <stop offset="100%" stopColor="#072B66" />
      </linearGradient>
      <linearGradient id="eliteGoldCrown" x1="8" y1="8" x2="24" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="45%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <path
      d="M16 2.2L27.5 6.8V14.8C27.5 22.1 22.6 27.6 16 29.8C9.4 27.6 4.5 22.1 4.5 14.8V6.8L16 2.2Z"
      fill="url(#eliteLeaderShield)"
      stroke="#FCD34D"
      strokeWidth="1.4"
    />
    <path
      d="M9.4 19.8L8.4 12.6L12.8 15.6L16 10.4L19.2 15.6L23.6 12.6L22.6 19.8H9.4Z"
      fill="url(#eliteGoldCrown)"
      stroke="#FEF3C7"
      strokeWidth="0.7"
      strokeLinejoin="round"
    />
    <rect x="9.6" y="21" width="12.8" height="2" rx="1" fill="url(#eliteGoldCrown)" />
    <circle cx="16" cy="8.5" r="1.1" fill="#FEF3C7" />
  </svg>
);

const EliteTrainerEmblem: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="eliteTrainerCrest" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="55%" stopColor="#047857" />
        <stop offset="100%" stopColor="#064E3B" />
      </linearGradient>
      <linearGradient id="eliteTrainerGold" x1="9" y1="8" x2="23" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <path
      d="M16 2.4L26.8 8.6V21.2L16 29.6L5.2 21.2V8.6L16 2.4Z"
      fill="url(#eliteTrainerCrest)"
      stroke="#A7F3D0"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="14.2" r="5.6" fill="url(#eliteTrainerGold)" stroke="#FEF9C3" strokeWidth="0.8" />
    <path
      d="M16 10.6L17.1 12.9L19.6 13.2L17.8 15L18.2 17.5L16 16.3L13.8 17.5L14.2 15L12.4 13.2L14.9 12.9L16 10.6Z"
      fill="#064E3B"
    />
    <path
      d="M12.2 19.6L10.8 24.4L14.3 22.6L16 24.8L17.7 22.6L21.2 24.4L19.8 19.6"
      stroke="#FDE68A"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const HomeSection: React.FC<HomeSectionProps> = ({
  stats,
  config,
  results,
  members = [],
  approvedUsers,
  topLeader,
  topTrainer,
  topOverall,
  sortedLeadersByRanking,
  sortedTrainersByRanking,
  onOpenNotice,
  onOpenLeaderRanking,
  onOpenTrainerRanking,
  onOpenOverallStats,
}) => {
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [giftDismissed, setGiftDismissed] = useState(false);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }, []);

  const findAvatar = (name: string) => {
    const clean = normalizeName(name);
    if (!clean) return undefined;
    const memberMatch = members.find(
      (m) => normalizeName(m.name) === clean && (m as any).profilePic
    );
    if ((memberMatch as any)?.profilePic) return (memberMatch as any).profilePic as string;
    return approvedUsers.find(
      (u) => normalizeName(u.fullName) === clean
    )?.profilePic;
  };

  const eliteLeader =
    topLeader && topLeader.result?.submitted && topLeader.result?.convert > 0 ? topLeader : null;
  const eliteTrainer =
    topTrainer && topTrainer.result?.submitted && topTrainer.result?.convert > 0 ? topTrainer : null;

  const kpiCards = [
    {
      label: 'Team Leader',
      value: stats.leaders,
      valueColor: 'text-[#0F172A]',
      iconBg: 'bg-[#E6F0FF] text-[#0B4F9C]',
      chevronBg: 'bg-[#EEF5FF] text-[#0B4F9C] group-hover:bg-[#0B4F9C] group-hover:text-white',
      icon: <Crown size={20} strokeWidth={1.9} />,
      onClick: onOpenLeaderRanking,
    },
    {
      label: 'Team Trainer',
      value: stats.trainers,
      valueColor: 'text-[#0F172A]',
      iconBg: 'bg-[#DCFCE7] text-[#047857]',
      chevronBg: 'bg-[#ECFDF5] text-[#047857] group-hover:bg-[#047857] group-hover:text-white',
      icon: <GraduationCap size={20} strokeWidth={1.9} />,
      onClick: onOpenTrainerRanking,
    },
    {
      label: 'Total Lead',
      value: stats.todayLeads,
      valueColor: 'text-[#0F172A]',
      iconBg: 'bg-[#EDE9FE] text-[#6D28D9]',
      chevronBg: 'bg-[#F5F3FF] text-[#6D28D9] group-hover:bg-[#6D28D9] group-hover:text-white',
      icon: <Users size={20} strokeWidth={1.9} />,
      onClick: onOpenOverallStats,
    },
    {
      label: 'Total Convert',
      value: stats.converts,
      valueColor: 'text-[#0F172A]',
      iconBg: 'bg-[#FFEDD5] text-[#EA580C]',
      chevronBg: 'bg-[#FFF7ED] text-[#EA580C] group-hover:bg-[#EA580C] group-hover:text-white',
      icon: <CheckCircle2 size={20} strokeWidth={1.9} />,
      onClick: onOpenOverallStats,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      {/* Continuous 20s Corporate Showcase Video Loop */}
      <section
        aria-label="Unity Earning Corporate Video Showcase"
        className="relative w-full h-[144px] sm:h-[172px] md:h-[192px] lg:h-[212px] rounded-2xl overflow-hidden bg-[#07162E] border-[3px] border-[#0B4F9C]/40 dark:border-sky-400/45 ring-1 ring-[#0B4F9C]/15 dark:ring-sky-300/20 shadow-[0_8px_24px_rgba(11,79,156,0.14)]"
      >
        <img
          src="/assets/home-banner-poster.jpg"
          alt="Unity Earning corporate team showcase"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[center_36%] select-none pointer-events-none"
          draggable={false}
        />
        <video
          ref={heroVideoRef}
          src="/assets/home-banner-loop.mp4"
          poster="/assets/home-banner-poster.jpg"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-label="Corporate employees working in office continuous showcase"
          onCanPlay={(e) => {
            const vid = e.currentTarget;
            vid.muted = true;
            if (vid.paused) {
              vid.play().catch(() => {});
            }
          }}
          className="relative z-10 w-full h-full object-cover object-[center_36%] select-none pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 rounded-[13px] ring-1 ring-inset ring-white/45 bg-gradient-to-t from-slate-950/15 via-transparent to-transparent pointer-events-none"
        />
      </section>

      <section className="space-y-3.5 sm:space-y-4">
        {/* 4 Slim KPI Summary Cards (2x2 on mobile/tablet, 4-col on desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {kpiCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group text-left bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-xl px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_12px_rgba(15,23,42,0.07)] transition-all flex flex-col justify-between gap-1 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <span className="text-[11px] sm:text-xs font-semibold text-[#64748B] leading-tight whitespace-nowrap">
                  {card.label}
                </span>
                <ChevronRight
                  size={13}
                  strokeWidth={2.2}
                  className="text-[#94A3B8] group-hover:text-[#0B4F9C] shrink-0 transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className={`text-lg sm:text-xl font-extrabold font-mono tabular-nums leading-none ${card.valueColor}`}
                >
                  {card.value}
                </span>
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 [&>svg]:w-4 [&>svg]:h-4 ${card.iconBg}`}
                >
                  {card.icon}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Elite Team Leader & Elite Team Trainer (Compact Premium Highlight) */}
        {(eliteLeader || eliteTrainer) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {eliteLeader && (
              <div className="relative overflow-hidden rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5 bg-gradient-to-br from-[#071630] via-[#0B2859] to-[#113E82] border border-[#F59E0B]/45 shadow-[0_10px_26px_rgba(7,22,48,0.22),inset_0_1px_0_rgba(253,230,138,0.22)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FCD34D]/85 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#F59E0B]/15 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -left-8 w-28 h-28 rounded-full bg-[#3B82F6]/20 blur-2xl"
                />
                <div className="relative shrink-0">
                  <div className="w-13 h-13 rounded-full p-[2px] bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#D97706] shadow-[0_4px_14px_rgba(245,158,11,0.35)]">
                    <div className="w-full h-full rounded-full overflow-hidden bg-white ring-[1.5px] ring-[#0B2859]">
                      <CartoonAvatar src={findAvatar(eliteLeader.name)} name={eliteLeader.name} />
                    </div>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#092047] border border-[#FCD34D]/75 shadow-md flex items-center justify-center">
                    <EliteLeaderEmblem className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="relative flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#FDE68A] uppercase tracking-wider flex items-center gap-1.5">
                      <EliteLeaderEmblem className="w-4 h-4 shrink-0" />
                      <span>Elite Team Leader</span>
                    </span>
                    {topOverall?.id === eliteLeader.id && (
                      <span className="text-[10px] font-extrabold text-[#FCD34D] tracking-wide whitespace-nowrap">
                        ★ Overall #1
                      </span>
                    )}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
                    {formatMemberName(eliteLeader.name, 'leader')}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] sm:text-xs font-mono tabular-nums">
                    <span className="text-[#93C5FD] font-bold whitespace-nowrap">
                      Total: {eliteLeader.score || 0}
                    </span>
                    <span aria-hidden="true" className="text-white/30">·</span>
                    <span className="text-[#6EE7B7] font-bold whitespace-nowrap">
                      Today: {eliteLeader.result?.convert || 0}
                    </span>
                    <span aria-hidden="true" className="text-white/30">·</span>
                    <span className="text-[#E2E8F0] font-medium whitespace-nowrap">
                      Leads: {eliteLeader.result?.submitted ? (eliteLeader.result.lead || 0) + (eliteLeader.result.personalLead || 0) : (eliteLeader.leads ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {eliteTrainer && (
              <div className="relative overflow-hidden rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5 bg-gradient-to-br from-[#04241C] via-[#063E30] to-[#095C46] border border-[#FCD34D]/40 shadow-[0_10px_26px_rgba(4,36,28,0.22),inset_0_1px_0_rgba(167,243,208,0.2)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FCD34D]/80 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#10B981]/20 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -left-8 w-28 h-28 rounded-full bg-[#F59E0B]/12 blur-2xl"
                />
                <div className="relative shrink-0">
                  <div className="w-13 h-13 rounded-full p-[2px] bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#10B981] shadow-[0_4px_14px_rgba(16,185,129,0.32)]">
                    <div className="w-full h-full rounded-full overflow-hidden bg-white ring-[1.5px] ring-[#063E30]">
                      <CartoonAvatar src={findAvatar(eliteTrainer.name)} name={eliteTrainer.name} />
                    </div>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#053126] border border-[#FDE68A]/75 shadow-md flex items-center justify-center">
                    <EliteTrainerEmblem className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="relative flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#A7F3D0] uppercase tracking-wider flex items-center gap-1.5">
                      <EliteTrainerEmblem className="w-4 h-4 shrink-0" />
                      <span>Elite Team Trainer</span>
                    </span>
                    {topOverall?.id === eliteTrainer.id && (
                      <span className="text-[10px] font-extrabold text-[#FCD34D] tracking-wide whitespace-nowrap">
                        ★ Overall #1
                      </span>
                    )}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
                    {formatMemberName(eliteTrainer.name, 'trainer')}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] sm:text-xs font-mono tabular-nums">
                    <span className="text-[#6EE7B7] font-bold whitespace-nowrap">
                      Total: {eliteTrainer.score || 0}
                    </span>
                    <span aria-hidden="true" className="text-white/30">·</span>
                    <span className="text-[#FDE68A] font-bold whitespace-nowrap">
                      Today: {eliteTrainer.result?.convert || 0}
                    </span>
                    <span aria-hidden="true" className="text-white/30">·</span>
                    <span className="text-[#E2E8F0] font-medium whitespace-nowrap">
                      Leads: {eliteTrainer.result?.submitted ? (eliteTrainer.result.lead || 0) + (eliteTrainer.result.personalLead || 0) : (eliteTrainer.leads ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top 3 Team Leaders & Top 3 Team Trainers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Top 3 Team Leaders Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_4px_16px_rgba(15,23,42,0.05)] flex flex-col">
            <div className="bg-gradient-to-r from-[#072B66] via-[#0B4F9C] to-[#1363C6] px-4 py-3 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 min-w-0">
                <BarChart3 size={17} className="shrink-0 text-white/90" />
                <h3 className="text-sm sm:text-base font-bold truncate">
                  Top 3 Team Leaders
                </h3>
              </div>
              <button
                type="button"
                onClick={onOpenLeaderRanking}
                className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              >
                <span>Board</span>
                <ArrowRight size={12} />
              </button>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-center">
              {sortedLeadersByRanking.length > 0 ? (
                <div className="space-y-2">
                  {sortedLeadersByRanking.slice(0, 3).map((member, i) => {
                    const result = member.result?.submitted
                      ? member.result
                      : results[member.id] ||
                        member.result || {
                          lead: 0,
                          convert: 0,
                          personalLead: 0,
                          submitted: false,
                        };
                    return (
                      <div
                        key={member.id}
                        className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 text-center font-mono tabular-nums text-xs font-bold text-[#0B4F9C]">
                            #{i + 1}
                          </span>
                          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#E2E8F0] shrink-0 bg-white">
                            <CartoonAvatar src={findAvatar(member.name)} name={member.name} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#0F172A] truncate">
                              {formatMemberName(member.name, 'leader')}
                            </div>
                            <div className="text-[11px] text-[#64748B]">Team Leader</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 flex flex-col items-end">
                          {result.convert > 0 && (
                            <span className="text-[10px] font-bold font-mono tabular-nums text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5 rounded-md leading-none mb-1">
                              +{result.convert} Today
                            </span>
                          )}
                          <div className="text-sm font-extrabold font-mono tabular-nums text-[#0F172A] leading-tight">
                            Total: {member.score || 0}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[#EEF5FF] text-[#0B4F9C] flex items-center justify-center mb-3 border border-[#D6E6FF]">
                    <Trophy size={30} strokeWidth={1.6} />
                  </div>
                  <p className="text-sm font-bold text-[#0F172A]">No Team Leaders Found</p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Keep working hard to reach the top!
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Top 3 Team Trainers Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_4px_16px_rgba(15,23,42,0.05)] flex flex-col">
            <div className="bg-gradient-to-r from-[#054E3A] via-[#047857] to-[#059669] px-4 py-3 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 min-w-0">
                <Users size={17} className="shrink-0 text-white/90" />
                <h3 className="text-sm sm:text-base font-bold truncate">
                  Top 3 Team Trainers
                </h3>
              </div>
              <button
                type="button"
                onClick={onOpenTrainerRanking}
                className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              >
                <span>Board</span>
                <ArrowRight size={12} />
              </button>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-center">
              {sortedTrainersByRanking.length > 0 ? (
                <div className="space-y-2">
                  {sortedTrainersByRanking.slice(0, 3).map((member, i) => {
                    const result = member.result?.submitted
                      ? member.result
                      : results[member.id] ||
                        member.result || {
                          lead: 0,
                          convert: 0,
                          personalLead: 0,
                          submitted: false,
                        };
                    return (
                      <div
                        key={member.id}
                        className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 text-center font-mono tabular-nums text-xs font-bold text-[#047857]">
                            #{i + 1}
                          </span>
                          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#E2E8F0] shrink-0 bg-white">
                            <CartoonAvatar src={findAvatar(member.name)} name={member.name} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#0F172A] truncate">
                              {formatMemberName(member.name, 'trainer')}
                            </div>
                            <div className="text-[11px] text-[#64748B]">Team Trainer</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 flex flex-col items-end">
                          {result.convert > 0 && (
                            <span className="text-[10px] font-bold font-mono tabular-nums text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5 rounded-md leading-none mb-1">
                              +{result.convert} Today
                            </span>
                          )}
                          <div className="text-sm font-extrabold font-mono tabular-nums text-[#0F172A] leading-tight">
                            Total: {member.score || 0}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mb-3 border border-[#A7F3D0]">
                    <GraduationCap size={30} strokeWidth={1.6} />
                  </div>
                  <p className="text-sm font-bold text-[#0F172A]">No Team Trainers Found</p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Your performance will be displayed here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dismissible Borderless Floating Gift Box Shape (Bottom-Right Corner) */}
      {!giftDismissed && (
        <div className="fixed right-3.5 sm:right-6 bottom-20 sm:bottom-22 z-[170] animate-slide-up">
          <div className="relative group">
            {/* Subtle Dismiss Close Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGiftDismissed(true);
              }}
              aria-label="Close gift box"
              title="Close"
              className="absolute -top-1 -right-1 z-10 w-4 h-4 rounded-full bg-white/95 hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={9} strokeWidth={2.75} />
            </button>

            {/* Pure Gift Box Shape (No Outer Box or Border) */}
            <button
              type="button"
              onClick={onOpenNotice}
              aria-label="Open Offer Gift Box"
              title="View Offer"
              className="w-10 h-10 bg-transparent border-0 p-0 flex items-center justify-center active:scale-90 transition-transform cursor-pointer focus-visible:outline-none"
            >
              <svg
                viewBox="0 0 40 40"
                fill="none"
                aria-hidden="true"
                className="w-9 h-9 animate-gift-wiggle drop-shadow-[0_4px_10px_rgba(15,23,42,0.28)] group-hover:scale-110 transition-transform"
              >
                <defs>
                  <linearGradient id="giftBodyGrad" x1="8" y1="18" x2="32" y2="36" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FB7185" />
                    <stop offset="55%" stopColor="#E11D48" />
                    <stop offset="100%" stopColor="#BE123C" />
                  </linearGradient>
                  <linearGradient id="giftLidGrad" x1="6" y1="12" x2="34" y2="19" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDA4AF" />
                    <stop offset="50%" stopColor="#F43F5E" />
                    <stop offset="100%" stopColor="#E11D48" />
                  </linearGradient>
                  <linearGradient id="giftRibbonGrad" x1="16" y1="6" x2="24" y2="36" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="55%" stopColor="#FACC15" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                </defs>
                {/* Bow Left & Right Loops */}
                <path
                  d="M20 12.2C17.2 7.5 11.4 7.6 11.6 11.1C11.8 13.7 16.3 13.4 20 12.2Z"
                  fill="url(#giftRibbonGrad)"
                />
                <path
                  d="M20 12.2C22.8 7.5 28.6 7.6 28.4 11.1C28.2 13.7 23.7 13.4 20 12.2Z"
                  fill="url(#giftRibbonGrad)"
                />
                {/* Box Body */}
                <rect x="7.5" y="18.2" width="25" height="16.8" rx="3" fill="url(#giftBodyGrad)" />
                {/* Lid Shadow */}
                <rect x="7.5" y="18.2" width="25" height="2.4" fill="#9F1239" fillOpacity="0.28" />
                {/* Box Lid */}
                <rect x="5.5" y="12.2" width="29" height="6.6" rx="2.2" fill="url(#giftLidGrad)" />
                {/* Vertical Gold Ribbon */}
                <rect x="17.6" y="12.2" width="4.8" height="22.8" rx="0.8" fill="url(#giftRibbonGrad)" />
                {/* Horizontal Gold Ribbon Accent on Body */}
                <rect x="7.5" y="25.2" width="25" height="3.2" fill="url(#giftRibbonGrad)" fillOpacity="0.92" />
                {/* Center Ribbon Knot */}
                <circle cx="20" cy="12" r="2.2" fill="#FEF08A" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
