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
  const [selectedProfile, setSelectedProfile] = useState<{
    member: RankedDisplayMember;
    rank?: number;
  } | null>(null);

  useEffect(() => {
    if (!selectedProfile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProfile(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProfile]);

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

        {/* Elite Team Leader & Elite Team Trainer (Balanced Spotlight Bars with Crisp Gradient Borders) */}
        {(eliteLeader || eliteTrainer) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {eliteLeader && (
              <button
                type="button"
                onClick={() => setSelectedProfile({ member: eliteLeader, rank: 1 })}
                className="group relative text-left w-full rounded-2xl p-[2px] bg-gradient-to-r from-[#FBBF24] via-[#60A5FA] to-[#38BDF8] shadow-[0_8px_20px_rgba(11,79,156,0.22)] hover:shadow-[0_10px_26px_rgba(11,79,156,0.32)] transition-all cursor-pointer"
              >
                <div className="w-full rounded-[14px] px-3.5 py-2.5 sm:px-4 sm:py-3 bg-gradient-to-r from-[#072B66] via-[#0B4F9C] to-[#1D6CE0] text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full p-[2px] bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#D97706] shrink-0 shadow-xs">
                      <div className="w-full h-full rounded-full overflow-hidden bg-white">
                        <CartoonAvatar src={findAvatar(eliteLeader.name)} name={eliteLeader.name} />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <EliteLeaderEmblem className="w-4 h-4 shrink-0" />
                        <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-200 truncate">
                          Elite Team Leader
                          {topOverall?.id === eliteLeader.id ? ' · #1' : ''}
                        </span>
                      </div>
                      <div className="text-sm sm:text-[15px] font-extrabold text-white truncate leading-snug mt-0.5">
                        {formatMemberName(eliteLeader.name, 'leader')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right leading-snug">
                      <div className="text-sm sm:text-[15px] font-extrabold font-mono tabular-nums text-white">
                        {eliteLeader.score || 0} Total
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-semibold font-mono tabular-nums text-sky-100/95">
                        +{eliteLeader.result?.convert || 0} Today ·{' '}
                        {eliteLeader.result?.submitted
                          ? (eliteLeader.result.lead || 0) + (eliteLeader.result.personalLead || 0)
                          : eliteLeader.leads ?? 0}{' '}
                        Leads
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      className="text-amber-200/90 group-hover:translate-x-0.5 transition-transform shrink-0"
                    />
                  </div>
                </div>
              </button>
            )}

            {eliteTrainer && (
              <button
                type="button"
                onClick={() => setSelectedProfile({ member: eliteTrainer, rank: 1 })}
                className="group relative text-left w-full rounded-2xl p-[2px] bg-gradient-to-r from-[#FBBF24] via-[#34D399] to-[#2DD4BF] shadow-[0_8px_20px_rgba(4,120,87,0.22)] hover:shadow-[0_10px_26px_rgba(4,120,87,0.32)] transition-all cursor-pointer"
              >
                <div className="w-full rounded-[14px] px-3.5 py-2.5 sm:px-4 sm:py-3 bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#0D9488] text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full p-[2px] bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#D97706] shrink-0 shadow-xs">
                      <div className="w-full h-full rounded-full overflow-hidden bg-white">
                        <CartoonAvatar src={findAvatar(eliteTrainer.name)} name={eliteTrainer.name} />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <EliteTrainerEmblem className="w-4 h-4 shrink-0" />
                        <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-200 truncate">
                          Elite Team Trainer
                          {topOverall?.id === eliteTrainer.id ? ' · #1' : ''}
                        </span>
                      </div>
                      <div className="text-sm sm:text-[15px] font-extrabold text-white truncate leading-snug mt-0.5">
                        {formatMemberName(eliteTrainer.name, 'trainer')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right leading-snug">
                      <div className="text-sm sm:text-[15px] font-extrabold font-mono tabular-nums text-white">
                        {eliteTrainer.score || 0} Total
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-semibold font-mono tabular-nums text-emerald-100/95">
                        +{eliteTrainer.result?.convert || 0} Today ·{' '}
                        {eliteTrainer.result?.submitted
                          ? (eliteTrainer.result.lead || 0) + (eliteTrainer.result.personalLead || 0)
                          : eliteTrainer.leads ?? 0}{' '}
                        Leads
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      className="text-amber-200/90 group-hover:translate-x-0.5 transition-transform shrink-0"
                    />
                  </div>
                </div>
              </button>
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
                      <button
                        type="button"
                        key={member.id}
                        onClick={() => setSelectedProfile({ member, rank: i + 1 })}
                        className="w-full text-left p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF5FF]/70 border border-[#E2E8F0] hover:border-[#BFD7F7] flex items-center justify-between gap-3 transition-colors cursor-pointer"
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
                            <span className="text-[10px] font-bold font-mono tabular-nums text-[#047857] leading-none mb-1">
                              +{result.convert} Today
                            </span>
                          )}
                          <div className="text-sm font-extrabold font-mono tabular-nums text-[#0F172A] leading-tight">
                            Total: {member.score || 0}
                          </div>
                        </div>
                      </button>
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
                      <button
                        type="button"
                        key={member.id}
                        onClick={() => setSelectedProfile({ member, rank: i + 1 })}
                        className="w-full text-left p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#ECFDF5]/70 border border-[#E2E8F0] hover:border-[#A7F3D0] flex items-center justify-between gap-3 transition-colors cursor-pointer"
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
                            <span className="text-[10px] font-bold font-mono tabular-nums text-[#047857] leading-none mb-1">
                              +{result.convert} Today
                            </span>
                          )}
                          <div className="text-sm font-extrabold font-mono tabular-nums text-[#0F172A] leading-tight">
                            Total: {member.score || 0}
                          </div>
                        </div>
                      </button>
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

            {/* Pure 3D Clay-Style Gift Box Shape (No Outer Box or Border) */}
            <button
              type="button"
              onClick={onOpenNotice}
              aria-label="Open Offer Gift Box"
              title="View Offer"
              className="w-12 h-12 bg-transparent border-0 p-0 flex items-center justify-center active:scale-90 transition-transform cursor-pointer focus-visible:outline-none"
            >
              <svg
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
                className="w-11 h-11 animate-gift-wiggle drop-shadow-[0_8px_14px_rgba(190,18,60,0.34)] group-hover:scale-110 transition-transform"
              >
                <defs>
                  {/* Soft 3D Cylindrical Body Gradient */}
                  <linearGradient id="clayBodyGrad" x1="12" y1="30" x2="52" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FF5277" />
                    <stop offset="35%" stopColor="#F42556" />
                    <stop offset="75%" stopColor="#D81242" />
                    <stop offset="100%" stopColor="#9F0B31" />
                  </linearGradient>

                  {/* 3D Top Surface of Lid */}
                  <linearGradient id="clayLidTopGrad" x1="16" y1="15" x2="48" y2="24" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFB8C6" />
                    <stop offset="55%" stopColor="#FF7591" />
                    <stop offset="100%" stopColor="#F43F5E" />
                  </linearGradient>

                  {/* 3D Pillowy Lid Front Rim */}
                  <linearGradient id="clayLidFrontGrad" x1="10" y1="20" x2="54" y2="31" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FF708D" />
                    <stop offset="40%" stopColor="#FA345E" />
                    <stop offset="82%" stopColor="#D91242" />
                    <stop offset="100%" stopColor="#9E0B30" />
                  </linearGradient>

                  {/* Metallic Gold Satin Ribbon Vertical */}
                  <linearGradient id="clayGoldVert" x1="27" y1="18" x2="37" y2="56" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="28%" stopColor="#FDE047" />
                    <stop offset="68%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>

                  {/* Metallic Gold Satin Ribbon Horizontal */}
                  <linearGradient id="clayGoldHoriz" x1="13" y1="42" x2="51" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="35%" stopColor="#FACC15" />
                    <stop offset="75%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>

                  {/* Plush 3D Bow Loop Left */}
                  <radialGradient id="clayBowLeft" cx="35%" cy="35%" r="70%">
                    <stop offset="0%" stopColor="#FEF9C3" />
                    <stop offset="45%" stopColor="#FACC15" />
                    <stop offset="85%" stopColor="#EAB308" />
                    <stop offset="100%" stopColor="#B45309" />
                  </radialGradient>

                  {/* Plush 3D Bow Loop Right */}
                  <radialGradient id="clayBowRight" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="45%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </radialGradient>

                  {/* Bow Center Knot */}
                  <radialGradient id="clayKnotGrad" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="35%" stopColor="#FDE047" />
                    <stop offset="85%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </radialGradient>
                </defs>

                {/* Soft Ambient Ground Shadow */}
                <ellipse cx="32" cy="58.2" rx="17.5" ry="3" fill="#0F172A" fillOpacity="0.18" />

                {/* Floating Golden Sparkle Stars */}
                <path
                  d="M11 10.5L12.1 13.4L15 14.5L12.1 15.6L11 18.5L9.9 15.6L7 14.5L9.9 13.4L11 10.5Z"
                  fill="#FDE047"
                />
                <path
                  d="M54 13L54.8 15.2L57 16L54.8 16.8L54 19L53.2 16.8L51 16L53.2 15.2L54 13Z"
                  fill="#FEF08A"
                />

                {/* 3D Rounded Gift Body */}
                <path
                  d="M13 28H51V48C51 53.2 47.4 56.5 42 56.5H22C16.6 56.5 13 53.2 13 48V28Z"
                  fill="url(#clayBodyGrad)"
                />

                {/* Glossy Vertical Light Reflection on Left Side of Box */}
                <rect x="15.5" y="32" width="4.2" height="21" rx="2.1" fill="#FFFFFF" fillOpacity="0.22" />

                {/* Soft Cast Shadow Next to Ribbons */}
                <rect x="26.5" y="30" width="11" height="26.5" rx="1.5" fill="#7F1D1D" fillOpacity="0.24" />

                {/* Horizontal Wraparound Satin Gold Band */}
                <rect x="13" y="40" width="38" height="6.2" fill="url(#clayGoldHoriz)" />
                <rect x="13" y="40" width="38" height="1.1" fill="#FEF9C3" fillOpacity="0.65" />

                {/* Vertical Wraparound Satin Gold Band */}
                <rect x="27.5" y="29" width="9" height="27.5" rx="1" fill="url(#clayGoldVert)" />
                <rect x="28.6" y="30" width="1.8" height="26.5" fill="#FFFFFF" fillOpacity="0.38" />

                {/* Deep Shadow Directly Under Overhanging 3D Lid */}
                <path
                  d="M13 29.8H51V33.6C44 34.4 20 34.4 13 33.6V29.8Z"
                  fill="#4C0519"
                  fillOpacity="0.34"
                />

                {/* 3D Lid Top Plane (Angled Depth) */}
                <path
                  d="M15.5 18.2C17.2 17.1 20 16.8 32 16.8C44 16.8 46.8 17.1 48.5 18.2L53 21.8H11L15.5 18.2Z"
                  fill="url(#clayLidTopGrad)"
                />

                {/* 3D Pillowy Lid Front Bevel */}
                <rect
                  x="10"
                  y="20.5"
                  width="44"
                  height="10.2"
                  rx="4.2"
                  fill="url(#clayLidFrontGrad)"
                />
                {/* Lid Glossy Top Rim Highlight */}
                <path
                  d="M13.5 21.8H50.5"
                  stroke="#FFE4E6"
                  strokeOpacity="0.72"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />

                {/* Lid Center Gold Ribbon */}
                <path d="M27.3 16.8H36.7L37 20.5V30.7H27V20.5L27.3 16.8Z" fill="url(#clayGoldVert)" />
                <rect x="28.4" y="20.5" width="1.8" height="10.2" fill="#FFFFFF" fillOpacity="0.4" />

                {/* Back Inner Bow Folds (3D Depth) */}
                <path
                  d="M31 18.2C27 11.8 19.8 13.5 21 17.6C22 20.6 27.6 19.8 31 18.2Z"
                  fill="#B45309"
                />
                <path
                  d="M33 18.2C37 11.8 44.2 13.5 43 17.6C42 20.6 36.4 19.8 33 18.2Z"
                  fill="#92400E"
                />

                {/* Draped Ribbon Tails */}
                <path
                  d="M29.8 19.8C27 22.8 23.4 24.4 21.2 26.8L25 27.2C27.4 24.8 29.8 22.5 31.2 20.4Z"
                  fill="#F59E0B"
                />
                <path
                  d="M34.2 19.8C37 22.8 40.6 24.4 42.8 26.8L39 27.2C36.6 24.8 34.2 22.5 32.8 20.4Z"
                  fill="#D97706"
                />

                {/* Left & Right Big Plush 3D Satin Bow Loops */}
                <path
                  d="M30.8 17.8C24.2 6.8 12.2 10.2 14.5 16.8C16.2 21.6 24.8 20.8 30.8 17.8Z"
                  fill="url(#clayBowLeft)"
                  stroke="#FEF9C3"
                  strokeWidth="0.6"
                />
                <path
                  d="M33.2 17.8C39.8 6.8 51.8 10.2 49.5 16.8C47.8 21.6 39.2 20.8 33.2 17.8Z"
                  fill="url(#clayBowRight)"
                  stroke="#FEF08A"
                  strokeWidth="0.6"
                />

                {/* Glossy Highlights on Bow Loops */}
                <path
                  d="M17.5 13.5C19.8 11.4 23.8 12 26.5 14.2"
                  stroke="#FFFFFF"
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M46.5 13.5C44.2 11.4 40.2 12 37.5 14.2"
                  stroke="#FFFFFF"
                  strokeOpacity="0.5"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />

                {/* Plump 3D Center Knot */}
                <ellipse
                  cx="32"
                  cy="17.8"
                  rx="4.6"
                  ry="3.6"
                  fill="url(#clayKnotGrad)"
                  stroke="#FEF9C3"
                  strokeWidth="0.6"
                />
                <circle cx="30.6" cy="16.7" r="1.1" fill="#FFFFFF" fillOpacity="0.85" />
              </svg>
            </button>
          </div>
        </div>
      )}
      {/* Leader / Trainer Profile Overview Modal */}
      {selectedProfile && (() => {
        const { member, rank } = selectedProfile;
        const isLeader = member.type === 'leader';
        const res = member.result?.submitted
          ? member.result
          : results[member.id] ||
            member.result || {
              lead: 0,
              convert: 0,
              personalLead: 0,
              submitted: false,
            };
        const todayTotalLeads = res.submitted
          ? (res.lead || 0) + (res.personalLead || 0)
          : member.leads ?? 0;

        return (
          <div
            className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/55 backdrop-blur-xs animate-fade-in"
            onClick={() => setSelectedProfile(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Member Performance Profile"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 border-t sm:border border-[#E2E8F0] dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-slide-up"
            >
              {/* Top Role Header */}
              <div
                className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                  isLeader
                    ? 'bg-gradient-to-r from-[#EEF5FF] to-[#F8FAFC] border-[#DCE9FF] dark:from-blue-950/60 dark:to-slate-900 dark:border-slate-800'
                    : 'bg-gradient-to-r from-[#ECFDF5] to-[#F8FAFC] border-[#D1FAE5] dark:from-emerald-950/60 dark:to-slate-900 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isLeader ? (
                    <EliteLeaderEmblem className="w-5 h-5 shrink-0" />
                  ) : (
                    <EliteTrainerEmblem className="w-5 h-5 shrink-0" />
                  )}
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider truncate ${
                      isLeader ? 'text-[#0B4F9C] dark:text-blue-300' : 'text-[#047857] dark:text-emerald-300'
                    }`}
                  >
                    {isLeader ? 'Team Leader Profile' : 'Team Trainer Profile'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  aria-label="Close profile"
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-white/80 hover:bg-white dark:bg-slate-800 text-[#64748B] hover:text-[#0F172A] dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Identity Block */}
              <div className="px-5 pt-5 pb-4 flex items-center gap-4 border-b border-[#E5E7EB] dark:border-slate-800">
                <div
                  className={`w-16 h-16 rounded-full p-[2px] shrink-0 bg-gradient-to-br ${
                    isLeader
                      ? 'from-[#F59E0B] via-[#FCD34D] to-[#0B4F9C]'
                      : 'from-[#F59E0B] via-[#34D399] to-[#047857]'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-white ring-2 ring-white dark:ring-slate-900">
                    <CartoonAvatar src={findAvatar(member.name)} name={member.name} />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-extrabold text-[#0F172A] dark:text-slate-100 truncate">
                    {formatMemberName(member.name, member.type)}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400 mt-0.5 font-medium">
                    <span>{isLeader ? 'Team Leader' : 'Team Trainer'}</span>
                    {rank && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-bold text-[#0B4F9C] dark:text-blue-300">
                          Rank #{rank}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className={res.submitted ? 'text-[#047857] font-semibold' : 'text-[#64748B]'}>
                      {res.submitted ? 'Submitted' : 'Pending'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean Metrics List */}
              <div className="px-5 py-4 divide-y divide-[#E5E7EB] dark:divide-slate-800">
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] dark:text-slate-400 font-medium">
                    Total Verified Converts
                  </span>
                  <span
                    className={`font-mono tabular-nums font-extrabold text-base ${
                      isLeader ? 'text-[#0B4F9C] dark:text-blue-300' : 'text-[#047857] dark:text-emerald-400'
                    }`}
                  >
                    {member.score || 0}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] dark:text-slate-400 font-medium">
                    Today&apos;s Session Converts
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-[#047857] dark:text-emerald-400">
                    +{res.convert || 0}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#64748B] dark:text-slate-400 font-medium">
                    Today&apos;s Total Leads
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#0F172A] dark:text-slate-100">
                    {todayTotalLeads}
                  </span>
                </div>
                {res.personalLead > 0 && (
                  <div className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-[#64748B] dark:text-slate-400 font-medium">
                      Today&apos;s Personal Leads
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#0B4F9C] dark:text-blue-300">
                      {res.personalLead}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer Action */}
              <div className="px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-800/50 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProfile(null);
                    if (isLeader) onOpenLeaderRanking();
                    else onOpenTrainerRanking();
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Full Ranking Board</span>
                  <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-[#F1F5F9] dark:bg-slate-800 text-[#475569] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
