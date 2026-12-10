import { auth } from '../firebase';
import { OperationType, Result } from '../types';

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  showMsg?: (m: string, t?: 'success' | 'error' | 'info') => void
) {
  const err = error as any;
  const message = err?.message || String(error);
  const code = err?.code || '';

  if (
    code === 'unavailable' ||
    code === 'resource-exhausted' ||
    message.includes('unavailable') ||
    message.includes('offline') ||
    message.includes('Quota exceeded') ||
    message.includes('Could not reach Cloud Firestore')
  ) {
    console.warn('Firestore operating in offline/quota-safe fallback mode:', message);
    return;
  }

  const errInfo = {
    error: message,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (showMsg) {
    if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
      showMsg('Permission Denied', 'error');
    } else {
      showMsg(`System Error: ${message}`, 'error');
    }
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    textArea.remove();
    return successful;
  } catch (err) {
    console.error('Fallback copy failed:', err);
    return false;
  }
}

/**
 * Compresses an uploaded image using an offscreen HTML5 Canvas.
 * Keeps PNG transparency intact for brand logos (`image/png`) or encodes JPEG for profile photos.
 */
export function compressImageFile(
  file: File,
  maxEdge = 256,
  outputType: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.86
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image'));
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed =
          outputType === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function generateResultExportText(
  leaders: any[],
  trainers: any[],
  results: Record<string, Result>,
  options: {
    scope: 'all' | 'leaders' | 'trainers';
    formatType: 'compact' | 'detailed' | 'bangla';
    onlySubmitted: boolean;
    includeHeader: boolean;
  }
): string {
  const { scope, formatType, onlySubmitted, includeHeader } = options;

  const filterList = (list: any[]) => {
    if (!onlySubmitted) return list;
    return list.filter((m) => {
      const res = results[m.id] || m.result;
      return res?.submitted || res?.convert > 0 || res?.lead > 0 || res?.personalLead > 0;
    });
  };

  const formatLine = (m: any, index: number) => {
    const res = results[m.id] || m.result || { convert: 0, lead: 0, personalLead: 0 };
    const c = res.convert || 0;
    const l = res.lead || 0;
    const p = res.personalLead || 0;

    if (formatType === 'compact') {
      return `${index + 1}. ${m.name} - C: ${c}, L: ${l}, P: ${p}`;
    }
    if (formatType === 'detailed') {
      return `${index + 1}. ${m.name} - Convert: ${c} | Lead: ${l} | Personal: ${p}`;
    }
    if (formatType === 'bangla') {
      return `${index + 1}. ${m.name} - কনভার্ট: ${c} | লিড: ${l} | পার্সোনাল: ${p}`;
    }
    return `${index + 1}. ${m.name} - C: ${c}, L: ${l}, P: ${p}`;
  };

  const lines: string[] = [];

  if (scope === 'all' || scope === 'leaders') {
    const filteredLeaders = filterList(leaders);
    if (includeHeader) {
      lines.push('👑 TEAM LEADERS RESULT:');
    }
    if (filteredLeaders.length > 0) {
      filteredLeaders.forEach((m, idx) => lines.push(formatLine(m, idx)));
    } else {
      lines.push(formatType === 'bangla' ? 'কোনো লিডার রেজাল্ট জমা দেয়নি' : 'No Team Leader results submitted');
    }
  }

  if (scope === 'all' || scope === 'trainers') {
    const filteredTrainers = filterList(trainers);
    if (includeHeader) {
      lines.push('🎓 TEAM TRAINERS RESULT:');
    }
    if (filteredTrainers.length > 0) {
      filteredTrainers.forEach((m, idx) => lines.push(formatLine(m, idx)));
    } else {
      lines.push(formatType === 'bangla' ? 'কোনো ট্রেনার রেজাল্ট জমা দেয়নি' : 'No Team Trainer results submitted');
    }
  }

  return lines.join('\n');
}

export function formatMemberName(name: string, type: 'leader' | 'trainer' | string): string {
  if (!name) return '';
  const trimmed = name.trim().replace(/\s+/g, ' ');
  const lower = trimmed.toLowerCase();
  if (type === 'leader' || type === 'Team Leader') {
    if (/^(tl|team leader)[\s\-.:]+/i.test(lower)) return trimmed;
    return `TL ${trimmed}`;
  }
  if (type === 'trainer' || type === 'Team Trainer') {
    if (/^(tr|trainer|team trainer)[\s\-.:]+/i.test(lower)) return trimmed;
    return `TR ${trimmed}`;
  }
  return trimmed;
}

const smallCapsMap: Record<string, string> = {
  'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ғ': 'f', 'ɢ': 'g', 'ʜ': 'h',
  'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n', 'ᴏ': 'o', 'ᴘ': 'p',
  'ǫ': 'q', 'ʀ': 'r', 's': 's', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u', 'ᴠ': 'v', 'ᴡ': 'w',
  'x': 'x', 'ʏ': 'y', 'ᴢ': 'z'
};

export function normalizeName(name: string): string {
  if (!name) return '';
  let s = name.toLowerCase();
  s = s.split('').map(c => smallCapsMap[c] || c).join('');
  s = s.replace(/[^\p{L}\p{N}\s.\-]/gu, '').replace(/\s+/g, ' ').trim();
  const rolePrefixRegex = /^(senior\s+team\s+leader|team\s+leader|team\s+trainer|senior\s+tl|sr\.?\s*tl|stl|tl|tr|trainer)[\s.\-]+/i;
  while (rolePrefixRegex.test(s)) {
    s = s.replace(rolePrefixRegex, '').trim();
  }
  return s
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeWhatsapp(wa?: string): string {
  if (!wa) return '';
  const clean = wa.replace(/[\s\-()]/g, '');
  return clean.replace(/^\+?88(?=01\d{9}$)/, '');
}

export function isRawGeneratedId(val?: string): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  return /^(doc_[a-z0-9_]+|user-[\w+-]+|member_[\w+-]+)$/i.test(trimmed);
}

function hasConflictingWhatsapp(a?: string, b?: string): boolean {
  const waA = normalizeWhatsapp(a);
  const waB = normalizeWhatsapp(b);
  return Boolean(waA && waB && waA !== waB);
}

export function deduplicateMembers<
  T extends {
    id: string;
    name: string;
    type?: string;
    whatsapp?: string;
    profilePic?: string;
    target?: number;
    score?: number;
    leads?: number;
    createdAt?: any;
  }
>(list: T[], results?: Record<string, { submitted?: boolean }>, preserveDistinctTypes = true): T[] {
  const deduped: T[] = [];

  for (const item of list) {
    if (!item || !item.name || isRawGeneratedId(item.name)) continue;
    const itemNameKey = normalizeName(item.name);
    const itemWaKey = normalizeWhatsapp(item.whatsapp);
    const itemType = (item.type || '').toLowerCase().trim();

    const matchIdx = deduped.findIndex((existing) => {
      if (preserveDistinctTypes) {
        const existingType = (existing.type || '').toLowerCase().trim();
        if (itemType && existingType && itemType !== existingType) return false;
      }
      const existingWaKey = normalizeWhatsapp(existing.whatsapp);
      if (itemWaKey && existingWaKey && itemWaKey === existingWaKey) return true;
      const existingNameKey = normalizeName(existing.name);
      if (itemNameKey && existingNameKey && itemNameKey === existingNameKey) {
        return !hasConflictingWhatsapp(itemWaKey, existingWaKey);
      }
      return false;
    });

    if (matchIdx === -1) {
      deduped.push({ ...item });
      continue;
    }

    const existing = deduped[matchIdx];
    const existingSubmitted = Boolean(results?.[existing.id]?.submitted);
    const itemSubmitted = Boolean(results?.[item.id]?.submitted);

    const scoreRank = (entry: T, isSubmitted: boolean) =>
      (isSubmitted ? 100 : 0) +
      (normalizeWhatsapp(entry.whatsapp) ? 20 : 0) +
      (entry.profilePic ? 10 : 0) +
      ((entry.target || 0) > 0 ? 5 : 0) +
      (!entry.id.startsWith('member_') && !entry.id.startsWith('user-') ? 2 : 0);

    const preferItem = scoreRank(item, itemSubmitted) > scoreRank(existing, existingSubmitted);
    const primary = preferItem ? item : existing;
    const secondary = preferItem ? existing : item;

    deduped[matchIdx] = {
      ...secondary,
      ...primary,
      name: primary.name || secondary.name,
      whatsapp: primary.whatsapp || secondary.whatsapp || '',
      profilePic: primary.profilePic || secondary.profilePic || '',
      target: Math.max(primary.target || 0, secondary.target || 0),
      score: Math.max(primary.score || 0, secondary.score || 0),
      leads: Math.max(primary.leads || 0, secondary.leads || 0),
    };
  }

  return deduped;
}

export function deduplicateRankingMembers<
  T extends {
    id: string;
    name: string;
    score: number;
    leads?: number;
    whatsapp?: string;
    profilePic?: string;
    createdAt?: any;
  }
>(list: T[]): T[] {
  const deduped: T[] = [];

  for (const item of list) {
    if (!item || !item.name || isRawGeneratedId(item.name)) continue;
    const itemNameKey = normalizeName(item.name);
    const itemWaKey = normalizeWhatsapp(item.whatsapp);

    const matchIdx = deduped.findIndex((existing) => {
      if (item.id === existing.id) return true;
      const existingWaKey = normalizeWhatsapp(existing.whatsapp);
      if (itemWaKey && existingWaKey && itemWaKey === existingWaKey) return true;
      const existingNameKey = normalizeName(existing.name);
      if (itemNameKey && existingNameKey && (itemNameKey === existingNameKey || itemNameKey.includes(existingNameKey) || existingNameKey.includes(itemNameKey))) {
        return !hasConflictingWhatsapp(itemWaKey, existingWaKey);
      }
      return false;
    });

    if (matchIdx === -1) {
      deduped.push({ ...item });
      continue;
    }

    const existing = deduped[matchIdx];
    const isSameId = item.id === existing.id;
    const primary = (item.score || 0) >= (existing.score || 0) ? item : existing;
    const secondary = (item.score || 0) >= (existing.score || 0) ? existing : item;

    deduped[matchIdx] = {
      ...secondary,
      ...primary,
      name: primary.name || secondary.name,
      score: isSameId ? Math.max(primary.score || 0, secondary.score || 0) : (primary.score || 0) + (secondary.score || 0),
      leads: isSameId ? Math.max(primary.leads || 0, secondary.leads || 0) : (primary.leads || 0) + (secondary.leads || 0),
      whatsapp: primary.whatsapp || secondary.whatsapp || '',
      profilePic: primary.profilePic || secondary.profilePic || '',
    };
  }

  return deduped;
}

export function deduplicateStlMembers<
  T extends {
    id: string;
    name: string;
    assignedTLs?: string[];
    whatsapp?: string;
    profilePic?: string;
    target?: number;
    createdAt?: any;
  }
>(
  stlList: T[],
  registeredUsers: Array<{
    fullName: string;
    whatsapp: string;
    position: string;
    profilePic?: string;
    status?: string;
  }> = []
): T[] {
  const deduped: T[] = [];

  const mergeIn = (item: T) => {
    if (!item || !item.name || isRawGeneratedId(item.name)) return;
    const itemNameKey = normalizeName(item.name);
    const itemWaKey = normalizeWhatsapp(item.whatsapp);

    const matchIdx = deduped.findIndex((existing) => {
      const existingWaKey = normalizeWhatsapp(existing.whatsapp);
      if (itemWaKey && existingWaKey && itemWaKey === existingWaKey) return true;
      const existingNameKey = normalizeName(existing.name);
      if (itemNameKey && existingNameKey && itemNameKey === existingNameKey) {
        return !hasConflictingWhatsapp(itemWaKey, existingWaKey);
      }
      return false;
    });

    if (matchIdx === -1) {
      deduped.push({
        ...item,
        assignedTLs: Array.from(new Set(item.assignedTLs || [])),
      });
      return;
    }

    const existing = deduped[matchIdx];
    const preferItem =
      ((item.assignedTLs?.length || 0) > (existing.assignedTLs?.length || 0)) ||
      (!item.id.startsWith('user-') && existing.id.startsWith('user-'));

    const primary = preferItem ? item : existing;
    const secondary = preferItem ? existing : item;

    deduped[matchIdx] = {
      ...secondary,
      ...primary,
      name: primary.name || secondary.name,
      whatsapp: primary.whatsapp || secondary.whatsapp || '',
      profilePic: primary.profilePic || secondary.profilePic || '',
      target: Math.max(primary.target || 0, secondary.target || 0),
      assignedTLs: Array.from(
        new Set([...(existing.assignedTLs || []), ...(item.assignedTLs || [])])
      ),
    };
  };

  stlList.forEach(mergeIn);

  registeredUsers
    .filter(
      (u) =>
        u.status !== 'blocked' &&
        (u.position === 'STL' || u.position === 'Senior Team Leader')
    )
    .forEach((u) => {
      mergeIn({
        id: `user-${u.whatsapp}`,
        name: u.fullName,
        assignedTLs: [],
        whatsapp: u.whatsapp,
        profilePic: u.profilePic,
        target: 0,
        createdAt: null,
      } as unknown as T);
    });

  return deduped;
}

export function deduplicateApprovedUsers<
  T extends {
    id?: string;
    fullName: string;
    whatsapp: string;
    status?: string;
    profilePic?: string;
    position?: string;
  }
>(users: T[]): T[] {
  const deduped: T[] = [];

  for (const user of users) {
    if (!user || !user.fullName) continue;
    const waKey = normalizeWhatsapp(user.whatsapp);
    const nameKey = normalizeName(user.fullName);

    const matchIdx = deduped.findIndex((existing) => {
      const existingWa = normalizeWhatsapp(existing.whatsapp);
      if (waKey && existingWa && waKey === existingWa) return true;
      const existingName = normalizeName(existing.fullName);
      if (nameKey && existingName && nameKey === existingName) {
        return !hasConflictingWhatsapp(waKey, existingWa);
      }
      return false;
    });

    if (matchIdx === -1) {
      deduped.push(user);
      continue;
    }

    const existing = deduped[matchIdx];
    const preferNew =
      (user.status === 'active' && existing.status !== 'active') ||
      (Boolean(user.profilePic) && !existing.profilePic);

    const primary = preferNew ? user : existing;
    const secondary = preferNew ? existing : user;

    deduped[matchIdx] = {
      ...secondary,
      ...primary,
      profilePic: primary.profilePic || secondary.profilePic,
    };
  }

  return deduped;
}
