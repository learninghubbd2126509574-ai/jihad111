import React, { useState, useEffect, useMemo } from 'react';
import { Send, CheckCircle2, Clock, ChevronDown } from 'lucide-react';
import { InlineCountdown } from './SessionTimer';
import CartoonAvatar from './CartoonAvatar';
import {
  deduplicateMembers,
  normalizeName,
  normalizeWhatsapp,
} from '../utils/helpers';

interface Member {
  id: string;
  name: string;
  type: 'leader' | 'trainer' | 'counsellor';
  whatsapp?: string;
  profilePic?: string;
}

interface Result {
  id?: string;
  memberId: string;
  lead: number;
  convert: number;
  personalLead: number;
  submitted: boolean;
}

interface UserQuickSubmitCardProps {
  currentAuthUser: { fullName: string; whatsapp: string; profilePic?: string; position?: string } | null;
  myMember: Member | null;
  members: Member[];
  results: Record<string, Result>;
  isTimerActive: boolean;
  timerEndTime?: number;
  timeLeft?: number;
  formatTime?: (sec: number) => string;
  onSubmit: (memberId: string, lead: number, convert: number, personalLead: number) => Promise<void>;
  isAdmin?: boolean;
}

export default function UserQuickSubmitCard({
  currentAuthUser,
  myMember,
  members,
  results,
  isTimerActive,
  timerEndTime = 0,
  timeLeft = 0,
  formatTime,
  onSubmit,
  isAdmin = false,
}: UserQuickSubmitCardProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [lead, setLead] = useState<string>('0');
  const [convert, setConvert] = useState<string>('0');
  const [personalLead, setPersonalLead] = useState<string>('0');
  const [hasSubmittedThisSession, setHasSubmittedThisSession] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);

  const eligibleMembers = useMemo(
    () =>
      deduplicateMembers(
        members.filter((m) => m.id && (m.type === 'leader' || m.type === 'trainer')),
        results
      ),
    [members, results]
  );

  const fallbackMemberId = useMemo(() => {
    const cleanWa = normalizeWhatsapp(currentAuthUser?.whatsapp);
    return cleanWa ? `member_${cleanWa}` : '';
  }, [currentAuthUser?.whatsapp]);

  useEffect(() => {
    if (myMember?.id) {
      setSelectedMemberId(myMember.id);
      return;
    }

    if (currentAuthUser) {
      const cleanWa = normalizeWhatsapp(currentAuthUser.whatsapp);
      const cleanName = normalizeName(currentAuthUser.fullName || '');
      const found = eligibleMembers.find(
        (m) =>
          (cleanWa && normalizeWhatsapp(m.whatsapp) === cleanWa) ||
          (cleanName && normalizeName(m.name) === cleanName)
      );
      if (found?.id) {
        setSelectedMemberId(found.id);
        return;
      }
      if (!isAdmin && fallbackMemberId) {
        setSelectedMemberId(fallbackMemberId);
        return;
      }
    }

    if (
      eligibleMembers.length > 0 &&
      (!selectedMemberId || !eligibleMembers.some((m) => m.id === selectedMemberId))
    ) {
      setSelectedMemberId(eligibleMembers[0].id);
    }
  }, [myMember, currentAuthUser, eligibleMembers, selectedMemberId, isAdmin, fallbackMemberId]);

  const effectiveMemberId = selectedMemberId || myMember?.id || fallbackMemberId;
  const activeMember = useMemo(
    () => eligibleMembers.find((m) => m.id === effectiveMemberId) || myMember,
    [eligibleMembers, effectiveMemberId, myMember]
  );

  const currentResult = effectiveMemberId ? results[effectiveMemberId] : undefined;

  useEffect(() => {
    if (currentResult?.submitted) {
      setLead(String(currentResult.lead ?? 0));
      setConvert(String(currentResult.convert ?? 0));
      setPersonalLead(String(currentResult.personalLead ?? 0));
      setHasSubmittedThisSession(true);
    } else {
      setLead('0');
      setConvert('0');
      setPersonalLead('0');
      setHasSubmittedThisSession(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveMemberId, isTimerActive]);

  const isSubmitted = hasSubmittedThisSession || Boolean(currentResult?.submitted);
  const canSubmit = isTimerActive && !submitting && Boolean(effectiveMemberId);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!effectiveMemberId || !isTimerActive || submitting) return;

    const l = Math.max(0, parseInt(lead, 10) || 0);
    const c = Math.max(0, parseInt(convert, 10) || 0);
    const p = Math.max(0, parseInt(personalLead, 10) || 0);

    setSubmitting(true);
    try {
      await onSubmit(effectiveMemberId, l, c, p);
      setHasSubmittedThisSession(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value === '0') {
      e.target.select();
    }
  };

  const displayName = currentAuthUser?.fullName || activeMember?.name || 'Member Account';
  const displayAvatar = currentAuthUser?.profilePic || activeMember?.profilePic;
  const displayRole = currentAuthUser?.position || (activeMember?.type === 'trainer' ? 'Team Trainer' : 'Team Leader');

  return (
    <section
      aria-label="Daily Report Submission"
      className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden"
    >
      {/* Header Band */}
      <div className="px-5 py-4 bg-[#F8FAFC] border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-full overflow-hidden bg-white border border-[#D1D5DB] shrink-0">
            <CartoonAvatar src={displayAvatar} name={displayName} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight truncate">
              Daily Report Submission
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] truncate mt-0.5">
              <span className="font-medium text-[#334155] truncate">{displayName}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{displayRole}</span>
              <span aria-hidden="true">·</span>
              {isSubmitted ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                  <CheckCircle2 size={12} /> Submitted
                </span>
              ) : (
                <span className="font-medium text-[#B45309]">Pending</span>
              )}
            </div>
          </div>
        </div>

        {/* Window Status / Live Countdown */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {isTimerActive ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#D6E6FF] text-[#0B4F9C]">
              <Clock size={14} strokeWidth={2} />
              <span className="text-xs font-medium text-[#475569]">Time Left</span>
              {timerEndTime > 0 ? (
                <InlineCountdown
                  timerActive={isTimerActive}
                  timerEndTime={timerEndTime}
                  className="font-bold font-mono tabular-nums text-sm text-[#0B4F9C]"
                />
              ) : (
                <span className="font-mono tabular-nums font-bold text-sm text-[#0B4F9C]">
                  {formatTime ? formatTime(timeLeft) : '00:00'}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#64748B] text-xs font-medium">
              <Clock size={14} />
              <span>Submission Closed</span>
            </div>
          )}
        </div>
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {isAdmin && eligibleMembers.length > 0 && (
          <div>
            <label
              htmlFor="quick-submit-member-select"
              className="text-xs text-[#475569] font-semibold block mb-1.5"
            >
              Submit On Behalf Of
            </label>
            <div className="relative">
              <select
                id="quick-submit-member-select"
                value={effectiveMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full fintech-input rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] appearance-none pr-9 cursor-pointer min-h-[44px]"
              >
                {eligibleMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.type === 'leader' ? 'Team Leader' : 'Trainer'})
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
              />
            </div>
          </div>
        )}

        {/* Structured Metric Inputs */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-lead-input"
              className="text-xs text-[#475569] font-semibold truncate"
            >
              Total Lead
            </label>
            <input
              id="quick-lead-input"
              type="number"
              min="0"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
              onFocus={handleInputFocus}
              placeholder="0"
              disabled={!isTimerActive}
              className="w-full h-12 rounded-xl bg-[#F8FAFC] border border-[#D1D5DB] focus:bg-white focus:border-[#0B4F9C] focus:ring-2 focus:ring-[#0B4F9C]/15 outline-none px-2 sm:px-3 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#0F172A] text-center transition-colors disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-convert-input"
              className="text-xs text-[#047857] font-semibold truncate"
            >
              Convert
            </label>
            <input
              id="quick-convert-input"
              type="number"
              min="0"
              value={convert}
              onChange={(e) => setConvert(e.target.value)}
              onFocus={handleInputFocus}
              placeholder="0"
              disabled={!isTimerActive}
              className="w-full h-12 rounded-xl bg-[#ECFDF5]/45 border border-[#A7F3D0] focus:bg-white focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15 outline-none px-2 sm:px-3 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#047857] text-center transition-colors disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-personal-input"
              className="text-xs text-[#475569] font-semibold truncate"
            >
              Personal Lead
            </label>
            <input
              id="quick-personal-input"
              type="number"
              min="0"
              value={personalLead}
              onChange={(e) => setPersonalLead(e.target.value)}
              onFocus={handleInputFocus}
              placeholder="0"
              disabled={!isTimerActive}
              className="w-full h-12 rounded-xl bg-[#F8FAFC] border border-[#D1D5DB] focus:bg-white focus:border-[#0B4F9C] focus:ring-2 focus:ring-[#0B4F9C]/15 outline-none px-2 sm:px-3 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#0F172A] text-center transition-colors disabled:opacity-50"
            />
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#64748B]">
            {isSubmitted && isTimerActive ? (
              <span className="text-[#047857] font-medium">
                Report recorded for today&apos;s session. You may update figures before the timer expires.
              </span>
            ) : !isTimerActive ? (
              <span>Reporting is locked until the Admin opens the submission timer.</span>
            ) : (
              <span>Enter today&apos;s verified numbers and submit before the timer ends.</span>
            )}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className={`min-h-[44px] px-6 py-2.5 rounded-xl font-bold text-white text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
              !canSubmit
                ? 'bg-[#94A3B8] cursor-not-allowed opacity-70'
                : isSubmitted
                  ? 'bg-[#0B4F9C] hover:bg-[#094182] cursor-pointer'
                  : 'bg-[#047857] hover:bg-[#065F46] cursor-pointer'
            }`}
          >
            {submitting ? (
              <span>Submitting...</span>
            ) : !isTimerActive ? (
              <span>Window Closed</span>
            ) : isSubmitted ? (
              <>
                <CheckCircle2 size={16} />
                <span>Update Report</span>
              </>
            ) : (
              <>
                <Send size={15} />
                <span>Submit Report</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
