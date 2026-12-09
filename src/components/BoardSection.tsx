import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Pencil,
  X,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import CartoonAvatar from './CartoonAvatar';
import { Member, Result, UserRegistration } from '../types';
import { formatMemberName, normalizeName, normalizeWhatsapp } from '../utils/helpers';

export interface BoardProps {
  title: string;
  icon: React.ReactNode;
  members: Member[];
  results: Record<string, Result>;
  timerActive: boolean;
  onSubmit: (id: string, lead: number, convert: number, personalLead: number) => void;
  accentColor: 'gold' | 'blue';
  approvedUsers?: UserRegistration[];
  isAdmin: boolean;
  currentMemberId: string | null;
  computeUserSubmissionStats?: (userWhatsapp: string, memberId?: string) => any;
  onUpdateTarget?: (id: string, target: number) => void;
  currentAuthUser?: UserRegistration | null;
}

type StatusFilter = 'all' | 'submitted' | 'pending';

export const Board: React.FC<BoardProps> = ({
  title,
  icon,
  members,
  results,
  timerActive,
  onSubmit,
  accentColor,
  approvedUsers,
  isAdmin,
  currentMemberId,
  computeUserSubmissionStats,
  onUpdateTarget,
  currentAuthUser,
}) => {
  const [filter, setFilter] = useState<StatusFilter>('all');

  const submittedCount = useMemo(
    () => members.filter((m) => results[m.id]?.submitted).length,
    [members, results]
  );

  const filteredMembers = useMemo(() => {
    if (filter === 'submitted') return members.filter((m) => results[m.id]?.submitted);
    if (filter === 'pending') return members.filter((m) => !results[m.id]?.submitted);
    return members;
  }, [members, results, filter]);

  return (
    <section aria-label={title} className="space-y-3.5">
      {/* Clean Header with Segmented Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2.5 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`shrink-0 ${
              accentColor === 'gold' ? 'text-[#0B4F9C]' : 'text-[#047857]'
            }`}
          >
            {icon}
          </span>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight truncate">
              {title}
            </h2>
            <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
              {submittedCount} of {members.length} Submitted
            </p>
          </div>
        </div>

        {/* Interactive Filter Segmented Control */}
        {members.length > 0 && (
          <div
            role="group"
            aria-label={`Filter ${title}`}
            className="inline-flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-xl self-start sm:self-auto shrink-0"
          >
            {(
              [
                { id: 'all', label: `All (${members.length})` },
                { id: 'submitted', label: `Submitted (${submittedCount})` },
                { id: 'pending', label: `Pending (${Math.max(0, members.length - submittedCount)})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === opt.id
                    ? 'bg-[#0B4F9C] text-white'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Member Cards */}
      <div className="space-y-3">
        {filteredMembers.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl text-center text-[#64748B] py-10 text-sm font-medium">
            {members.length === 0
              ? 'No members added yet'
              : `No ${filter === 'submitted' ? 'submitted' : 'pending'} members found`}
          </div>
        ) : (
          filteredMembers.map((m: Member) => {
            const rankIdx = members.findIndex((orig) => orig.id === m.id);
            return (
              <MemberCard
                key={m.id}
                member={m}
                result={results[m.id]}
                timerActive={timerActive}
                onSubmit={onSubmit}
                accentColor={accentColor}
                rank={rankIdx >= 0 ? rankIdx + 1 : 1}
                approvedUsers={approvedUsers}
                isAdmin={isAdmin}
                isMe={m.id === currentMemberId}
                computeUserSubmissionStats={computeUserSubmissionStats}
                onUpdateTarget={onUpdateTarget}
                currentAuthUser={currentAuthUser}
              />
            );
          })
        )}
      </div>
    </section>
  );
};

interface MemberCardProps {
  member: Member;
  result: Result | undefined;
  timerActive: boolean;
  onSubmit: (id: string, lead: number, convert: number, personalLead: number) => void;
  accentColor: 'gold' | 'blue';
  rank: number;
  approvedUsers?: UserRegistration[];
  isAdmin: boolean;
  isMe: boolean;
  computeUserSubmissionStats?: (userWhatsapp: string, memberId?: string) => any;
  onUpdateTarget?: (id: string, target: number) => void;
  currentAuthUser?: UserRegistration | null;
}

export const MemberCard: React.FC<MemberCardProps> = ({
  member,
  result,
  timerActive,
  onSubmit,
  accentColor,
  rank,
  approvedUsers,
  isAdmin,
  isMe,
  computeUserSubmissionStats,
  onUpdateTarget,
  currentAuthUser,
}) => {
  const [lead, setLead] = useState<string>('');
  const [convert, setConvert] = useState<string>('');
  const [personalLead, setPersonalLead] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState<string>(member.target?.toString() || '');

  useEffect(() => {
    if (!result || !isEditing) {
      setLead(result?.lead.toString() || '');
      setConvert(result?.convert.toString() || '');
      setPersonalLead(result?.personalLead.toString() || '');
    }
  }, [result, isEditing]);

  useEffect(() => {
    setTargetInput(member.target?.toString() || '');
  }, [member.target]);

  const getPerformanceLabel = (converts: number) => {
    if (converts >= 10) return { label: 'Top Performer', textClass: 'text-[#0B4F9C]' };
    if (converts >= 6) return { label: 'Excellent', textClass: 'text-[#047857]' };
    if (converts >= 3) return { label: 'Good', textClass: 'text-[#047857]' };
    if (converts >= 1) return { label: 'Average', textClass: 'text-[#B45309]' };
    return { label: 'Needs Focus', textClass: 'text-[#DC2626]' };
  };

  const status = result?.submitted ? getPerformanceLabel(result.convert) : null;
  const memberWa = normalizeWhatsapp(member.whatsapp);
  const memberCleanName = normalizeName(member.name);
  const matchedUser = approvedUsers?.find(
    (u) =>
      (memberWa && normalizeWhatsapp(u.whatsapp) === memberWa) ||
      (memberCleanName && normalizeName(u.fullName) === memberCleanName)
  );

  const authWa = normalizeWhatsapp(currentAuthUser?.whatsapp);
  const authCleanName = normalizeName(currentAuthUser?.fullName || '');
  const matchedWa = normalizeWhatsapp(matchedUser?.whatsapp);
  const isActuallyMe = Boolean(
    isMe ||
      (currentAuthUser &&
        ((memberWa && authWa && memberWa === authWa) ||
          (matchedWa && authWa && matchedWa === authWa) ||
          (authCleanName && memberCleanName && authCleanName === memberCleanName)))
  );

  const subStats = computeUserSubmissionStats
    ? computeUserSubmissionStats(matchedUser?.whatsapp || member.whatsapp || '', member.id)
    : null;

  const targetConvert = member.target || 0;
  const totalConverts =
    (member as any).score !== undefined ? (member as any).score : result?.convert || 0;
  const hasTarget = targetConvert > 0;
  const rawRatio = hasTarget ? Math.round((totalConverts / targetConvert) * 100) : 0;
  const progressRatio = hasTarget ? Math.min(rawRatio, 100) : 0;

  const targetBarClass =
    rawRatio >= 80 ? 'bg-[#047857]' : rawRatio >= 40 ? 'bg-[#0B4F9C]' : 'bg-[#D97706]';

  const targetTextClass =
    rawRatio >= 80
      ? 'text-[#047857]'
      : rawRatio >= 40
        ? 'text-[#0B4F9C]'
        : 'text-[#B45309]';

  return (
    <div
      className={`bg-white rounded-2xl border overflow-hidden transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        result?.submitted ? 'border-[#A7F3D0]' : 'border-[#E5E7EB]'
      }`}
    >
      <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Portrait, Name, Metadata, Target */}
        <div className="flex items-start gap-3.5 flex-1 min-w-0">
          <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 bg-[#F4F6F9] border border-[#E5E7EB]">
            <CartoonAvatar
              src={(member as any).profilePic || matchedUser?.profilePic}
              name={member.name}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-bold text-base text-[#0F172A] truncate">
                <span className="font-mono tabular-nums text-xs text-[#64748B] mr-1.5">
                  {String(rank).padStart(2, '0')}
                </span>
                {formatMemberName(member.name, accentColor === 'gold' ? 'leader' : 'trainer')}
              </h3>
              <span
                className={`text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
                  accentColor === 'gold' ? 'text-[#0B4F9C]' : 'text-[#047857]'
                }`}
              >
                {(member as any).score || 0} Total Convert
              </span>
            </div>

            {/* Clean Unboxed Status & Fine Metadata */}
            <div className="text-xs text-[#64748B] flex items-center gap-1.5 flex-wrap">
              {result?.submitted ? (
                <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                  <CheckCircle2 size={12} /> Submitted
                </span>
              ) : (
                <span className="font-medium text-[#64748B]">Not submitted yet</span>
              )}

              {status && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${status.textClass}`}>{status.label}</span>
                </>
              )}

              {(isAdmin || isActuallyMe) && subStats && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#DC2626] font-mono tabular-nums font-medium">
                    <AlertTriangle size={11} /> {subStats.missedDays} Missed
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#B45309] font-mono tabular-nums font-medium">
                    <Wallet size={11} /> ৳{subStats.totalFine}
                  </span>
                </>
              )}
            </div>

            {/* Target Progress Row */}
            <div className="pt-1 max-w-sm">
              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[#64748B] font-medium">Target</span>
                  {hasTarget ? (
                    <span className={`font-mono tabular-nums font-bold ${targetTextClass}`}>
                      {totalConverts}/{targetConvert} ({rawRatio}%)
                    </span>
                  ) : (
                    <span className="text-[#94A3B8]">Not set</span>
                  )}
                </div>

                {isAdmin && onUpdateTarget && !isEditingTarget && (
                  <button
                    type="button"
                    onClick={() => {
                      setTargetInput(member.target?.toString() || '');
                      setIsEditingTarget(true);
                    }}
                    className="text-xs text-[#0B4F9C] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil size={11} /> Set Target
                  </button>
                )}
              </div>

              {hasTarget && (
                <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${targetBarClass}`}
                    style={{ width: `${progressRatio}%` }}
                  />
                </div>
              )}

              {isEditingTarget && (
                <div className="flex items-center gap-2 mt-2 bg-[#F8FAFC] p-2 rounded-xl border border-[#E5E7EB]">
                  <span className="text-xs font-semibold text-[#334155]">Target:</span>
                  <input
                    type="number"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder="0"
                    className="w-16 px-2 py-1 text-xs font-bold font-mono tabular-nums fintech-input rounded-lg text-center"
                    min="0"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateTarget) {
                        onUpdateTarget(member.id, parseInt(targetInput) || 0);
                      }
                      setIsEditingTarget(false);
                    }}
                    className="px-3 py-1.5 text-xs font-bold bg-[#0B4F9C] text-white rounded-lg hover:bg-[#094182] transition-colors cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingTarget(false)}
                    aria-label="Cancel target edit"
                    className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#E5E7EB] text-[#64748B] rounded-lg hover:text-[#0F172A] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Single Hairline Ledger Bar OR Inputs */}
        {result?.submitted && !isEditing ? (
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl flex-1 sm:flex-none overflow-hidden">
              <div className="px-3.5 py-2 text-center min-w-[68px]">
                <span className="block text-[11px] font-medium text-[#64748B]">Lead</span>
                <span className="text-sm font-bold font-mono tabular-nums text-[#0F172A]">
                  {result.lead}
                </span>
              </div>
              <div className="px-3.5 py-2 text-center bg-[#ECFDF5]/60 min-w-[74px]">
                <span className="block text-[11px] font-medium text-[#047857]">Convert</span>
                <span className="text-sm font-bold font-mono tabular-nums text-[#047857]">
                  {result.convert}
                </span>
              </div>
              <div className="px-3.5 py-2 text-center min-w-[72px]">
                <span className="block text-[11px] font-medium text-[#64748B]">Personal</span>
                <span className="text-sm font-bold font-mono tabular-nums text-[#0F172A]">
                  {result.personalLead}
                </span>
              </div>
            </div>

            {timerActive && (isAdmin || isActuallyMe) && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                aria-label="Edit submission"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F8FAFC] hover:bg-[#EEF5FF] border border-[#E5E7EB] hover:border-[#D6E6FF] text-[#475569] hover:text-[#0B4F9C] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Pencil size={16} />
              </button>
            )}
          </div>
        ) : isAdmin || isActuallyMe ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 w-full lg:w-auto shrink-0">
            <div className="grid grid-cols-3 gap-2 flex-1">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-[#64748B] font-semibold">Lead</label>
                <input
                  type="number"
                  value={lead}
                  onChange={(e) => setLead(e.target.value)}
                  disabled={!timerActive}
                  className="w-full sm:w-[70px] h-[42px] fintech-input rounded-xl px-2 text-sm font-bold font-mono tabular-nums text-[#0F172A] text-center disabled:opacity-45"
                  placeholder="0"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-[#047857] font-semibold">Convert</label>
                <input
                  type="number"
                  value={convert}
                  onChange={(e) => setConvert(e.target.value)}
                  disabled={!timerActive}
                  className="w-full sm:w-[70px] h-[42px] bg-[#ECFDF5]/40 border border-[#A7F3D0] focus:bg-white focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15 outline-none rounded-xl px-2 text-sm font-bold font-mono tabular-nums text-[#047857] text-center disabled:opacity-45"
                  placeholder="0"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-[#64748B] font-semibold">Personal</label>
                <input
                  type="number"
                  value={personalLead}
                  onChange={(e) => setPersonalLead(e.target.value)}
                  disabled={!timerActive}
                  className="w-full sm:w-[70px] h-[42px] fintech-input rounded-xl px-2 text-sm font-bold font-mono tabular-nums text-[#0F172A] text-center disabled:opacity-45"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  aria-label="Cancel edit"
                  className="min-w-[42px] h-[42px] rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onSubmit(
                    member.id,
                    parseInt(lead) || 0,
                    parseInt(convert) || 0,
                    parseInt(personalLead) || 0
                  );
                  setIsEditing(false);
                }}
                disabled={!timerActive}
                className="flex-1 sm:flex-none h-[42px] bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold px-5 rounded-xl text-xs transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {isEditing ? 'Update' : 'Submit'}
              </button>
            </div>
          </div>
        ) : (
          <div className="text-xs text-[#94A3B8] font-medium shrink-0">
            Assigned member only
          </div>
        )}
      </div>

      {!timerActive && !result?.submitted && (
        <div className="bg-[#F8FAFC] border-t border-[#E5E7EB] px-4 py-1.5 text-right text-[11px] text-[#64748B] font-medium">
          Submission window is currently closed
        </div>
      )}
    </div>
  );
};
