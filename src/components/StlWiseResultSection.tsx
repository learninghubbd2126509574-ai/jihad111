import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Users, ArrowUpRight } from 'lucide-react';
import CartoonAvatar from './CartoonAvatar';
import {
  normalizeName,
  normalizeWhatsapp,
  isRawGeneratedId,
  deduplicateMembers,
  deduplicateStlMembers,
} from '../utils/helpers';

export { normalizeName };

export interface STLMember {
  id: string;
  name: string;
  assignedTLs?: string[];
  createdAt?: any;
  whatsapp?: string;
  profilePic?: string;
  target?: number;
}

export interface Member {
  id: string;
  name: string;
  type: 'leader' | 'trainer' | 'counsellor';
  createdAt?: any;
  profilePic?: string;
  whatsapp?: string;
  score?: number;
  leads?: number;
}

export interface Result {
  id?: string;
  memberId: string;
  lead: number;
  convert: number;
  personalLead: number;
  submitted: boolean;
  updatedAt?: any;
  name?: string;
}

export interface RankingMember {
  id: string;
  name: string;
  score: number;
  leads: number;
  whatsapp?: string;
  profilePic?: string;
}

interface StlWiseResultSectionProps {
  stlMembers: STLMember[];
  registeredUsers?: Array<{
    fullName: string;
    whatsapp: string;
    position: string;
    profilePic?: string;
    score?: number;
  }>;
  teamLeaders: Member[];
  leaderRanking?: RankingMember[];
  results: Record<string, Result>;
}

export function formatStlDisplayName(name: string): string {
  const trimmed = name.trim();
  if (/^stl\b/i.test(trimmed)) {
    return trimmed;
  }
  return `STL ${trimmed}`;
}

export interface TLConvertData {
  id: string;
  name: string;
  convert: number;
  submitted: boolean;
}

export function resolveTLConvertData(
  idOrName: string,
  teamLeaders: Member[],
  leaderRanking: RankingMember[] = [],
  results: Record<string, Result> = {},
  knownMember?: Member
): TLConvertData {
  const rawTarget = (knownMember?.name || idOrName || '').trim();
  const cleanTarget = normalizeName(rawTarget);
  const targetId = knownMember?.id || idOrName;

  const member =
    knownMember ||
    teamLeaders.find((m) => {
      if (m.id === targetId) return true;
      const mWa = normalizeWhatsapp(m.whatsapp);
      const tWa = normalizeWhatsapp(idOrName.replace(/^member_/, ''));
      if (mWa && tWa && mWa === tWa) return true;
      return Boolean(cleanTarget && normalizeName(m.name) === cleanTarget);
    });
  const memberWa = normalizeWhatsapp(member?.whatsapp || knownMember?.whatsapp);
  const memberCleanName = normalizeName(member?.name || rawTarget) || cleanTarget;
  let resolvedName = member?.name || knownMember?.name || idOrName;

  let rankingScore: number | null = null;
  const rankItem = leaderRanking.find((r) => {
    if (r.id === targetId || (member && r.id === member.id)) return true;
    const rWa = normalizeWhatsapp(r.whatsapp);
    if (memberWa && rWa && memberWa === rWa) return true;
    const rClean = normalizeName(r.name);
    return Boolean(memberCleanName && rClean && rClean === memberCleanName);
  });
  if (rankItem && rankItem.score !== undefined && rankItem.score !== null) {
    rankingScore = Number(rankItem.score) || 0;
    if (rankItem.name && !isRawGeneratedId(rankItem.name)) {
      resolvedName = rankItem.name;
    }
  }

  let resultConvert: number | null = null;
  let submitted = false;
  const directResult =
    results[targetId] ||
    (member ? results[member.id] : undefined) ||
    (memberWa ? results[memberWa] || results[`member_${memberWa}`] : undefined);

  if (directResult && directResult.convert !== undefined && directResult.convert !== null) {
    resultConvert = Number(directResult.convert) || 0;
    submitted = Boolean(directResult.submitted);
    if (directResult.name && !isRawGeneratedId(directResult.name)) {
      resolvedName = directResult.name;
    }
  } else {
    const foundInResults = Object.values(results).find((r) => {
      if (r.memberId === targetId || (member && r.memberId === member.id)) return true;
      const rClean = normalizeName((r as any).name || '');
      return Boolean(memberCleanName && rClean && rClean === memberCleanName);
    });
    if (foundInResults && foundInResults.convert !== undefined && foundInResults.convert !== null) {
      resultConvert = Number(foundInResults.convert) || 0;
      submitted = Boolean(foundInResults.submitted);
      if ((foundInResults as any).name && !isRawGeneratedId((foundInResults as any).name)) {
        resolvedName = (foundInResults as any).name;
      }
    }
  }

  // leaderRanking.score already includes today's submitted convert (added by submitResult),
  // so adding resultConvert again double-counted today's submits for STLs.
  const finalConvert =
    rankingScore !== null
      ? rankingScore
      : resultConvert !== null
        ? resultConvert
        : 0;

  return {
    id: member?.id || targetId,
    name: resolvedName,
    convert: finalConvert,
    submitted: submitted || finalConvert > 0,
  };
}

export default function StlWiseResultSection({
  stlMembers,
  registeredUsers = [],
  teamLeaders,
  leaderRanking = [],
  results,
}: StlWiseResultSectionProps) {
  const [expandedStlId, setExpandedStlId] = useState<string | null>(null);

  const dedupedTeamLeaders = useMemo(
    () => deduplicateMembers(teamLeaders, results),
    [teamLeaders, results]
  );

  const allStls = useMemo(
    () => deduplicateStlMembers(stlMembers, registeredUsers),
    [stlMembers, registeredUsers]
  );

  const stlStatsList = useMemo(() => {
    return allStls.map((stl) => {
      const assignedIds = stl.assignedTLs || [];
      let totalConvert = 0;
      const seenTLNames = new Set<string>();
      const tlDetails: Array<{
        id: string;
        name: string;
        profilePic?: string;
        convert: number;
        submitted: boolean;
      }> = [];

      assignedIds.forEach((idOrName, idx) => {
        if (!idOrName || !idOrName.trim()) return;
        const cleanIdOrName = normalizeName(idOrName);
        const waFromRef = normalizeWhatsapp(idOrName.replace(/^(member_|user-)/, ''));

        const rawMatch = teamLeaders.find(
          (m) =>
            m.id === idOrName ||
            (waFromRef && normalizeWhatsapp(m.whatsapp) === waFromRef) ||
            (cleanIdOrName && normalizeName(m.name) === cleanIdOrName)
        );
        const rawClean = rawMatch ? normalizeName(rawMatch.name) : cleanIdOrName;
        const rawWa = rawMatch ? normalizeWhatsapp(rawMatch.whatsapp) : waFromRef;

        const canonicalMember = dedupedTeamLeaders.find(
          (m) =>
            m.id === idOrName ||
            (rawMatch && m.id === rawMatch.id) ||
            (rawWa && normalizeWhatsapp(m.whatsapp) === rawWa) ||
            (rawClean && normalizeName(m.name) === rawClean)
        );

        const rankMatch = leaderRanking.find(
          (r) =>
            !isRawGeneratedId(r.name) &&
            (r.id === idOrName ||
              (rawMatch && r.id === rawMatch.id) ||
              (canonicalMember && r.id === canonicalMember.id) ||
              (rawWa && normalizeWhatsapp(r.whatsapp) === rawWa) ||
              (rawClean && normalizeName(r.name) === rawClean))
        );

        if (!canonicalMember && !rawMatch && !rankMatch) {
          return;
        }

        const effectiveMember = canonicalMember || rawMatch;
        const data = resolveTLConvertData(
          idOrName,
          dedupedTeamLeaders,
          leaderRanking,
          results,
          effectiveMember
        );

        if (!data.name || isRawGeneratedId(data.name)) {
          return;
        }

        const nameKey = normalizeName(data.name || idOrName);
        if (!nameKey || seenTLNames.has(nameKey)) return;

        const matchedRegUser = registeredUsers.find(
          (u) =>
            (rawWa && normalizeWhatsapp(u.whatsapp) === rawWa) ||
            (nameKey && normalizeName(u.fullName) === nameKey)
        );

        seenTLNames.add(nameKey);
        totalConvert += data.convert;
        tlDetails.push({
          id: effectiveMember?.id || idOrName || String(idx),
          name: data.name,
          profilePic:
            effectiveMember?.profilePic || rankMatch?.profilePic || matchedRegUser?.profilePic,
          convert: data.convert,
          submitted: data.submitted,
        });
      });

      const formattedName = formatStlDisplayName(stl.name);

      return {
        stl,
        formattedName,
        totalConvert,
        assignedCount: tlDetails.length,
        tlDetails,
      };
    });
  }, [allStls, teamLeaders, dedupedTeamLeaders, leaderRanking, results, registeredUsers]);

  const sortedStlStats = useMemo(() => {
    return [...stlStatsList].sort((a, b) => {
      if (b.totalConvert !== a.totalConvert) {
        return b.totalConvert - a.totalConvert;
      }
      return a.formattedName.localeCompare(b.formattedName);
    });
  }, [stlStatsList]);

  const maxConvert = useMemo(() => {
    const highest = Math.max(...sortedStlStats.map((s) => s.totalConvert), 1);
    return highest > 0 ? highest : 1;
  }, [sortedStlStats]);

  const grandTotalAllStls = useMemo(() => {
    return sortedStlStats.reduce((sum, s) => sum + s.totalConvert, 0);
  }, [sortedStlStats]);

  const toggleExpand = (id: string) => {
    setExpandedStlId((prev) => (prev === id ? null : id));
  };

  const getPerformanceTier = (convert: number, displayPercent: number, hasTarget: boolean) => {
    if (!hasTarget && convert <= 0) {
      return {
        label: 'Zero',
        textClass: 'text-[#B45309]',
        barClass: 'bg-[#D97706]',
      };
    }

    if (displayPercent >= 75) {
      return {
        label: 'High',
        textClass: 'text-[#047857]',
        barClass: 'bg-[#047857]',
      };
    }

    if (displayPercent >= 40) {
      return {
        label: 'Middle',
        textClass: 'text-[#0B4F9C]',
        barClass: 'bg-[#0B4F9C]',
      };
    }

    return {
      label: 'Low',
      textClass: 'text-[#DC2626]',
      barClass: 'bg-[#DC2626]',
    };
  };

  const activeDesktopStl = useMemo(() => {
    if (!expandedStlId) return null;
    return (
      sortedStlStats.find((item, idx) => (item.stl.id || String(idx)) === expandedStlId) || null
    );
  }, [expandedStlId, sortedStlStats]);

  return (
    <section
      id="stl-wise-result-section"
      aria-label="Senior Team Leader Standings"
      className="space-y-3.5"
    >
      {/* Clean Section Header */}
      <div className="flex items-end justify-between gap-4 pb-2.5 border-b border-[#E5E7EB]">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight truncate">
            Senior Team Leader Standings
          </h2>
          <p className="text-xs text-[#64748B] truncate mt-0.5">
            Live convert totals across assigned Team Leaders
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="block text-[11px] text-[#64748B] font-medium">Grand Total</span>
          <span className="text-base sm:text-lg font-extrabold text-[#047857] font-mono tabular-nums">
            {grandTotalAllStls}{' '}
            <span className="text-xs font-sans font-semibold text-[#64748B]">Convert</span>
          </span>
        </div>
      </div>

      {/* Content */}
      {sortedStlStats.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center">
          <p className="text-xs font-semibold text-[#64748B]">No STL members configured yet</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
            {sortedStlStats.map((item, index) => {
              const stlId = item.stl.id || String(index);
              const isExpanded = expandedStlId === stlId;

              const targetConvert = item.stl.target || 0;
              const hasTarget = targetConvert > 0;
              const rawRatio = hasTarget
                ? Math.round((item.totalConvert / targetConvert) * 100)
                : 0;
              const progressRatio = hasTarget ? Math.min(rawRatio, 100) : 0;
              const graphPercent = hasTarget
                ? progressRatio
                : item.totalConvert > 0
                  ? Math.max(Math.round((item.totalConvert / maxConvert) * 100), 8)
                  : 0;
              const displayPercent = hasTarget
                ? rawRatio
                : item.totalConvert > 0
                  ? graphPercent
                  : 0;
              const perf = getPerformanceTier(item.totalConvert, displayPercent, hasTarget);

              return (
                <div
                  key={stlId}
                  className={`bg-white rounded-2xl border transition-colors flex flex-col justify-between overflow-hidden ${
                    isExpanded
                      ? 'border-[#0B4F9C] shadow-[0_2px_10px_rgba(11,79,156,0.08)]'
                      : 'border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => item.assignedCount > 0 && toggleExpand(stlId)}
                    disabled={item.assignedCount === 0}
                    aria-expanded={isExpanded}
                    className={`w-full p-4 text-left flex flex-col gap-3.5 transition-colors ${
                      item.assignedCount > 0
                        ? 'hover:bg-[#F8FAFC]/70 cursor-pointer'
                        : 'cursor-default'
                    }`}
                  >
                    {/* Top Identity + Rank */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full overflow-hidden bg-[#F4F6F9] border border-[#E5E7EB] shrink-0">
                          <CartoonAvatar src={item.stl.profilePic} name={item.stl.name} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                            <span className="font-bold text-[#0F172A]">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-sans">
                              <Users size={11} />
                              {item.assignedCount} TL
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#0F172A] truncate mt-0.5">
                            {item.formattedName}
                          </h3>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`block text-xl font-extrabold font-mono tabular-nums leading-none ${perf.textClass}`}
                        >
                          {item.totalConvert}
                        </span>
                        <span className="block text-[11px] text-[#64748B] font-medium mt-1">
                          Convert
                        </span>
                      </div>
                    </div>

                    {/* Progress & Target Strip */}
                    <div className="space-y-1.5 pt-2.5 border-t border-[#F1F5F9]">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="text-[#64748B] font-mono tabular-nums truncate">
                          {hasTarget
                            ? `Target ${item.totalConvert}/${targetConvert}`
                            : 'Relative Standing'}
                        </span>
                        <span
                          className={`font-bold font-mono tabular-nums whitespace-nowrap ${perf.textClass}`}
                        >
                          {displayPercent}% · {perf.label}
                        </span>
                      </div>

                      <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${perf.barClass}`}
                          style={{ width: `${graphPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Disclosure Row */}
                    {item.assignedCount > 0 && (
                      <div className="flex items-center justify-between text-xs font-semibold text-[#0B4F9C] pt-0.5">
                        <span>{isExpanded ? 'Hide Team Leaders' : 'View Team Leaders'}</span>
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </div>
                    )}
                  </button>

                  {/* Inline Mobile Breakdown */}
                  {isExpanded && item.tlDetails.length > 0 && (
                    <div className="md:hidden border-t border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3">
                      <div className="flex items-center justify-between text-[11px] text-[#64748B] font-semibold pb-2 border-b border-[#E5E7EB]">
                        <span>Team Leaders Breakdown</span>
                        <span className="font-mono tabular-nums text-[#047857]">
                          {item.tlDetails.map((t) => t.convert).join(' + ')} = {item.totalConvert}
                        </span>
                      </div>
                      <div className="divide-y divide-[#E5E7EB]">
                        {item.tlDetails.map((tl, i) => (
                          <div
                            key={tl.id || i}
                            className="flex items-center justify-between py-2 text-xs gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-6 h-6 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0">
                                <CartoonAvatar src={tl.profilePic} name={tl.name} />
                              </div>
                              <span className="font-medium text-[#0F172A] truncate">
                                {tl.name}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums font-bold text-[#047857] shrink-0">
                              {tl.convert}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Full-Width Assigned Team Leaders Drawer */}
          {activeDesktopStl && activeDesktopStl.tlDetails.length > 0 && (
            <div className="hidden md:block bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] animate-fade-in">
              <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 min-w-0">
                  <ArrowUpRight size={15} className="text-[#0B4F9C] shrink-0" />
                  <h3 className="text-sm font-bold text-[#0F172A] truncate">
                    {activeDesktopStl.formattedName} — Assigned Team Leaders
                  </h3>
                </div>
                <span className="text-xs font-mono tabular-nums font-bold text-[#047857] whitespace-nowrap shrink-0">
                  {activeDesktopStl.tlDetails.map((t) => t.convert).join(' + ')} ={' '}
                  {activeDesktopStl.totalConvert} Convert
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 divide-y divide-x divide-[#E5E7EB]">
                {activeDesktopStl.tlDetails.map((tl, i) => (
                  <div
                    key={tl.id || i}
                    className="flex items-center justify-between px-4 py-3 text-xs gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0">
                        <CartoonAvatar src={tl.profilePic} name={tl.name} />
                      </div>
                      <span className="font-semibold text-[#0F172A] truncate">{tl.name}</span>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-[#047857] shrink-0">
                      {tl.convert}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
