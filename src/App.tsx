import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import {
  db,
  collection,
  doc,
  onSnapshot,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit,
  getDoc,
  getDocs,
  getDocFromCache,
  getDocsFromCache,
  increment,
  writeBatch,
  where,
} from './services/supabaseDb';
import {
  onAuthStateChanged,
  signOut,
  signInAnonymously,
  getRedirectResult,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  Crown,
  Award,
  Copy,
  Megaphone,
  X,
  Send,
  Users,
  Presentation,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { format } from 'date-fns';
import { auth } from './firebase';

import {
  Application,
  AttendanceRecord,
  AuditLog,
  COURSES,
  Config,
  CounsellingSchedule,
  DemoAttendance,
  DemoMember,
  Member,
  OperationType,
  PaymentMethods,
  PickingItem,
  QuickLink,
  RankingMember,
  Result,
  SocialLinks,
  STLAttendance,
  STLMember,
  SubmissionLog,
  Teacher,
  UserBalance,
  UserRegistration,
} from './types';
import {
  compressImageFile,
  copyTextToClipboard,
  handleFirestoreError,
  normalizeName,
  normalizeWhatsapp,
  isRawGeneratedId,
  deduplicateMembers,
  deduplicateRankingMembers,
  deduplicateStlMembers,
  deduplicateApprovedUsers,
} from './utils/helpers';

import { HeaderBar } from './components/HeaderBar';
import { BottomNav, UserTabType } from './components/BottomNav';
import { MenuDrawer } from './components/MenuDrawer';
import { HomeSection } from './components/HomeSection';
import { ProfileView } from './components/ProfileView';
import { AuthContainer } from './components/AuthContainer';
import { Board } from './components/BoardSection';
import UserQuickSubmitCard from './components/UserQuickSubmitCard';
import StlWiseResultSection, {
  resolveTLConvertData,
} from './components/StlWiseResultSection';
import {
  AllMembersSubmissionSheet,
  MonthlySubmissionSummaryCard,
  UserCalendarModal,
} from './components/SubmissionSheet';
import StlAssignmentModal from './components/StlAssignmentModal';
import LoginPerformanceModal from './components/LoginPerformanceModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { SecurityModal } from './components/SecurityModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  getBiometricBinding,
  removeBiometricBinding,
  setBiometricBindingEnabled,
  verifyDeviceFingerprint,
} from './utils/biometricAuth';
import SubmissionFeedbackModal, {
  SubmissionFeedbackData,
} from './components/SubmissionFeedbackModal';
import {
  AdminLoginModal,
  ApplicationDetailsModal,
  ApplicationForm,
  AttendanceLogsModal,
  ConfirmModal,
  CounsellingScheduleModal,
  NoticeModal,
  OverallStatsModal,
  PickingBoardModal,
  QuickLinksModal,
  RankingBoardModal,
  SimpleAttendanceModal,
  SocialLinksModal,
  StlLoginModal,
  TeacherAttendanceModal,
  TeacherHistoryModal,
  Toast,
} from './components/Modals';

const AdminPanelDrawer = lazy(() => import('./components/AdminPanelDrawer'));
const CommunitySection = lazy(() => import('./components/CommunitySection'));

const CACHE_TTL_MS = 5 * 60 * 1000;

function readCacheWithTTL<T>(key: string, ttlMs = CACHE_TTL_MS): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > ttlMs) return null;
    return parsed.data as T;
  } catch {
    return null;
  }
}

function writeCacheWithTTL<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

export default function App() {
  const [firebaseUser, setUser] = useState<FirebaseUser | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [config, setConfig] = useState<Config>({
    timerActive: false,
    timerEndTime: 0,
    timerDuration: 1800,
    isLocked: false,
    securityPassword: 'unity2024',
    leaderRankingActive: true,
    trainerRankingActive: true,
  });
  const [timerDurationSelect, setTimerDurationSelect] = useState<number>(1800);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isConfigReady, setIsConfigReady] = useState(false);

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showPickingModal, setShowPickingModal] = useState(false);
  const [pickingSchedule, setPickingSchedule] = useState<PickingItem[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showAppDetails, setShowAppDetails] = useState<Application | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showTeacherHistory, setShowTeacherHistory] = useState<Teacher | null>(null);

  const [stlMembers, setStlMembers] = useState<STLMember[]>([]);
  const [stlAttendance, setStlAttendance] = useState<STLAttendance[]>([]);
  const [showSTLModal, setShowSTLModal] = useState(false);
  const [showSTLHistory, setShowSTLHistory] = useState(false);
  const [selectedStlForAssign, setSelectedStlForAssign] = useState<STLMember | null>(null);
  const [showStlAssignModal, setShowStlAssignModal] = useState(false);

  const [demoMembers, setDemoMembers] = useState<DemoMember[]>([]);
  const [demoAttendance, setDemoAttendance] = useState<DemoAttendance[]>([]);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [showDemoHistory, setShowDemoHistory] = useState(false);

  const [pendingUsers, setPendingUsers] = useState<UserRegistration[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('unity_pending_users') || '[]');
    } catch {
      return [];
    }
  });
  const [approvedUsers, setApprovedUsers] = useState<UserRegistration[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('unity_approved_users') || '[]');
    } catch {
      return [];
    }
  });
  const [authenticatedUser, setAuthenticatedUser] = useState<UserRegistration | null>(null);

  const [showLoginPerformanceModal, setShowLoginPerformanceModal] = useState(false);
  const [submissionFeedbackData, setSubmissionFeedbackData] =
    useState<SubmissionFeedbackData | null>(null);

  const [leaderRanking, setLeaderRanking] = useState<RankingMember[]>([]);
  const [trainerRanking, setTrainerRanking] = useState<RankingMember[]>([]);
  const [showLeaderRankingModal, setShowLeaderRankingModal] = useState(false);
  const [showTrainerRankingModal, setShowTrainerRankingModal] = useState(false);
  const [showOverallStatsModal, setShowOverallStatsModal] = useState(false);
  const [showSocialsModal, setShowSocialsModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showCounsellingModal, setShowCounsellingModal] = useState(false);
  const [userTab, setUserTab] = useState<UserTabType>('home');
  const [savingPic, setSavingPic] = useState(false);
  const [updatingPass, setUpdatingPass] = useState(false);

  const [quickLinks, setQuickLinks] = useState<QuickLink[]>([]);
  const [showQuickLinksModal, setShowQuickLinksModal] = useState(false);

  const [userBalances, setUserBalances] = useState<Record<string, UserBalance>>({});
  const [submissionLogs, setSubmissionLogs] = useState<SubmissionLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [todayDateKey, setTodayDateKey] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('unity_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  const [showConfirm, setShowConfirm] = useState<{
    title: string;
    message?: string;
    onConfirm: () => void;
  } | null>(null);
  const [showCalendarUser, setShowCalendarUser] = useState<{
    whatsapp: string;
    name: string;
    memberId?: string;
  } | null>(null);
  const [stlAuthenticated, setStlAuthenticated] = useState(false);
  const [showStlLoginModal, setShowStlLoginModal] = useState(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const { isInstalled, isStandalone } = usePWAInstall();
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [forceInstallModal, setForceInstallModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [, setBiometricTick] = useState(0);
  const [pendingPerformanceModal, setPendingPerformanceModal] = useState(false);
  const wasLoggedInForInstallRef = useRef(false);

  const loadedCollectionsRef = useRef<Set<string>>(new Set());
  const hasRunDbCleanupRef = useRef(false);

  const adminEmail = 'admin@gmail.com';
  const devEmail = 'learninghubbd2126509574@gmail.com';
  const initialAdminPass = '212650';
  const [isAdmin, setIsAdmin] = useState(false);
  const hasStlAccess = isAdmin || stlAuthenticated;

  useEffect(() => {
    const loggedInNow = Boolean(isAdmin || authenticatedUser);
    if (loggedInNow && !wasLoggedInForInstallRef.current) {
      wasLoggedInForInstallRef.current = true;
      if (!isInstalled && !isStandalone) {
        if (authenticatedUser && !isAdmin) {
          setPendingPerformanceModal(true);
        }
        setShowInstallModal(true);
      }
    } else if (!loggedInNow) {
      wasLoggedInForInstallRef.current = false;
    }
  }, [isAdmin, authenticatedUser, isInstalled, isStandalone]);

  const showMsg = useCallback(
    (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
      setToast({ message: msg, type });
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current);
      }
      toastTimeoutRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    []
  );

  useEffect(() => {
    localStorage.removeItem('unity_user');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('stlAuth');

    const timer = window.setTimeout(() => {
      setIsAuthReady(true);
      setIsConfigReady(true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user && (result.user.email === devEmail || result.user.email === adminEmail)) {
          setIsAdmin(true);
          localStorage.setItem('isAdmin', 'true');
        }
      })
      .catch((err) => {
        if (err.code !== 'auth/network-request-failed') {
          showMsg(`Login failed: ${err.message}`, 'error');
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      const isUserLoggedIn = localStorage.getItem('unity_user') !== null;
      const isAdminLoggedIn = localStorage.getItem('isAdmin') === 'true';

      if ((isAdminLoggedIn || isUserLoggedIn) && !u) {
        try {
          await signInAnonymously(auth);
        } catch (err) {
          console.warn('Auto restore anonymous auth failed:', err);
        }
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, [showMsg]);

  // Helper: fetch collection once per session & 5-min localStorage TTL cache (with offline cache fallback)
  const fetchCollectionOnce = useCallback(
    async <T,>(
      cacheKey: string,
      q: any,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      force = false,
      sorter?: (a: T, b: T) => number
    ) => {
      if (!force) {
        if (loadedCollectionsRef.current.has(cacheKey)) return;
        const cachedList = readCacheWithTTL<T[]>(`unity_cache_${cacheKey}`);
        if (cachedList) {
          const next = sorter ? [...cachedList].sort(sorter) : cachedList;
          setter(next);
          loadedCollectionsRef.current.add(cacheKey);
          return;
        }
      }
      try {
        const snap = await getDocs(q);
        const list: T[] = [];
        snap.forEach((d: any) => list.push({ id: d.id, ...d.data() } as T));
        if (sorter) list.sort(sorter);
        setter(list);
        writeCacheWithTTL(`unity_cache_${cacheKey}`, list);
        loadedCollectionsRef.current.add(cacheKey);
      } catch (err) {
        try {
          const cacheSnap = await getDocsFromCache(q);
          const list: T[] = [];
          cacheSnap.forEach((d: any) => list.push({ id: d.id, ...d.data() } as T));
          if (sorter) list.sort(sorter);
          setter(list);
        } catch {
          handleFirestoreError(err, OperationType.GET, cacheKey, showMsg);
        }
      }
    },
    [showMsg]
  );

  const sortByCreatedAsc = useCallback(
    (a: any, b: any) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0),
    []
  );

  const sortByCreatedDesc = useCallback(
    (a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0),
    []
  );

  const refreshLeaderRanking = useCallback(
    (force = true) =>
      fetchCollectionOnce<RankingMember>(
        'leaderRanking',
        collection(db, 'leaderRanking'),
        setLeaderRanking,
        force,
        (a, b) => (b.score || 0) - (a.score || 0)
      ),
    [fetchCollectionOnce]
  );

  const refreshTrainerRanking = useCallback(
    (force = true) =>
      fetchCollectionOnce<RankingMember>(
        'trainerRanking',
        collection(db, 'trainerRanking'),
        setTrainerRanking,
        force,
        (a, b) => (b.score || 0) - (a.score || 0)
      ),
    [fetchCollectionOnce]
  );

  const refreshStlMembers = useCallback(
    (force = true) =>
      fetchCollectionOnce<STLMember>(
        'stlMembers',
        collection(db, 'stlMembers'),
        setStlMembers,
        force,
        sortByCreatedAsc
      ),
    [fetchCollectionOnce, sortByCreatedAsc]
  );

  const refreshApprovedUsers = useCallback(
    async (force = true) => {
      if (!isAdmin && !authenticatedUser) return;
      if (!force) {
        if (loadedCollectionsRef.current.has('registeredUsers')) return;
        const cachedUsers = readCacheWithTTL<UserRegistration[]>('unity_cache_registeredUsers');
        if (cachedUsers) {
          setApprovedUsers(cachedUsers);
          loadedCollectionsRef.current.add('registeredUsers');
          return;
        }
      }
      const q = query(collection(db, 'registeredUsers'), where('status', '==', 'active'));
      try {
        const snap = await getDocs(q);
        const list: UserRegistration[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as UserRegistration));
        setApprovedUsers(list);
        writeCacheWithTTL('unity_cache_registeredUsers', list);
        try {
          localStorage.setItem('unity_approved_users', JSON.stringify(list));
        } catch {}
        loadedCollectionsRef.current.add('registeredUsers');
      } catch (err) {
        try {
          const cacheSnap = await getDocsFromCache(q);
          const list: UserRegistration[] = [];
          cacheSnap.forEach((d) => list.push({ id: d.id, ...d.data() } as UserRegistration));
          setApprovedUsers(list);
          try {
            localStorage.setItem('unity_approved_users', JSON.stringify(list));
          } catch {}
        } catch {
          console.warn('Failed to fetch approved users:', err);
        }
      }
    },
    [isAdmin, authenticatedUser]
  );

  const refreshQuickLinks = useCallback(
    (force = true) =>
      fetchCollectionOnce<QuickLink>(
        'quickLinks',
        collection(db, 'quickLinks'),
        setQuickLinks,
        force,
        sortByCreatedDesc
      ),
    [fetchCollectionOnce, sortByCreatedDesc]
  );

  const refreshPickingSchedule = useCallback(
    (force = true) =>
      fetchCollectionOnce<PickingItem>(
        'pickingSchedule',
        collection(db, 'pickingSchedule'),
        setPickingSchedule,
        force,
        sortByCreatedAsc
      ),
    [fetchCollectionOnce, sortByCreatedAsc]
  );

  const refreshTeachers = useCallback(
    (force = true) =>
      fetchCollectionOnce<Teacher>(
        'teachers',
        collection(db, 'teachers'),
        setTeachers,
        force,
        sortByCreatedAsc
      ),
    [fetchCollectionOnce, sortByCreatedAsc]
  );

  const refreshDemoMembers = useCallback(
    (force = true) =>
      fetchCollectionOnce<DemoMember>(
        'demoMembers',
        collection(db, 'demoMembers'),
        setDemoMembers,
        force,
        sortByCreatedAsc
      ),
    [fetchCollectionOnce, sortByCreatedAsc]
  );

  const refreshAllBalancesAndLogs = useCallback(async (force = false) => {
    if (!isAdmin && !authenticatedUser) return;
    if (!force) {
      if (loadedCollectionsRef.current.has('allBalancesAndLogs')) return;
      const cached = readCacheWithTTL<{ bMap: Record<string, UserBalance>; logs: SubmissionLog[] }>(
        'unity_cache_allBalancesAndLogs'
      );
      if (cached) {
        setUserBalances(cached.bMap);
        setSubmissionLogs(cached.logs);
        loadedCollectionsRef.current.add('allBalancesAndLogs');
        return;
      }
    }
    const now = new Date();
    const monthStartStr = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
    const balQ = collection(db, 'userBalances');
    const logQ = query(collection(db, 'submissionLogs'), where('date', '>=', monthStartStr));
    try {
      const [balSnap, logSnap] = await Promise.all([getDocs(balQ), getDocs(logQ)]);

      const bMap: Record<string, UserBalance> = {};
      balSnap.forEach((d) => {
        bMap[d.id] = { id: d.id, ...d.data() } as UserBalance;
      });
      setUserBalances(bMap);

      const logs: SubmissionLog[] = [];
      logSnap.forEach((d) => logs.push({ id: d.id, ...d.data() } as SubmissionLog));
      setSubmissionLogs(logs);

      writeCacheWithTTL('unity_cache_allBalancesAndLogs', { bMap, logs });
      loadedCollectionsRef.current.add('allBalancesAndLogs');
    } catch (err) {
      try {
        const [balCache, logCache] = await Promise.all([
          getDocsFromCache(balQ),
          getDocsFromCache(logQ),
        ]);
        const bMap: Record<string, UserBalance> = {};
        balCache.forEach((d) => {
          bMap[d.id] = { id: d.id, ...d.data() } as UserBalance;
        });
        setUserBalances(bMap);
        const logs: SubmissionLog[] = [];
        logCache.forEach((d) => logs.push({ id: d.id, ...d.data() } as SubmissionLog));
        setSubmissionLogs(logs);
      } catch {
        console.warn('Failed to fetch all balances/logs:', err);
      }
    }
  }, [isAdmin, authenticatedUser]);

  const refreshAdminSecondaryData = useCallback(
    async (force = false) => {
      await Promise.all([
        fetchCollectionOnce<Application>(
          'applications',
          query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(30)),
          setApplications,
          force
        ),
        fetchCollectionOnce<AuditLog>(
          'auditLogs',
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50)),
          setAuditLogs,
          force
        ),
        fetchCollectionOnce<AttendanceRecord>(
          'teacherAttendance',
          query(collection(db, 'teacherAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
          setAttendanceRecords,
          force
        ),
        fetchCollectionOnce<STLAttendance>(
          'stlAttendance',
          query(collection(db, 'stlAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
          setStlAttendance,
          force
        ),
        fetchCollectionOnce<DemoAttendance>(
          'demoAttendance',
          query(collection(db, 'demoAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
          setDemoAttendance,
          force
        ),
      ]);
    },
    [fetchCollectionOnce]
  );

  // 0. Pre-login lightweight config load (cached 5 mins -> single getDoc instead of heavy startup listeners)
  useEffect(() => {
    if (isAdmin || authenticatedUser) return;
    const cachedConfig = readCacheWithTTL<Config>('unity_cache_config');
    if (cachedConfig) {
      setConfig(cachedConfig);
      setIsConfigReady(true);
      return;
    }
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'global'));
        if (active && snap.exists()) {
          let data = snap.data() as Config;
          if (data.timerActive && data.timerEndTime > 0 && Date.now() >= data.timerEndTime) {
            data = { ...data, timerActive: false, timerEndTime: 0 };
            updateDoc(doc(db, 'config', 'global'), {
              timerActive: false,
              timerEndTime: 0,
            }).catch(() => {});
          }
          setConfig(data);
          writeCacheWithTTL('unity_cache_config', data);
        }
      } catch {
        try {
          const cacheSnap = await getDocFromCache(doc(db, 'config', 'global'));
          if (active && cacheSnap.exists()) {
            let cached = cacheSnap.data() as Config;
            if (cached.timerActive && cached.timerEndTime > 0 && Date.now() >= cached.timerEndTime) {
              cached = { ...cached, timerActive: false, timerEndTime: 0 };
            }
            setConfig(cached);
          }
        } catch {}
      } finally {
        if (active) setIsConfigReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, authenticatedUser]);

  // 1. Authenticated-only Real-time Listeners (config, members, results) + TTL-cached initial collections
  useEffect(() => {
    if (!isAdmin && !authenticatedUser) return;

    const unsubConfig = onSnapshot(
      doc(db, 'config', 'global'),
      (snapshot) => {
        if (snapshot.exists()) {
          let newConfig = snapshot.data() as Config;
          if (
            newConfig.timerActive &&
            newConfig.timerEndTime > 0 &&
            Date.now() >= newConfig.timerEndTime
          ) {
            newConfig = { ...newConfig, timerActive: false, timerEndTime: 0 };
            updateDoc(doc(db, 'config', 'global'), {
              timerActive: false,
              timerEndTime: 0,
            }).catch(() => {});
          }
          writeCacheWithTTL('unity_cache_config', newConfig);
          setConfig((prev) => {
            if (
              newConfig.announcement !== prev.announcement ||
              (newConfig.announcementActive && !prev.announcementActive)
            ) {
              setAnnouncementDismissed(false);
            }
            return newConfig;
          });
        }
        setIsConfigReady(true);
      },
      async (err) => {
        try {
          const cacheSnap = await getDocFromCache(doc(db, 'config', 'global'));
          if (cacheSnap.exists()) setConfig(cacheSnap.data() as Config);
        } catch {}
        setIsConfigReady(true);
        handleFirestoreError(err, OperationType.GET, 'config/global', showMsg);
      }
    );

    const unsubMembers = onSnapshot(
      collection(db, 'members'),
      (snapshot) => {
        const mList: Member[] = [];
        snapshot.forEach((d) => mList.push({ id: d.id, ...d.data() } as Member));
        mList.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setMembers(mList);
      },
      async (err) => {
        try {
          const cacheSnap = await getDocsFromCache(collection(db, 'members'));
          const mList: Member[] = [];
          cacheSnap.forEach((d) => mList.push({ id: d.id, ...d.data() } as Member));
          mList.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
          setMembers(mList);
        } catch {}
        handleFirestoreError(err, OperationType.GET, 'members', showMsg);
      }
    );

    const unsubResults = onSnapshot(
      collection(db, 'results'),
      (snapshot) => {
        const rMap: Record<string, Result> = {};
        snapshot.forEach((d) => {
          const data = d.data() as Result;
          rMap[data.memberId] = { id: d.id, ...data };
        });
        setResults(rMap);
      },
      async (err) => {
        try {
          const cacheSnap = await getDocsFromCache(collection(db, 'results'));
          const rMap: Record<string, Result> = {};
          cacheSnap.forEach((d) => {
            const data = d.data() as Result;
            rMap[data.memberId] = { id: d.id, ...data };
          });
          setResults(rMap);
        } catch {}
        handleFirestoreError(err, OperationType.GET, 'results', showMsg);
      }
    );

    const unsubLeaderRanking = onSnapshot(
      collection(db, 'leaderRanking'),
      (snapshot) => {
        const list: RankingMember[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as RankingMember));
        list.sort((a, b) => (b.score || 0) - (a.score || 0));
        setLeaderRanking(list);
        writeCacheWithTTL('unity_cache_leaderRanking', list);
        loadedCollectionsRef.current.add('leaderRanking');
      },
      (err) => {
        console.warn('Leader ranking listener warning:', err);
        refreshLeaderRanking(false);
      }
    );

    const unsubTrainerRanking = onSnapshot(
      collection(db, 'trainerRanking'),
      (snapshot) => {
        const list: RankingMember[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as RankingMember));
        list.sort((a, b) => (b.score || 0) - (a.score || 0));
        setTrainerRanking(list);
        writeCacheWithTTL('unity_cache_trainerRanking', list);
        loadedCollectionsRef.current.add('trainerRanking');
      },
      (err) => {
        console.warn('Trainer ranking listener warning:', err);
        refreshTrainerRanking(false);
      }
    );

    refreshStlMembers(false);

    return () => {
      unsubConfig();
      unsubMembers();
      unsubResults();
      unsubLeaderRanking();
      unsubTrainerRanking();
    };
  }, [
    authenticatedUser,
    isAdmin,
    refreshLeaderRanking,
    refreshStlMembers,
    refreshTrainerRanking,
    showMsg,
  ]);

  // Fetch approvedUsers once authenticated
  useEffect(() => {
    if (isAdmin || authenticatedUser) {
      refreshApprovedUsers(false);
    }
  }, [isAdmin, authenticatedUser, refreshApprovedUsers]);

  // One-time Admin DB self-healing cleanup: deduplicates members/rankings/STLs and strips orphaned TL IDs
  useEffect(() => {
    if (!isAdmin || hasRunDbCleanupRef.current) return;
    hasRunDbCleanupRef.current = true;

    let cancelled = false;
    const runCleanup = async () => {
      try {
        const [membersSnap, leaderRankSnap, trainerRankSnap, stlSnap, usersSnap, resultsSnap] =
          await Promise.all([
            getDocs(collection(db, 'members')),
            getDocs(collection(db, 'leaderRanking')),
            getDocs(collection(db, 'trainerRanking')),
            getDocs(collection(db, 'stlMembers')),
            getDocs(query(collection(db, 'registeredUsers'), where('status', '==', 'active'))),
            getDocs(collection(db, 'results')),
          ]);
        if (cancelled) return;

        const rawMembers: Member[] = [];
        membersSnap.forEach((d) => rawMembers.push({ id: d.id, ...d.data() } as Member));

        const rawLeaderRank: RankingMember[] = [];
        leaderRankSnap.forEach((d) => rawLeaderRank.push({ id: d.id, ...d.data() } as RankingMember));

        const rawTrainerRank: RankingMember[] = [];
        trainerRankSnap.forEach((d) => rawTrainerRank.push({ id: d.id, ...d.data() } as RankingMember));

        const rawStls: STLMember[] = [];
        stlSnap.forEach((d) => rawStls.push({ id: d.id, ...d.data() } as STLMember));

        const rawUsers: UserRegistration[] = [];
        usersSnap.forEach((d) => rawUsers.push({ id: d.id, ...d.data() } as UserRegistration));

        const rawResultsMap: Record<string, Result> = {};
        resultsSnap.forEach((d) => {
          const r = d.data() as Result;
          rawResultsMap[r.memberId || d.id] = { id: d.id, ...r };
        });

        // Safety guard: never mutate if core snapshots are completely empty
        if (rawMembers.length === 0 && rawStls.length === 0 && rawLeaderRank.length === 0) {
          return;
        }

        const batch = writeBatch(db);
        let ops = 0;

        // 1. Deduplicate members per role bucket and track ID remapping
        const canonicalMembers: Member[] = [];
        const memberIdRemap = new Map<string, string>();
        const memberGroups = new Map<string, Member[]>();

        rawMembers.forEach((m) => {
          if (!m.name || isRawGeneratedId(m.name)) {
            batch.delete(doc(db, 'members', m.id));
            ops++;
            return;
          }
          const typeKey = (m.type || 'leader').toLowerCase().trim();
          const waKey = normalizeWhatsapp(m.whatsapp);
          const nameKey = normalizeName(m.name);

          let matchedGroupKey: string | null = null;
          for (const [gKey, items] of memberGroups.entries()) {
            if (!gKey.startsWith(`${typeKey}::`)) continue;
            const rep = items[0];
            const repWa = normalizeWhatsapp(rep.whatsapp);
            const repName = normalizeName(rep.name);
            const waMatch = Boolean(waKey && repWa && waKey === repWa);
            const nameMatch = Boolean(
              nameKey && repName && nameKey === repName && (!waKey || !repWa || waKey === repWa)
            );
            if (waMatch || nameMatch) {
              matchedGroupKey = gKey;
              break;
            }
          }

          if (matchedGroupKey) {
            memberGroups.get(matchedGroupKey)!.push(m);
          } else {
            const newKey = `${typeKey}::${waKey || nameKey || m.id}`;
            memberGroups.set(newKey, [m]);
          }
        });

        for (const group of memberGroups.values()) {
          const scoreRank = (m: Member) =>
            (rawResultsMap[m.id]?.submitted ? 100 : 0) +
            (normalizeWhatsapp(m.whatsapp) ? 20 : 0) +
            ((m as any).profilePic ? 10 : 0) +
            ((m.target || 0) > 0 ? 5 : 0) +
            (!m.id.startsWith('member_') && !m.id.startsWith('user-') ? 2 : 0);

          const sorted = [...group].sort((a, b) => scoreRank(b) - scoreRank(a));
          const primary = { ...sorted[0] } as any;
          canonicalMembers.push(primary);
          memberIdRemap.set(primary.id, primary.id);

          if (sorted.length > 1) {
            let mergedWa = primary.whatsapp || '';
            let mergedPic = primary.profilePic || '';
            let mergedTarget = primary.target || 0;

            for (let i = 1; i < sorted.length; i++) {
              const dup = sorted[i] as any;
              memberIdRemap.set(dup.id, primary.id);
              if (!mergedWa && dup.whatsapp) mergedWa = dup.whatsapp;
              if (!mergedPic && dup.profilePic) mergedPic = dup.profilePic;
              if ((dup.target || 0) > mergedTarget) mergedTarget = dup.target;

              // Preserve submitted today's result if primary lacks one
              if (rawResultsMap[dup.id]?.submitted && !rawResultsMap[primary.id]?.submitted) {
                batch.set(doc(db, 'results', primary.id), {
                  ...rawResultsMap[dup.id],
                  memberId: primary.id,
                });
                ops++;
              }
              batch.delete(doc(db, 'members', dup.id));
              ops++;
            }

            if (
              mergedWa !== (primary.whatsapp || '') ||
              mergedPic !== (primary.profilePic || '') ||
              mergedTarget !== (primary.target || 0)
            ) {
              batch.update(doc(db, 'members', primary.id), {
                whatsapp: mergedWa,
                profilePic: mergedPic,
                target: mergedTarget,
              });
              ops++;
            }
          }
        }

        // 2. Deduplicate ranking collections
        const cleanRankingCollection = (rawList: RankingMember[], collName: 'leaderRanking' | 'trainerRanking') => {
          const groups: RankingMember[][] = [];
          rawList.forEach((r) => {
            if (!r.name || isRawGeneratedId(r.name)) {
              batch.delete(doc(db, collName, r.id));
              ops++;
              return;
            }
            const waKey = normalizeWhatsapp(r.whatsapp);
            const nameKey = normalizeName(r.name);
            const match = groups.find((g) => {
              const rep = g[0];
              const repWa = normalizeWhatsapp(rep.whatsapp);
              const repName = normalizeName(rep.name);
              if (waKey && repWa && waKey === repWa) return true;
              return Boolean(
                nameKey && repName && nameKey === repName && (!waKey || !repWa || waKey === repWa)
              );
            });
            if (match) match.push(r);
            else groups.push([r]);
          });

          const kept: RankingMember[] = [];
          groups.forEach((group) => {
            const sorted = [...group].sort((a, b) => {
              if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
              const waDiff = Number(Boolean(normalizeWhatsapp(b.whatsapp))) - Number(Boolean(normalizeWhatsapp(a.whatsapp)));
              if (waDiff !== 0) return waDiff;
              return (b.leads || 0) - (a.leads || 0);
            });
            const primary = { ...sorted[0] };
            kept.push(primary);
            if (sorted.length > 1) {
              let bestScore = primary.score || 0;
              let bestLeads = primary.leads || 0;
              let bestWa = primary.whatsapp || '';
              let bestPic = primary.profilePic || '';
              for (let i = 1; i < sorted.length; i++) {
                const dup = sorted[i];
                if ((dup.score || 0) > bestScore) bestScore = dup.score || 0;
                if ((dup.leads || 0) > bestLeads) bestLeads = dup.leads || 0;
                if (!bestWa && dup.whatsapp) bestWa = dup.whatsapp;
                if (!bestPic && dup.profilePic) bestPic = dup.profilePic;
                batch.delete(doc(db, collName, dup.id));
                ops++;
              }
              if (
                bestScore !== (primary.score || 0) ||
                bestLeads !== (primary.leads || 0) ||
                bestWa !== (primary.whatsapp || '') ||
                bestPic !== (primary.profilePic || '')
              ) {
                batch.update(doc(db, collName, primary.id), {
                  score: bestScore,
                  leads: bestLeads,
                  whatsapp: bestWa,
                  profilePic: bestPic,
                });
                ops++;
              }
            }
          });
          return kept;
        };

        const canonicalLeaderRank = cleanRankingCollection(rawLeaderRank, 'leaderRanking');
        cleanRankingCollection(rawTrainerRank, 'trainerRanking');

        // 3. Deduplicate STL members & strip orphaned TL IDs
        const validLeaderMembers = canonicalMembers.filter(
          (m) => (m.type || '').toLowerCase().trim() === 'leader' || (m.type || '').toLowerCase().trim() === 'team leader'
        );
        const rawLeaderNameWaById = new Map<string, { nameKey: string; waKey: string }>();
        rawMembers.forEach((rm) => {
          rawLeaderNameWaById.set(rm.id, {
            nameKey: normalizeName(rm.name),
            waKey: normalizeWhatsapp(rm.whatsapp),
          });
        });

        const resolveValidTlRef = (ref: string): string | null => {
          if (!ref || !ref.trim()) return null;
          const remapped = memberIdRemap.get(ref) || ref;

          const directMember = validLeaderMembers.find((m) => m.id === remapped);
          if (directMember) return directMember.id;

          const refInfo = rawLeaderNameWaById.get(ref);
          const waFromRef = refInfo?.waKey || normalizeWhatsapp(ref.replace(/^(member_|user-)/, ''));
          const nameFromRef = refInfo?.nameKey || (isRawGeneratedId(ref) ? '' : normalizeName(ref));

          const memberMatch = validLeaderMembers.find(
            (m) =>
              (waFromRef && normalizeWhatsapp(m.whatsapp) === waFromRef) ||
              (nameFromRef && normalizeName(m.name) === nameFromRef)
          );
          if (memberMatch) return memberMatch.id;

          const rankMatch = canonicalLeaderRank.find(
            (r) =>
              !isRawGeneratedId(r.name) &&
              (r.id === remapped ||
                (waFromRef && normalizeWhatsapp(r.whatsapp) === waFromRef) ||
                (nameFromRef && normalizeName(r.name) === nameFromRef))
          );
          if (rankMatch) return rankMatch.id;

          const regLeader = rawUsers.find(
            (u) =>
              u.status !== 'blocked' &&
              u.position === 'Team Leader' &&
              ((waFromRef && normalizeWhatsapp(u.whatsapp) === waFromRef) ||
                (nameFromRef && normalizeName(u.fullName) === nameFromRef))
          );
          if (regLeader) return `user-${regLeader.whatsapp}`;

          return null;
        };

        const stlGroups: STLMember[][] = [];
        rawStls.forEach((s) => {
          if (!s.name || isRawGeneratedId(s.name)) {
            batch.delete(doc(db, 'stlMembers', s.id));
            ops++;
            return;
          }
          const waKey = normalizeWhatsapp(s.whatsapp);
          const nameKey = normalizeName(s.name);
          const match = stlGroups.find((g) => {
            const rep = g[0];
            const repWa = normalizeWhatsapp(rep.whatsapp);
            const repName = normalizeName(rep.name);
            if (waKey && repWa && waKey === repWa) return true;
            return Boolean(
              nameKey && repName && nameKey === repName && (!waKey || !repWa || waKey === repWa)
            );
          });
          if (match) match.push(s);
          else stlGroups.push([s]);
        });

        stlGroups.forEach((group) => {
          const sorted = [...group].sort((a, b) => {
            const lenDiff = (b.assignedTLs?.length || 0) - (a.assignedTLs?.length || 0);
            if (lenDiff !== 0) return lenDiff;
            return (b.target || 0) - (a.target || 0);
          });
          const primary = sorted[0];
          const combinedRawTLs: string[] = [];
          let bestTarget = primary.target || 0;
          let bestWa = primary.whatsapp || '';
          let bestPic = primary.profilePic || '';

          sorted.forEach((s, idx) => {
            (s.assignedTLs || []).forEach((id) => combinedRawTLs.push(id));
            if ((s.target || 0) > bestTarget) bestTarget = s.target || 0;
            if (!bestWa && s.whatsapp) bestWa = s.whatsapp;
            if (!bestPic && s.profilePic) bestPic = s.profilePic;
            if (idx > 0) {
              batch.delete(doc(db, 'stlMembers', s.id));
              ops++;
            }
          });

          const cleanedTLs: string[] = [];
          const seenTlKeys = new Set<string>();
          combinedRawTLs.forEach((rawRef) => {
            const resolved = resolveValidTlRef(rawRef);
            if (!resolved) return;
            const matchedLeader = validLeaderMembers.find((m) => m.id === resolved);
            const dedupeKey = matchedLeader
              ? normalizeName(matchedLeader.name) || resolved
              : resolved;
            if (!seenTlKeys.has(dedupeKey)) {
              seenTlKeys.add(dedupeKey);
              cleanedTLs.push(resolved);
            }
          });

          const origTLs = primary.assignedTLs || [];
          const tlListChanged =
            cleanedTLs.length !== origTLs.length ||
            cleanedTLs.some((val, i) => val !== origTLs[i]);

          if (
            sorted.length > 1 ||
            tlListChanged ||
            bestTarget !== (primary.target || 0) ||
            bestWa !== (primary.whatsapp || '') ||
            bestPic !== (primary.profilePic || '')
          ) {
            batch.update(doc(db, 'stlMembers', primary.id), {
              assignedTLs: cleanedTLs,
              target: bestTarget,
              whatsapp: bestWa,
              profilePic: bestPic,
            });
            ops++;
          }
        });

        if (ops > 0 && !cancelled) {
          await batch.commit();
          await Promise.all([
            refreshStlMembers(true),
            refreshLeaderRanking(true),
            refreshTrainerRanking(true),
            refreshApprovedUsers(true),
          ]);
        }
      } catch (err) {
        console.warn('Admin auto-cleanup notice:', err);
      }
    };

    runCleanup();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, refreshStlMembers, refreshLeaderRanking, refreshTrainerRanking, refreshApprovedUsers]);

  // Auto-dismiss top announcement popup after 3 seconds once visible inside dashboard
  useEffect(() => {
    if ((isAdmin || authenticatedUser) && config.announcementActive && config.announcement && !announcementDismissed) {
      const timer = window.setTimeout(() => {
        setAnnouncementDismissed(true);
      }, 3000);
      return () => window.clearTimeout(timer);
    }
  }, [isAdmin, authenticatedUser, config.announcementActive, config.announcement, announcementDismissed]);

  // Auto-rollover right after 12:00 AM midnight so missed-day fines update automatically
  useEffect(() => {
    const scheduleMidnightTick = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        2,
        0
      );
      const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());
      return window.setTimeout(() => {
        setTodayDateKey(format(new Date(), 'yyyy-MM-dd'));
        if (isAdmin || authenticatedUser) {
          refreshAllBalancesAndLogs(true);
        }
      }, msUntilMidnight);
    };

    const timerId = scheduleMidnightTick();
    return () => window.clearTimeout(timerId);
  }, [todayDateKey, isAdmin, authenticatedUser, refreshAllBalancesAndLogs]);

  // 2. Live & Scoped User Balances + Submission Logs
  useEffect(() => {
    const needsFullBalances = isAdmin || userTab === 'sheet' || hasStlAccess || showAdminPanel;
    const now = new Date();
    const monthStartStr = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');

    if (needsFullBalances) {
      if (!isAdmin && !authenticatedUser) return;
      refreshAllBalancesAndLogs(true);

      const unsubBalances = onSnapshot(
        collection(db, 'userBalances'),
        (snapshot) => {
          const bMap: Record<string, UserBalance> = {};
          snapshot.forEach((d) => {
            bMap[d.id] = { id: d.id, ...d.data() } as UserBalance;
          });
          setUserBalances(bMap);
        },
        (err) => console.warn('Live balances listener warning:', err)
      );

      const unsubLogs = onSnapshot(
        query(collection(db, 'submissionLogs'), where('date', '>=', monthStartStr)),
        (snapshot) => {
          const logs: SubmissionLog[] = [];
          snapshot.forEach((d) => logs.push({ id: d.id, ...d.data() } as SubmissionLog));
          setSubmissionLogs(logs);
        },
        (err) => console.warn('Live submission logs listener warning:', err)
      );

      return () => {
        unsubBalances();
        unsubLogs();
      };
    }

    if (!authenticatedUser?.whatsapp) return;

    const cleanWa = normalizeWhatsapp(authenticatedUser.whatsapp) || authenticatedUser.whatsapp.replace(/\s+/g, '');
    const scopedKey = `unity_cache_user_scoped_${cleanWa}`;

    const unsubUserBal = onSnapshot(
      doc(db, 'userBalances', cleanWa),
      (balSnap) => {
        if (balSnap.exists()) {
          const balObj = { id: balSnap.id, ...balSnap.data() } as UserBalance;
          setUserBalances((prev) => ({ ...prev, [cleanWa]: balObj }));
        }
      },
      (err) => console.warn('Scoped balance listener warning:', err)
    );

    const balRef = doc(db, 'userBalances', cleanWa);
    const logQ = query(
      collection(db, 'submissionLogs'),
      where('date', '>=', monthStartStr)
    );

    let active = true;
    (async () => {
      try {
        const [balSnap, logSnap] = await Promise.all([getDoc(balRef), getDocs(logQ)]);
        if (!active) return;

        let balObj: UserBalance | undefined;
        if (balSnap.exists()) {
          balObj = { id: balSnap.id, ...balSnap.data() } as UserBalance;
          setUserBalances((prev) => ({ ...prev, [cleanWa]: balObj! }));
        }

        const logs: SubmissionLog[] = [];
        logSnap.forEach((d) => logs.push({ id: d.id, ...d.data() } as SubmissionLog));
        setSubmissionLogs(logs);

        writeCacheWithTTL(scopedKey, { balance: balObj, logs });
      } catch (err) {
        try {
          const [balCache, logCache] = await Promise.all([
            getDocFromCache(balRef),
            getDocsFromCache(logQ),
          ]);
          if (!active) return;
          if (balCache.exists()) {
            setUserBalances((prev) => ({
              ...prev,
              [cleanWa]: { id: balCache.id, ...balCache.data() } as UserBalance,
            }));
          }
          const logs: SubmissionLog[] = [];
          logCache.forEach((d) => logs.push({ id: d.id, ...d.data() } as SubmissionLog));
          setSubmissionLogs(logs);
        } catch {
          console.warn('Scoped balance/logs fetch warning:', err);
        }
      }
    })();

    return () => {
      active = false;
      unsubUserBal();
    };
  }, [
    authenticatedUser,
    authenticatedUser?.whatsapp,
    firebaseUser,
    hasStlAccess,
    isAdmin,
    refreshAllBalancesAndLogs,
    showAdminPanel,
    todayDateKey,
    userTab,
  ]);

  // 3. On-demand Lazy Loads for Modals & Admin Panel
  useEffect(() => {
    if (showQuickLinksModal || showAdminPanel) refreshQuickLinks(false);
  }, [showQuickLinksModal, showAdminPanel, refreshQuickLinks]);

  useEffect(() => {
    if (showPickingModal || showAdminPanel) refreshPickingSchedule(false);
  }, [showPickingModal, showAdminPanel, refreshPickingSchedule]);

  useEffect(() => {
    if (showAttendanceModal || showAdminPanel) refreshTeachers(false);
  }, [showAttendanceModal, showAdminPanel, refreshTeachers]);

  useEffect(() => {
    if (showDemoModal || showAdminPanel) refreshDemoMembers(false);
  }, [showDemoModal, showAdminPanel, refreshDemoMembers]);

  useEffect(() => {
    if (showSTLModal || showSTLHistory) {
      fetchCollectionOnce<STLAttendance>(
        'stlAttendance',
        query(collection(db, 'stlAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
        setStlAttendance,
        false
      );
    }
  }, [showSTLModal, showSTLHistory, fetchCollectionOnce]);

  useEffect(() => {
    if (showDemoModal || showDemoHistory) {
      fetchCollectionOnce<DemoAttendance>(
        'demoAttendance',
        query(collection(db, 'demoAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
        setDemoAttendance,
        false
      );
    }
  }, [showDemoModal, showDemoHistory, fetchCollectionOnce]);

  useEffect(() => {
    if (showTeacherHistory) {
      fetchCollectionOnce<AttendanceRecord>(
        'teacherAttendance',
        query(collection(db, 'teacherAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
        setAttendanceRecords,
        false
      );
    }
  }, [showTeacherHistory, fetchCollectionOnce]);

  // 4. Admin Pending Registrations Listener (always active when Admin is logged in) + Secondary Admin Data
  useEffect(() => {
    if (!isAdmin) return;

    const syncPendingFromDb = async () => {
      try {
        const snap = await getDocs(collection(db, 'pendingRegistrations'));
        const list: UserRegistration[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as UserRegistration));
        setPendingUsers(list);
        try {
          localStorage.setItem('unity_pending_users', JSON.stringify(list));
        } catch {}
      } catch (err) {
        console.warn('Pending sync warning:', err);
      }
    };

    syncPendingFromDb();

    const unsubPending = onSnapshot(
      collection(db, 'pendingRegistrations'),
      (snapshot) => {
        const list: UserRegistration[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as UserRegistration));
        setPendingUsers(list);
        try {
          localStorage.setItem('unity_pending_users', JSON.stringify(list));
        } catch {}
      },
      (err) => console.warn('Pending listener warning:', err)
    );

    if (showAdminPanel) {
      refreshAdminSecondaryData(false);
    }

    const pollId = showAdminPanel ? window.setInterval(syncPendingFromDb, 6000) : null;

    return () => {
      unsubPending();
      if (pollId) window.clearInterval(pollId);
    };
  }, [isAdmin, showAdminPanel, refreshAdminSecondaryData]);

  // 5. Auto-Expire Timer Timeout + Visibility/Wake Catch-up + Admin Auto-Timer Check
  const expiringTimerEndRef = useRef<number>(0);

  const expireTimer = useCallback(async () => {
    const targetEndTime = config.timerEndTime || 0;
    if (targetEndTime > 0 && expiringTimerEndRef.current === targetEndTime) {
      return;
    }
    if (targetEndTime > 0) {
      expiringTimerEndRef.current = targetEndTime;
    }

    setConfig((prev) => {
      const next = { ...prev, timerActive: false, timerEndTime: 0 };
      writeCacheWithTTL('unity_cache_config', next);
      return next;
    });

    try {
      await updateDoc(doc(db, 'config', 'global'), {
        timerActive: false,
        timerEndTime: 0,
      });
    } catch (err) {
      console.warn('Failed to auto-expire timer:', err);
    }
  }, [config.timerEndTime]);

  useEffect(() => {
    if (!config.timerActive || !config.timerEndTime) return;

    const checkExpiration = () => {
      if (Date.now() >= config.timerEndTime) {
        expireTimer();
      }
    };

    const msRemaining = config.timerEndTime - Date.now();
    if (msRemaining <= 0) {
      expireTimer();
      return;
    }

    const timeoutId = window.setTimeout(checkExpiration, msRemaining + 50);
    const safetyIntervalId = window.setInterval(checkExpiration, 5000);
    const handleVisibilityOrFocus = () => {
      if (!document.hidden) {
        checkExpiration();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(safetyIntervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [config.timerActive, config.timerEndTime, expireTimer]);

  const startTimer = useCallback(
    async (overrideDuration?: number) => {
      try {
        let duration = overrideDuration || timerDurationSelect || 1800;
        if (typeof duration !== 'number' || duration < 10 || isNaN(duration)) {
          duration = 1800;
        }
        const now = Date.now();
        const endTime = now + duration * 1000;
        expiringTimerEndRef.current = 0;

        setConfig((prev) => {
          const next = {
            ...prev,
            timerActive: true,
            timerStartedAt: now,
            timerEndTime: endTime,
            timerDuration: duration,
          };
          writeCacheWithTTL('unity_cache_config', next);
          return next;
        });

        await updateDoc(doc(db, 'config', 'global'), {
          timerActive: true,
          timerStartedAt: now,
          timerEndTime: endTime,
          timerDuration: duration,
        });
        const durationText = duration < 60 ? `${duration} seconds` : `${Math.round(duration / 60)} minutes`;
        showMsg(`Submission session started for ${durationText}!`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
      }
    },
    [showMsg, timerDurationSelect]
  );

  useEffect(() => {
    if (!isAdmin || !config.autoTimerEnabled || !config.autoTimerTime) return;
    const checkAutoStart = async () => {
      if (config.timerActive) return;
      const now = new Date();
      const currentHHMM = `${now.getHours().toString().padStart(2, '0')}:${now
        .getMinutes()
        .toString()
        .padStart(2, '0')}`;
      const todayDateStr = now.toISOString().split('T')[0];
      const currentAutoKey = `${todayDateStr}_${currentHHMM}`;

      if (currentHHMM === config.autoTimerTime && config.lastAutoStartTime !== currentAutoKey) {
        try {
          await updateDoc(doc(db, 'config', 'global'), { lastAutoStartTime: currentAutoKey });
          await startTimer(timerDurationSelect);
        } catch (err) {
          console.warn('Auto timer check failed:', err);
        }
      }
    };

    const id = window.setInterval(checkAutoStart, 30000);
    return () => window.clearInterval(id);
  }, [
    isAdmin,
    config.autoTimerEnabled,
    config.autoTimerTime,
    config.timerActive,
    config.lastAutoStartTime,
    startTimer,
    timerDurationSelect,
  ]);

  const stopTimer = async () => {
    try {
      expiringTimerEndRef.current = config.timerEndTime || 0;
      setConfig((prev) => {
        const next = { ...prev, timerActive: false, timerEndTime: 0 };
        writeCacheWithTTL('unity_cache_config', next);
        return next;
      });
      await updateDoc(doc(db, 'config', 'global'), {
        timerActive: false,
        timerEndTime: 0,
      });
      showMsg('Submission session closed', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
    }
  };

  // Auth & Profile Handlers
  const logout = async () => {
    try {
      await signOut(auth);
      setIsAdmin(false);
      localStorage.removeItem('isAdmin');
      setShowAdminPanel(false);
      setAuthenticatedUser(null);
      setStlAuthenticated(false);
      localStorage.removeItem('stlAuth');
      localStorage.removeItem('unity_user');
      setShowInstallModal(false);
      setPendingPerformanceModal(false);
      setUserTab('home');
      showMsg('Logged out successfully.', 'info');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const registerUser = async (data: {
    fullName: string;
    whatsapp: string;
    position: string;
    password: string;
    teamLeader?: string;
    vacancy?: string;
  }) => {
    try {
      const whatsapp = data.whatsapp?.trim().replace(/\s+/g, '');
      const fullName = data.fullName?.trim();
      const position = (data.position || data.vacancy || 'Team Leader') as any;
      const teamLeader = data.teamLeader ? data.teamLeader.trim() : undefined;
      const vacancy = (data.vacancy || data.position || 'Team Leader').trim();

      if (!fullName || !whatsapp || !data.password) {
        showMsg('Please fill in all required fields', 'error');
        return false;
      }

      try {
        const [approvedSnap, pendingSnap] = await Promise.all([
          getDoc(doc(db, 'registeredUsers', whatsapp)),
          getDoc(doc(db, 'pendingRegistrations', whatsapp)),
        ]);
        if (approvedSnap.exists()) {
          showMsg('This number is already registered!', 'error');
          return false;
        }
        if (pendingSnap.exists()) {
          showMsg('This number is awaiting admin approval!', 'error');
          return false;
        }
      } catch {}

      const pendingPayload: UserRegistration = {
        fullName,
        whatsapp,
        position,
        ...(teamLeader ? { teamLeader } : {}),
        vacancy,
        password: data.password,
        status: 'pending',
        createdAt: serverTimestamp(),
        id: whatsapp,
      };

      try {
        await setDoc(doc(db, 'pendingRegistrations', whatsapp), pendingPayload);
      } catch (err: any) {
        console.warn('Firestore setDoc notice (using local storage fallback):', err);
      }

      try {
        const localPending: any[] = JSON.parse(localStorage.getItem('unity_pending_users') || '[]');
        const updated = localPending.filter((p) => p.whatsapp !== whatsapp);
        updated.push({
          ...pendingPayload,
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem('unity_pending_users', JSON.stringify(updated));
      } catch {}

      setPendingUsers((prev) => {
        const exists = prev.some((p) => p.whatsapp === whatsapp);
        if (exists) return prev;
        return [...prev, { ...pendingPayload, createdAt: new Date() }];
      });

      if (!auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch {}
      }

      showMsg('Registration submitted! Please wait for admin approval.', 'success');
      return true;
    } catch (err) {
      console.warn('Registration fallback path:', err);
      showMsg('Registration submitted! Please wait for admin approval.', 'success');
      return true;
    }
  };

  const verifyAdminCredentials = async (pass: string): Promise<boolean> => {
    let currentAdminPass = initialAdminPass;
    try {
      let configDoc;
      try {
        configDoc = await getDoc(doc(db, 'systemConfig', 'adminAuth'));
      } catch {
        configDoc = await getDocFromCache(doc(db, 'systemConfig', 'adminAuth'));
      }
      if (configDoc && configDoc.exists() && configDoc.data().password) {
        currentAdminPass = configDoc.data().password;
      }
    } catch {}

    if (pass === currentAdminPass) {
      if (!auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch {}
      }
      setIsAdmin(true);
      localStorage.setItem('isAdmin', 'true');
      if (!isInstalled) {
        setShowInstallModal(true);
      }
      showMsg('Admin login successful!', 'success');
      return true;
    }
    showMsg('Incorrect admin password!', 'error');
    return false;
  };

  const loginUser = async (whatsapp: string, pass: string) => {
    const sanitizedWhatsapp = whatsapp.trim().replace(/\s+/g, '');
    try {
      if (sanitizedWhatsapp === adminEmail) {
        return await verifyAdminCredentials(pass);
      }

      let foundUser: UserRegistration | null = null;
      try {
        const userSnap = await getDoc(doc(db, 'registeredUsers', sanitizedWhatsapp));
        if (userSnap.exists()) {
          foundUser = userSnap.data() as UserRegistration;
        }
      } catch {
        try {
          const userSnap = await getDocFromCache(doc(db, 'registeredUsers', sanitizedWhatsapp));
          if (userSnap.exists()) {
            foundUser = userSnap.data() as UserRegistration;
          }
        } catch {}
      }

      // Fallback check against approvedUsers state and local cache
      if (!foundUser) {
        const memUser = approvedUsers.find((u) => u.whatsapp === sanitizedWhatsapp);
        if (memUser) {
          foundUser = memUser;
        } else {
          try {
            const localApproved: UserRegistration[] = JSON.parse(
              localStorage.getItem('unity_approved_users') || '[]'
            );
            const match = localApproved.find((u) => u.whatsapp === sanitizedWhatsapp);
            if (match) foundUser = match;
          } catch {}
        }
      }

      if (!foundUser) {
        showMsg('Invalid phone number or password!', 'error');
        return false;
      }

      if (foundUser.password !== pass) {
        showMsg('Invalid phone number or password!', 'error');
        return false;
      }

      if (foundUser.status === 'blocked') {
        showMsg('Your account has been blocked!', 'error');
        return false;
      }

      if (!auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch {}
      }

      setAuthenticatedUser(foundUser);
      localStorage.setItem('unity_user', JSON.stringify(foundUser));

      // Clear any lingering pending registration invoice once logged in!
      try {
        localStorage.removeItem('unity_last_registration_invoice');
      } catch {}

      if (!isInstalled) {
        setPendingPerformanceModal(true);
        setShowInstallModal(true);
      } else {
        setShowLoginPerformanceModal(true);
      }
      showMsg(`Welcome, ${foundUser.fullName}!`, 'success');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `registeredUsers/${whatsapp}`, showMsg);
      return false;
    }
  };

  const syncBiometricState = async (params: {
    role: 'user' | 'admin';
    enabled: boolean;
    token?: string;
    whatsapp?: string;
  }) => {
    setBiometricTick((t) => t + 1);
    try {
      if (params.role === 'admin') {
        await setDoc(
          doc(db, 'systemConfig', 'adminAuth'),
          {
            biometricEnabled: params.enabled,
            biometricToken: params.token || '',
          },
          { merge: true }
        );
      } else {
        const wa = params.whatsapp || authenticatedUser?.whatsapp;
        if (wa) {
          await updateDoc(doc(db, 'registeredUsers', wa), {
            biometricEnabled: params.enabled,
            biometricToken: params.token || '',
          });
          setApprovedUsers((prev) =>
            prev.map((u) =>
              u.whatsapp === wa
                ? { ...u, biometricEnabled: params.enabled, biometricToken: params.token || '' }
                : u
            )
          );
          if (authenticatedUser?.whatsapp === wa) {
            const updatedUser: UserRegistration = {
              ...authenticatedUser,
              biometricEnabled: params.enabled,
              biometricToken: params.token || '',
            };
            setAuthenticatedUser(updatedUser);
            try {
              localStorage.setItem('unity_user', JSON.stringify(updatedUser));
            } catch {}
          }
        }
      }
    } catch (err) {
      console.warn('Biometric sync notice:', err);
    }
  };

  const handleBiometricLogin = async (role: 'user' | 'admin'): Promise<boolean> => {
    const binding = getBiometricBinding(role);
    if (!binding || !binding.credentialId) {
      showMsg(
        'প্রথমে পাসওয়ার্ড দিয়ে লগইন করে থ্রি-লাইন মেনুর Security অপশন থেকে ফিঙ্গারপ্রিন্ট সেটআপ করুন।',
        'info'
      );
      return false;
    }

    if (!binding.enabled) {
      showMsg(
        'ফিঙ্গারপ্রিন্ট লক বর্তমানে ডিজেবল করা আছে। পাসওয়ার্ড দিয়ে লগইন করে Security থেকে ইনেবল করুন।',
        'info'
      );
      return false;
    }

    const verification = await verifyDeviceFingerprint(binding);
    if (!verification.ok) {
      showMsg(
        'message' in verification
          ? verification.message
          : 'ফিঙ্গারপ্রিন্ট যাচাই করা যায়নি।',
        'error'
      );
      return false;
    }

    if (role === 'admin') {
      try {
        const adminSnap = await getDoc(doc(db, 'systemConfig', 'adminAuth'));
        if (adminSnap.exists() && adminSnap.data()?.biometricEnabled === false) {
          setBiometricBindingEnabled('admin', false);
          setBiometricTick((t) => t + 1);
          showMsg('অ্যাডমিন ফিঙ্গারপ্রিন্ট লক বর্তমানে ডিজেবল করা আছে।', 'error');
          return false;
        }
      } catch {}

      if (!auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch {}
      }
      setIsAdmin(true);
      localStorage.setItem('isAdmin', 'true');
      if (!isInstalled) {
        setShowInstallModal(true);
      }
      showMsg('ফিঙ্গারপ্রিন্টের মাধ্যমে অ্যাডমিন লগইন সফল হয়েছে!', 'success');
      return true;
    }

    const targetWa = (binding.whatsapp || '').trim();
    if (!targetWa) {
      removeBiometricBinding('user');
      setBiometricTick((t) => t + 1);
      showMsg('অ্যাকাউন্টের তথ্য পাওয়া যায়নি। পাসওয়ার্ড দিয়ে পুনরায় লগইন করুন।', 'error');
      return false;
    }

    const cleanTargetWa = normalizeWhatsapp(targetWa);
    let foundUser: UserRegistration | null = null;
    try {
      const userSnap = await getDoc(doc(db, 'registeredUsers', targetWa));
      if (userSnap.exists()) {
        foundUser = userSnap.data() as UserRegistration;
      } else {
        const allUsersSnap = await getDocs(collection(db, 'registeredUsers'));
        const matched = allUsersSnap.docs.find((d) => {
          const dData = d.data() as UserRegistration;
          return (
            d.id === targetWa ||
            dData.whatsapp === targetWa ||
            (cleanTargetWa && normalizeWhatsapp(dData.whatsapp) === cleanTargetWa)
          );
        });
        if (matched) {
          foundUser = matched.data() as UserRegistration;
        }
      }
    } catch {
      const memMatch = approvedUsers.find(
        (u) => u.whatsapp === targetWa || (cleanTargetWa && normalizeWhatsapp(u.whatsapp) === cleanTargetWa)
      );
      if (memMatch) foundUser = memMatch;
    }

    if (!foundUser) {
      removeBiometricBinding('user');
      setApprovedUsers((prev) => {
        const filtered = prev.filter(
          (u) => u.whatsapp !== targetWa && normalizeWhatsapp(u.whatsapp) !== cleanTargetWa
        );
        try {
          localStorage.setItem('unity_approved_users', JSON.stringify(filtered));
        } catch {}
        return filtered;
      });
      setBiometricTick((t) => t + 1);
      showMsg(
        'আপনার অ্যাকাউন্টটি অ্যাডমিন ডিলিট করেছেন। ফিঙ্গারপ্রিন্ট লগইন আর কাজ করবে না।',
        'error'
      );
      return false;
    }

    if (foundUser.status !== 'active') {
      showMsg(
        'আপনার অ্যাকাউন্টটি অ্যাডমিন ডিঅ্যাক্টিভেট বা ব্লক করেছেন। ফিঙ্গারপ্রিন্ট লগইন আর কাজ করবে না।',
        'error'
      );
      return false;
    }

    if (foundUser.biometricEnabled === false) {
      setBiometricBindingEnabled('user', false);
      setBiometricTick((t) => t + 1);
      showMsg(
        'আপনার অ্যাকাউন্টের ফিঙ্গারপ্রিন্ট লক ডিজেবল করা আছে। পাসওয়ার্ড দিয়ে লগইন করুন।',
        'error'
      );
      return false;
    }

    if (!auth.currentUser) {
      try {
        await signInAnonymously(auth);
      } catch {}
    }

    setAuthenticatedUser(foundUser);
    localStorage.setItem('unity_user', JSON.stringify(foundUser));
    try {
      localStorage.removeItem('unity_last_registration_invoice');
    } catch {}

    if (!isInstalled) {
      setPendingPerformanceModal(true);
      setShowInstallModal(true);
    } else {
      setShowLoginPerformanceModal(true);
    }
    showMsg(`স্বাগতম, ${foundUser.fullName}! ফিঙ্গারপ্রিন্ট লগইন সফল হয়েছে।`, 'success');
    return true;
  };

  const approveUser = async (pendingUser: UserRegistration) => {
    const wa = pendingUser.whatsapp.trim();
    const docId = pendingUser.id || wa;
    const activeUser: UserRegistration = {
      ...pendingUser,
      whatsapp: wa,
      status: 'active',
      id: wa,
    };

    // 1. Optimistically remove from pending list immediately
    setPendingUsers((prev) => prev.filter((u) => u.whatsapp !== wa && u.id !== docId && u.id !== wa));

    // 2. Optimistically add to approved list immediately
    setApprovedUsers((prev) => {
      const exists = prev.some((u) => u.whatsapp === wa);
      const next = exists ? prev.map((u) => (u.whatsapp === wa ? activeUser : u)) : [...prev, activeUser];
      try {
        localStorage.setItem('unity_approved_users', JSON.stringify(next));
      } catch {}
      return next;
    });

    // 3. Update localStorage for pending users immediately
    try {
      const localPending: any[] = JSON.parse(localStorage.getItem('unity_pending_users') || '[]');
      const updated = localPending.filter((u) => u.whatsapp !== wa && u.id !== docId && u.id !== wa);
      localStorage.setItem('unity_pending_users', JSON.stringify(updated));
    } catch {}

    // 4. Clear any saved registration invoice for this user so it never shows again
    try {
      const savedInv = localStorage.getItem('unity_last_registration_invoice');
      if (savedInv) {
        const parsed = JSON.parse(savedInv);
        if (parsed.whatsapp === wa) {
          localStorage.removeItem('unity_last_registration_invoice');
        }
      }
    } catch {}

    // 5. Prepare deterministic doc refs so optimistic state and Supabase share real IDs (reuse existing entries if found)
    const cleanWa = normalizeWhatsapp(wa);
    const cleanName = normalizeName(pendingUser.fullName);
    const isStlPos = pendingUser.position === 'STL' || pendingUser.position === 'Senior Team Leader';

    const matchesPerson = (entry: { name?: string; whatsapp?: string }) => {
      const eWa = normalizeWhatsapp(entry.whatsapp);
      if (cleanWa && eWa && cleanWa === eWa) return true;
      const eName = normalizeName(entry.name || '');
      if (cleanName && eName && cleanName === eName && (!cleanWa || !eWa || cleanWa === eWa)) {
        return true;
      }
      return false;
    };

    const existingMember =
      pendingUser.position === 'Team Leader'
        ? members.find((m) => m.type === 'leader' && matchesPerson(m))
        : pendingUser.position === 'Team Trainer'
          ? members.find((m) => m.type === 'trainer' && matchesPerson(m))
          : pendingUser.position === 'Counsellor'
            ? members.find((m) => m.type === 'counsellor' && matchesPerson(m))
            : undefined;

    const existingLeaderRank =
      pendingUser.position === 'Team Leader' ? leaderRanking.find((r) => matchesPerson(r)) : undefined;
    const existingTrainerRank =
      pendingUser.position === 'Team Trainer' ? trainerRanking.find((r) => matchesPerson(r)) : undefined;
    const existingStl = isStlPos ? stlMembers.find((s) => matchesPerson(s)) : undefined;
    const existingTeacher =
      pendingUser.position === 'Teacher'
        ? teachers.find((t) => normalizeName(t.name) === cleanName)
        : undefined;

    const memberRef =
      !existingMember &&
      (pendingUser.position === 'Team Leader' ||
        pendingUser.position === 'Team Trainer' ||
        pendingUser.position === 'Counsellor')
        ? doc(collection(db, 'members'))
        : null;
    const leaderRankRef =
      !existingLeaderRank && pendingUser.position === 'Team Leader'
        ? doc(collection(db, 'leaderRanking'))
        : null;
    const trainerRankRef =
      !existingTrainerRank && pendingUser.position === 'Team Trainer'
        ? doc(collection(db, 'trainerRanking'))
        : null;
    const stlRef = !existingStl && isStlPos ? doc(collection(db, 'stlMembers')) : null;
    const teacherRef =
      !existingTeacher && pendingUser.position === 'Teacher' ? doc(collection(db, 'teachers')) : null;

    if (pendingUser.position === 'Team Leader') {
      if (existingMember) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === existingMember.id
              ? ({ ...m, whatsapp: wa, profilePic: pendingUser.profilePic || (m as any).profilePic || '' } as any)
              : m
          )
        );
      } else if (memberRef) {
        setMembers((prev) => [
          ...prev,
          { id: memberRef.id, name: pendingUser.fullName, type: 'leader', whatsapp: wa, createdAt: new Date() } as any,
        ]);
      }
      if (existingLeaderRank) {
        setLeaderRanking((prev) =>
          prev.map((r) => (r.id === existingLeaderRank.id ? { ...r, whatsapp: wa } : r))
        );
      } else if (leaderRankRef) {
        setLeaderRanking((prev) => [
          ...prev,
          { id: leaderRankRef.id, name: pendingUser.fullName, score: 0, leads: 0, whatsapp: wa, createdAt: new Date() } as any,
        ]);
      }
    } else if (pendingUser.position === 'Team Trainer') {
      if (existingMember) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === existingMember.id
              ? ({ ...m, whatsapp: wa, profilePic: pendingUser.profilePic || (m as any).profilePic || '' } as any)
              : m
          )
        );
      } else if (memberRef) {
        setMembers((prev) => [
          ...prev,
          { id: memberRef.id, name: pendingUser.fullName, type: 'trainer', whatsapp: wa, createdAt: new Date() } as any,
        ]);
      }
      if (existingTrainerRank) {
        setTrainerRanking((prev) =>
          prev.map((r) => (r.id === existingTrainerRank.id ? { ...r, whatsapp: wa } : r))
        );
      } else if (trainerRankRef) {
        setTrainerRanking((prev) => [
          ...prev,
          { id: trainerRankRef.id, name: pendingUser.fullName, score: 0, leads: 0, whatsapp: wa, createdAt: new Date() } as any,
        ]);
      }
    } else if (isStlPos) {
      if (existingStl) {
        setStlMembers((prev) => {
          const next = prev.map((s) => (s.id === existingStl.id ? { ...s, whatsapp: wa } : s));
          writeCacheWithTTL('unity_cache_stlMembers', next);
          return next;
        });
      } else if (stlRef) {
        setStlMembers((prev) => {
          const next = [
            ...prev,
            { id: stlRef.id, name: pendingUser.fullName, whatsapp: wa, assignedTLs: [], createdAt: new Date() } as any,
          ];
          writeCacheWithTTL('unity_cache_stlMembers', next);
          return next;
        });
      }
    } else if (pendingUser.position === 'Teacher' && !existingTeacher && teacherRef) {
      setTeachers((prev) => [
        ...prev,
        { id: teacherRef.id, name: pendingUser.fullName, createdAt: new Date() } as any,
      ]);
    } else if (pendingUser.position === 'Counsellor' && !existingMember && memberRef) {
      setMembers((prev) => [
        ...prev,
        { id: memberRef.id, name: pendingUser.fullName, type: 'counsellor' as any, whatsapp: wa, createdAt: new Date() } as any,
      ]);
    }

    showMsg(`${pendingUser.fullName} has been approved!`, 'success');

    // 6. Asynchronously sync to Supabase
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, 'registeredUsers', wa);
      batch.set(userRef, {
        ...pendingUser,
        status: 'active',
        id: wa,
      });
      batch.delete(doc(db, 'pendingRegistrations', docId));
      if (docId !== wa) {
        batch.delete(doc(db, 'pendingRegistrations', wa));
      }

      if (pendingUser.position === 'Team Leader') {
        if (existingMember) {
          batch.update(doc(db, 'members', existingMember.id), {
            whatsapp: wa,
            profilePic: pendingUser.profilePic || (existingMember as any).profilePic || '',
          });
        } else if (memberRef) {
          batch.set(memberRef, {
            name: pendingUser.fullName,
            type: 'leader',
            whatsapp: wa,
            createdAt: serverTimestamp(),
          });
        }
        if (existingLeaderRank) {
          batch.update(doc(db, 'leaderRanking', existingLeaderRank.id), { whatsapp: wa });
        } else if (leaderRankRef) {
          batch.set(leaderRankRef, {
            name: pendingUser.fullName,
            score: 0,
            leads: 0,
            whatsapp: wa,
            createdAt: serverTimestamp(),
          });
        }
      } else if (pendingUser.position === 'Team Trainer') {
        if (existingMember) {
          batch.update(doc(db, 'members', existingMember.id), {
            whatsapp: wa,
            profilePic: pendingUser.profilePic || (existingMember as any).profilePic || '',
          });
        } else if (memberRef) {
          batch.set(memberRef, {
            name: pendingUser.fullName,
            type: 'trainer',
            whatsapp: wa,
            createdAt: serverTimestamp(),
          });
        }
        if (existingTrainerRank) {
          batch.update(doc(db, 'trainerRanking', existingTrainerRank.id), { whatsapp: wa });
        } else if (trainerRankRef) {
          batch.set(trainerRankRef, {
            name: pendingUser.fullName,
            score: 0,
            leads: 0,
            whatsapp: wa,
            createdAt: serverTimestamp(),
          });
        }
      } else if (isStlPos) {
        if (existingStl) {
          batch.update(doc(db, 'stlMembers', existingStl.id), { whatsapp: wa });
        } else if (stlRef) {
          batch.set(stlRef, {
            name: pendingUser.fullName,
            whatsapp: wa,
            assignedTLs: [],
            createdAt: serverTimestamp(),
          });
        }
      } else if (pendingUser.position === 'Teacher' && !existingTeacher && teacherRef) {
        batch.set(teacherRef, {
          name: pendingUser.fullName,
          createdAt: serverTimestamp(),
        });
      } else if (pendingUser.position === 'Counsellor' && !existingMember && memberRef) {
        batch.set(memberRef, {
          name: pendingUser.fullName,
          type: 'counsellor' as any,
          whatsapp: wa,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (err: any) {
      console.warn('Firestore batch notice on approveUser:', err);
      try {
        await setDoc(doc(db, 'registeredUsers', wa), activeUser);
        await deleteDoc(doc(db, 'pendingRegistrations', docId)).catch(() => null);
        if (docId !== wa) {
          await deleteDoc(doc(db, 'pendingRegistrations', wa)).catch(() => null);
        }
      } catch (err2) {
        console.warn('Fallback single write notice:', err2);
      }
    }
  };

  const rejectUser = async (id: string) => {
    const cleanId = id.trim();

    // 1. Optimistically remove from pending list immediately
    setPendingUsers((prev) => prev.filter((u) => u.id !== cleanId && u.whatsapp !== cleanId));

    // 2. Update localStorage for pending users immediately
    try {
      const localPending: any[] = JSON.parse(localStorage.getItem('unity_pending_users') || '[]');
      const updated = localPending.filter((u) => u.id !== cleanId && u.whatsapp !== cleanId);
      localStorage.setItem('unity_pending_users', JSON.stringify(updated));
    } catch {}

    // 3. Clear any saved registration invoice if it belongs to this rejected user
    try {
      const savedInv = localStorage.getItem('unity_last_registration_invoice');
      if (savedInv) {
        const parsed = JSON.parse(savedInv);
        if (parsed.whatsapp === cleanId || parsed.invoiceNo?.includes(cleanId.slice(-4))) {
          localStorage.removeItem('unity_last_registration_invoice');
        }
      }
    } catch {}

    showMsg('Registration rejected', 'info');

    // 4. Asynchronously delete from Firestore
    try {
      await deleteDoc(doc(db, 'pendingRegistrations', cleanId));
    } catch (err) {
      console.warn('Firestore deleteDoc notice on reject:', err);
    }
  };

  const toggleUserBlock = async (u: UserRegistration) => {
    const nextStatus = u.status === 'blocked' ? 'active' : 'blocked';
    try {
      await updateDoc(doc(db, 'registeredUsers', u.whatsapp), { status: nextStatus });
      setApprovedUsers((prev) =>
        prev.map((x) => (x.whatsapp === u.whatsapp ? { ...x, status: nextStatus } : x))
      );
      showMsg(nextStatus === 'blocked' ? 'User blocked' : 'User unblocked');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `registeredUsers/${u.whatsapp}`, showMsg);
    }
  };

  const changeUserPassword = async (whatsapp: string, newPass: string) => {
    setApprovedUsers((prev) =>
      prev.map((u) => (u.whatsapp === whatsapp ? { ...u, password: newPass } : u))
    );
    try {
      await updateDoc(doc(db, 'registeredUsers', whatsapp), { password: newPass });
      showMsg('Password updated successfully', 'success');
    } catch {
      showMsg('Saved locally', 'info');
    }
  };

  const deleteUser = (whatsapp: string) => {
    setShowConfirm({
      title: 'Delete this user and all their associated data?',
      onConfirm: async () => {
        const cleanWa = normalizeWhatsapp(whatsapp);
        setApprovedUsers((prev) => {
          const updated = prev.filter(
            (u) => u.whatsapp !== whatsapp && normalizeWhatsapp(u.whatsapp) !== cleanWa
          );
          try {
            localStorage.setItem('unity_approved_users', JSON.stringify(updated));
          } catch {}
          return updated;
        });
        try {
          const userSnap = await getDoc(doc(db, 'registeredUsers', whatsapp));
          const userData = userSnap.data() as UserRegistration | undefined;
          const userName = userData?.fullName || '';
          const cleanUserName = normalizeName(userName);

          const isMatch = (entry: { name?: string; whatsapp?: string }) => {
            const eWa = normalizeWhatsapp(entry.whatsapp);
            if (cleanWa && eWa && cleanWa === eWa) return true;
            const eName = normalizeName(entry.name || '');
            return Boolean(cleanUserName && eName && cleanUserName === eName && (!cleanWa || !eWa || cleanWa === eWa));
          };

          const batch = writeBatch(db);
          batch.delete(doc(db, 'registeredUsers', whatsapp));

          const [membersSnap, leaderSnap, trainerSnap, stlSnap] = await Promise.all([
            getDocs(collection(db, 'members')),
            getDocs(collection(db, 'leaderRanking')),
            getDocs(collection(db, 'trainerRanking')),
            getDocs(collection(db, 'stlMembers')),
          ]);

          const removedRefs = new Set<string>([whatsapp, cleanWa, `member_${cleanWa}`, `user-${cleanWa}`, `user-${whatsapp}`]);
          if (cleanUserName) removedRefs.add(cleanUserName);

          for (const memberDoc of membersSnap.docs) {
            const mData = memberDoc.data() as Member;
            if (isMatch(mData)) {
              removedRefs.add(memberDoc.id);
              batch.delete(memberDoc.ref);
              const resultsSnap = await getDocs(
                query(collection(db, 'results'), where('memberId', '==', memberDoc.id))
              );
              resultsSnap.forEach((r) => batch.delete(r.ref));
            }
          }

          leaderSnap.forEach((r) => {
            const rData = r.data() as RankingMember;
            if (isMatch(rData)) {
              removedRefs.add(r.id);
              batch.delete(r.ref);
            }
          });

          trainerSnap.forEach((r) => {
            const rData = r.data() as RankingMember;
            if (isMatch(rData)) {
              batch.delete(r.ref);
            }
          });

          const deletedStlIds = new Set<string>();
          stlSnap.forEach((s) => {
            const sData = s.data() as STLMember;
            if (isMatch(sData)) {
              deletedStlIds.add(s.id);
              batch.delete(s.ref);
            }
          });

          stlSnap.forEach((s) => {
            if (deletedStlIds.has(s.id)) return;
            const sData = s.data() as STLMember;
            if (Array.isArray(sData.assignedTLs) && sData.assignedTLs.length > 0) {
              const filtered = sData.assignedTLs.filter((ref) => {
                const refWa = normalizeWhatsapp(ref.replace(/^(member_|user-)/, ''));
                const refName = normalizeName(ref);
                return !removedRefs.has(ref) && !(cleanWa && refWa === cleanWa) && !(cleanUserName && refName === cleanUserName);
              });
              if (filtered.length !== sData.assignedTLs.length) {
                batch.update(s.ref, { assignedTLs: filtered });
              }
            }
          });

          await batch.commit();
          const currentBio = getBiometricBinding('user');
          if (
            currentBio?.whatsapp &&
            (currentBio.whatsapp === whatsapp ||
              (cleanWa && normalizeWhatsapp(currentBio.whatsapp) === cleanWa))
          ) {
            removeBiometricBinding('user');
            setBiometricTick((t) => t + 1);
          }
          await Promise.all([
            refreshApprovedUsers(true),
            refreshLeaderRanking(true),
            refreshTrainerRanking(true),
            refreshStlMembers(true),
          ]);
          showMsg('User deleted successfully');
          setShowConfirm(null);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `registeredUsers/${whatsapp}`, showMsg);
        }
      },
    });
  };

  const currentAuthUser = useMemo(() => {
    return (
      approvedUsers.find((u) => u.whatsapp === authenticatedUser?.whatsapp) || authenticatedUser
    );
  }, [approvedUsers, authenticatedUser]);

  const myMember = useMemo(() => {
    if (!currentAuthUser) return null;
    const cleanWa = normalizeWhatsapp(currentAuthUser.whatsapp || '');
    const cleanName = normalizeName(currentAuthUser.fullName || '');
    return (
      members.find(
        (m) =>
          (cleanWa && normalizeWhatsapp(m.whatsapp) === cleanWa) ||
          (cleanName && normalizeName(m.name) === cleanName)
      ) || null
    );
  }, [members, currentAuthUser]);

  const syncProfileImageToUser = async (avatarValue: string, successText: string) => {
    if (!currentAuthUser?.whatsapp) {
      showMsg('Please log in first!', 'error');
      return;
    }
    setSavingPic(true);
    try {
      const cleanWa = currentAuthUser.whatsapp.replace(/\s+/g, '');
      const cleanName = normalizeName(currentAuthUser.fullName || '');

      await updateDoc(doc(db, 'registeredUsers', currentAuthUser.whatsapp), {
        profilePic: avatarValue,
      });

      const matchedMembers = members.filter(
        (m) =>
          (m.whatsapp && m.whatsapp.replace(/\s+/g, '') === cleanWa) ||
          (cleanName && m.name && normalizeName(m.name) === cleanName)
      );
      if (matchedMembers.length > 0) {
        await Promise.all(
          matchedMembers.map((m) =>
            updateDoc(doc(db, 'members', m.id), { profilePic: avatarValue } as any).catch(() => null)
          )
        );
        const matchedIds = new Set(matchedMembers.map((m) => m.id));
        setMembers((prev) =>
          prev.map((m) => (matchedIds.has(m.id) ? ({ ...m, profilePic: avatarValue } as any) : m))
        );
      }

      const matchedStl = stlMembers.find(
        (s) =>
          ((s as any).whatsapp && (s as any).whatsapp.replace(/\s+/g, '') === cleanWa) ||
          (cleanName && s.name && normalizeName(s.name) === cleanName)
      );
      if (matchedStl?.id) {
        try {
          await updateDoc(doc(db, 'stlMembers', matchedStl.id), {
            profilePic: avatarValue,
          } as any);
          setStlMembers((prev) => {
            const next = prev.map((s) =>
              s.id === matchedStl.id ? ({ ...s, profilePic: avatarValue } as any) : s
            );
            writeCacheWithTTL('unity_cache_stlMembers', next);
            return next;
          });
        } catch {}
      }

      const updatedUser = { ...currentAuthUser, profilePic: avatarValue };
      setAuthenticatedUser(updatedUser);
      setApprovedUsers((prev) => {
        const next = prev.map((u) => (u.whatsapp === updatedUser.whatsapp ? updatedUser : u));
        try {
          localStorage.setItem('unity_approved_users', JSON.stringify(next));
          writeCacheWithTTL('unity_cache_registeredUsers', next);
        } catch {}
        return next;
      });
      localStorage.setItem('unity_user', JSON.stringify(updatedUser));
      showMsg(successText, 'success');
    } catch {
      showMsg('Failed to update profile picture', 'error');
    } finally {
      setSavingPic(false);
    }
  };

  const handleProfilePicFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showMsg('Please select a valid image file!', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showMsg('Image file size must not exceed 5 MB!', 'error');
      return;
    }
    setSavingPic(true);
    try {
      const compressed = await compressImageFile(file, 220, 'image/jpeg', 0.72);
      await syncProfileImageToUser(compressed, 'Profile picture updated successfully!');
    } catch {
      showMsg('Failed to process image', 'error');
      setSavingPic(false);
    }
  };

  const handleSelectCartoonAvatar = async (cartoonId: string) => {
    await syncProfileImageToUser(`cartoon:${cartoonId}`, 'Cartoon avatar updated successfully!');
  };

  const handleRemoveProfilePic = async () => {
    await syncProfileImageToUser('', 'Profile picture removed!');
  };

  const handleUpdatePasswordFromProfile = async (newPassword: string) => {
    if (!newPassword || newPassword.trim().length < 4) {
      showMsg('Password must be at least 4 characters!', 'error');
      return;
    }
    if (!currentAuthUser?.whatsapp) return;
    setUpdatingPass(true);
    try {
      await updateDoc(doc(db, 'registeredUsers', currentAuthUser.whatsapp), {
        password: newPassword,
      });
      const updatedUser = { ...currentAuthUser, password: newPassword };
      setAuthenticatedUser(updatedUser);
      setApprovedUsers((prev) =>
        prev.map((u) => (u.whatsapp === updatedUser.whatsapp ? updatedUser : u))
      );
      localStorage.setItem('unity_user', JSON.stringify(updatedUser));
      showMsg('Password updated successfully!', 'success');
    } catch {
      showMsg('Failed to update password!', 'error');
    } finally {
      setUpdatingPass(false);
    }
  };

  // Audit Log helper
  const writeAuditLog = async (
    whatsapp: string,
    userName: string,
    action: string,
    amount?: number,
    reason?: string,
    date?: string
  ) => {
    try {
      await addDoc(collection(db, 'auditLogs'), {
        whatsapp,
        userName,
        action,
        amount: amount || 0,
        reason: reason || '',
        date: date || '',
        performedBy: 'Admin',
        createdAt: serverTimestamp(),
      });
      if (showAdminPanel) {
        await fetchCollectionOnce<AuditLog>(
          'auditLogs',
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50)),
          setAuditLogs,
          true
        );
      }
    } catch (err) {
      console.warn('Failed to write audit log:', err);
    }
  };

  // Submission & Stats Calculation
  const submitResult = async (
    rawMemberId: string,
    lead: number,
    convert: number,
    personalLead: number
  ) => {
    if (!config.timerActive || (config.timerEndTime > 0 && Date.now() >= config.timerEndTime)) {
      if (config.timerActive && config.timerEndTime > 0 && Date.now() >= config.timerEndTime) {
        expireTimer();
      }
      showMsg('সাবমিশন টাইমার এখন বন্ধ আছে!', 'error');
      return;
    }
    try {
      const cleanWa = normalizeWhatsapp(currentAuthUser?.whatsapp || '');
      const cleanName = normalizeName(currentAuthUser?.fullName || '');

      let member =
        members.find((m) => m.id === rawMemberId) ||
        members.find(
          (m) =>
            (cleanWa && normalizeWhatsapp(m.whatsapp) === cleanWa) ||
            (cleanName && normalizeName(m.name) === cleanName)
        );

      let memberId = member?.id || rawMemberId;
      if (!memberId || memberId === 'undefined' || memberId === 'null') {
        memberId = cleanWa ? `member_${cleanWa}` : `member_${Date.now().toString(36)}`;
      }

      // Auto-register missing member entry if approved user's member record wasn't created yet
      if (!member && currentAuthUser) {
        const userPosLower = (currentAuthUser.position || '').toLowerCase();
        const inferredType: Member['type'] = userPosLower.includes('trainer')
          ? 'trainer'
          : userPosLower.includes('counsellor')
            ? ('counsellor' as any)
            : 'leader';
        const newMemberPayload: any = {
          name: currentAuthUser.fullName,
          type: inferredType,
          whatsapp: currentAuthUser.whatsapp || '',
          profilePic: currentAuthUser.profilePic || '',
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'members', memberId), newMemberPayload, { merge: true });
        member = { id: memberId, ...newMemberPayload } as Member;
        setMembers((prev) =>
          prev.some((m) => m.id === memberId) ? prev : [member!, ...prev]
        );
      }

      const cleanMemberWa = (member?.whatsapp || cleanWa || '').replace(/\s+/g, '');
      const prevResult =
        results[memberId] ||
        (cleanMemberWa ? results[cleanMemberWa] : undefined) ||
        { lead: 0, convert: 0, personalLead: 0 };
      const diffScore = convert - (prevResult.convert || 0);
      const diffLeads = personalLead - (prevResult.personalLead || 0);

      await setDoc(doc(db, 'results', memberId), {
        memberId,
        lead,
        convert,
        personalLead,
        submitted: true,
        updatedAt: serverTimestamp(),
      });

      setResults((prev) => ({
        ...prev,
        [memberId]: {
          id: memberId,
          memberId,
          lead,
          convert,
          personalLead,
          submitted: true,
          updatedAt: { seconds: Math.floor(Date.now() / 1000) } as any,
        },
      }));

      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const memberWaNorm = normalizeWhatsapp(member?.whatsapp);
      const memberNameNorm = normalizeName(member?.name || '');
      const matchedApproved = approvedUsers.find(
        (u) =>
          (cleanWa && normalizeWhatsapp(u.whatsapp) === cleanWa) ||
          (memberWaNorm && normalizeWhatsapp(u.whatsapp) === memberWaNorm) ||
          (cleanName && normalizeName(u.fullName) === cleanName) ||
          (memberNameNorm && normalizeName(u.fullName) === memberNameNorm)
      );
      const rawResolvedWa =
        member?.whatsapp || matchedApproved?.whatsapp || currentAuthUser?.whatsapp || '';
      const resolvedWhatsapp = normalizeWhatsapp(rawResolvedWa) || rawResolvedWa;

      const logDocId = `${memberId}_${todayStr}`;
      await setDoc(
        doc(db, 'submissionLogs', logDocId),
        {
          whatsapp: resolvedWhatsapp,
          memberId,
          memberName: member?.name || currentAuthUser?.fullName || '',
          date: todayStr,
          lead,
          convert,
          personalLead,
          submittedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Optimistically update local submissionLogs & cache so no real-time listener delay occurs
      const localLogEntry: SubmissionLog = {
        id: logDocId,
        whatsapp: resolvedWhatsapp,
        memberId,
        memberName: member?.name || currentAuthUser?.fullName || '',
        date: todayStr,
        lead,
        convert,
        personalLead,
        submittedAt: { seconds: Math.floor(Date.now() / 1000) },
      };
      setSubmissionLogs((prev) => {
        const exists = prev.some((l) => l.id === logDocId);
        const next = exists
          ? prev.map((l) => (l.id === logDocId ? localLogEntry : l))
          : [...prev, localLogEntry];
        const cleanAuthWa = normalizeWhatsapp(currentAuthUser?.whatsapp || '');
        if (cleanAuthWa && normalizeWhatsapp(resolvedWhatsapp) === cleanAuthWa) {
          writeCacheWithTTL(`unity_cache_user_scoped_${cleanAuthWa}`, {
            balance: userBalances[cleanAuthWa],
            logs: next,
          });
        }
        return next;
      });

      if (member?.type === 'leader' && diffScore !== 0) {
        setConfig((prev) => ({
          ...prev,
          totalConverts: Math.max(0, (prev.totalConverts || 0) + diffScore),
        }));
        await updateDoc(doc(db, 'config', 'global'), {
          totalConverts: increment(diffScore),
        });
      }

      const memberTypeLower = (member?.type || currentAuthUser?.position || '').toLowerCase();
      const isLeader = memberTypeLower.includes('leader');
      const isTrainer = memberTypeLower.includes('trainer');

      if (isLeader || isTrainer) {
        const rankingList = isLeader ? leaderRanking : trainerRanking;
        const targetMemberName = member?.name || currentAuthUser?.fullName || '';
        const cleanMemberName = normalizeName(targetMemberName);
        const cleanResolvedWa = normalizeWhatsapp(resolvedWhatsapp);
        const rankingEntry = rankingList.find(
          (r) =>
            (member?.id && r.id === member.id) ||
            (cleanResolvedWa && (r.id === cleanResolvedWa || normalizeWhatsapp((r as any).whatsapp) === cleanResolvedWa)) ||
            (cleanMemberName && r.name && (normalizeName(r.name) === cleanMemberName || normalizeName(r.name).includes(cleanMemberName) || cleanMemberName.includes(normalizeName(r.name))))
        );
        const coll = isLeader ? 'leaderRanking' : 'trainerRanking';
        const setRankingState = isLeader ? setLeaderRanking : setTrainerRanking;

        if (rankingEntry) {
          const currentScore = Number(rankingEntry.score || 0);
          const currentLeads = Number(rankingEntry.leads || 0);
          const projectedScore = currentScore + diffScore;
          const nextScore = Math.max(convert, projectedScore);
          const nextLeads = Math.max(personalLead, currentLeads + diffLeads);

          if (diffScore !== 0 || diffLeads !== 0 || nextScore !== currentScore || !rankingEntry.name) {
            await updateDoc(doc(db, coll, rankingEntry.id), {
              name: rankingEntry.name || member.name,
              whatsapp: (rankingEntry as any).whatsapp || resolvedWhatsapp,
              score: projectedScore < convert ? convert : increment(diffScore),
              leads: currentLeads + diffLeads < personalLead ? personalLead : increment(diffLeads),
            });
            setRankingState((prev) => {
              const next = prev
                .map((r) =>
                  r.id === rankingEntry.id
                    ? {
                        ...r,
                        name: r.name || member!.name,
                        whatsapp: (r as any).whatsapp || resolvedWhatsapp,
                        score: nextScore,
                        leads: nextLeads,
                      }
                    : r
                )
                .sort((a, b) => (b.score || 0) - (a.score || 0));
              writeCacheWithTTL(`unity_cache_${coll}`, next);
              return next;
            });
          }
        } else {
          const addedRef = await addDoc(collection(db, coll), {
            name: member.name,
            score: convert,
            leads: personalLead,
            whatsapp: resolvedWhatsapp,
            createdAt: serverTimestamp(),
          });
          setRankingState((prev) => {
            const next = [
              ...prev,
              { id: addedRef.id, name: member!.name, score: convert, leads: personalLead, whatsapp: resolvedWhatsapp, createdAt: serverTimestamp() } as RankingMember,
            ].sort((a, b) => (b.score || 0) - (a.score || 0));
            writeCacheWithTTL(`unity_cache_${coll}`, next);
            return next;
          });
        }
      }

      showMsg('রিপোর্ট সফলভাবে সাবমিট হয়েছে!', 'success');

      const memberName = member?.name || currentAuthUser?.fullName || 'সদস্য';
      const userPos = (currentAuthUser?.position || '').toLowerCase();
      const memberPos = ((member as any)?.position || '').toLowerCase();
      const posStr = (userPos || memberPos).toLowerCase();

      let roleName = 'সদস্য';
      if (posStr.includes('trainer') || posStr.includes('ট্রেনার') || posStr.includes('ট্রেইনার')) {
        roleName = 'টিম ট্রেইনার';
      } else if (
        posStr.includes('stl') ||
        posStr.includes('senior team leader') ||
        posStr.includes('সিনিয়র') ||
        posStr.includes('senior')
      ) {
        roleName = 'এসটিএল';
      } else if (
        posStr.includes('leader') ||
        posStr.includes('লিডার') ||
        member?.type === 'leader'
      ) {
        roleName = 'টিম লিডার';
      } else {
        roleName = member?.type === 'leader' ? 'টিম লিডার' : 'টিম ট্রেইনার';
      }

      const rate = roleName === 'টিম ট্রেইনার' ? 50 : roleName === 'এসটিএল' ? 25 : 60;
      const earnedAmount = convert * rate;

      let ratingTier: SubmissionFeedbackData['ratingTier'] = 'angry';
      let feedbackMsg = '';

      if (convert === 0) {
        ratingTier = 'angry';
        feedbackMsg = `${roleName} হিসেবে আজ আপনার কোনো কনভার্ট হয়নি। দ্রুত কাজের গতি বাড়ান এবং আজই কনভার্ট নিশ্চিত করার চেষ্টা করুন।`;
      } else if (convert <= 2) {
        ratingTier = 'strict';
        feedbackMsg = `${roleName} হিসেবে আজ মাত্র ${convert}টি কনভার্ট হয়েছে! মাসিক টার্গেট পূরণ করতে কাজের গতি আরও বাড়ান।`;
      } else if (convert <= 4) {
        ratingTier = 'disappointed';
        feedbackMsg = `${roleName} হিসেবে আজ ${convert}টি কনভার্ট জমা হয়েছে। দৈনিক ফলাফল আরও শক্তিশালী করতে মনোযোগী থাকুন।`;
      } else if (convert < 10) {
        ratingTier = 'happy';
        feedbackMsg = `দারুণ কাজ করেছেন ${roleName} হিসেবে! আজ ${convert}টি কনভার্ট সম্পন্ন হয়েছে। এই ধারাবাহিকতা বজায় রাখুন!`;
      } else {
        ratingTier = 'legend';
        feedbackMsg = `অসাধারণ পারফরম্যান্স! ${roleName} হিসেবে আজ ${convert}টি কনভার্ট সম্পন্ন করেছেন।`;
      }

      if ((roleName === 'টিম লিডার' && convert >= 6) || (roleName === 'টিম ট্রেইনার' && convert >= 4)) {
        feedbackMsg += ' অভিনন্দন! আপনি আজকের পারফরম্যান্স বোনাসের জন্য যোগ্য হয়েছেন।';
      }

      let personalLeadFeedback = '';
      if (personalLead <= 2) {
        personalLeadFeedback = `আজ মাত্র ${personalLead}টি পার্সোনাল লিড সংগ্রহ হয়েছে। দ্রুত লিড সংগ্রহের কাজ বাড়ান।`;
      } else if (personalLead <= 5) {
        personalLeadFeedback = `আজ ${personalLead}টি পার্সোনাল লিড জমা হয়েছে। টার্গেট বাড়াতে আরও চেষ্টা করুন।`;
      } else if (personalLead <= 8) {
        personalLeadFeedback = `আজ ${personalLead}টি পার্সোনাল লিড সংগ্রহ হয়েছে — এটি একটি ভালো ও স্থিতিশীল অগ্রগতি।`;
      } else {
        personalLeadFeedback = `চমৎকার! আজ আপনি ${personalLead}টি পার্সোনাল লিড সংগ্রহ করেছেন!`;
      }

      const now = new Date();
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const daysRemaining = Math.max(0, lastDayOfMonth - now.getDate());

      setSubmissionFeedbackData({
        memberName,
        role: roleName,
        convert,
        lead,
        personalLead,
        estimatedEarnings: earnedAmount,
        feedbackText: feedbackMsg,
        personalLeadFeedback,
        ratingTier,
        daysRemaining,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'results', showMsg);
    }
  };

  const computeUserSubmissionStats = useCallback(
    (userWhatsapp: string, memberId?: string) => {
      const now = new Date();
      const todayStr = todayDateKey || format(now, 'yyyy-MM-dd');
      const currentMonthKey = todayStr.slice(0, 7);
      const [ty, tm, td] = todayStr.split('-').map(Number);
      const currentYear = ty || now.getFullYear();
      const currentMonth = tm ? tm - 1 : now.getMonth();
      const dayOfMonth = td || now.getDate();
      const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

      const isFineSystemActive = config.fineSystemActive !== false;
      const defaultStartOfMonth = format(new Date(currentYear, currentMonth, 1), 'yyyy-MM-dd');
      // Always count from the 1st of the current month unless an explicit current-month start date is set
      const fineStartDateStr =
        config.fineStartDate &&
        config.fineStartDate >= defaultStartOfMonth &&
        config.fineStartDate <= todayStr
          ? config.fineStartDate
          : defaultStartOfMonth;

      const [fy, fm, fd] = fineStartDateStr.split('-').map(Number);
      const startDayObj = new Date(fy, fm - 1, fd);
      const nowDayObj = new Date(currentYear, currentMonth, dayOfMonth);
      const activeFineDaysRange = Math.max(
        0,
        Math.round((nowDayObj.getTime() - startDayObj.getTime()) / (1000 * 60 * 60 * 24)) + 1
      );
      // Past completed days (midnight 12:00 AM has already passed for these dates)
      const completedPastDays = Math.max(0, activeFineDaysRange - 1);

      const cleanWaInput = normalizeWhatsapp(userWhatsapp || '');
      const rawMemberMatch = memberId ? members.find((x) => x.id === memberId) : undefined;
      const matchedUser = approvedUsers.find(
        (x) =>
          (cleanWaInput && normalizeWhatsapp(x.whatsapp) === cleanWaInput) ||
          (memberId && x.memberId === memberId) ||
          (rawMemberMatch?.name && normalizeName(x.fullName) === normalizeName(rawMemberMatch.name))
      );

      const resolvedNameRaw = matchedUser?.fullName || rawMemberMatch?.name || '';
      const resolvedNameNorm = normalizeName(resolvedNameRaw);
      const resolvedWa = cleanWaInput || normalizeWhatsapp(matchedUser?.whatsapp || rawMemberMatch?.whatsapp || '');

      const matchedMembers = members.filter((m) => {
        if (memberId && m.id === memberId) return true;
        const mWa = normalizeWhatsapp(m.whatsapp);
        if (resolvedWa && mWa && mWa === resolvedWa) return true;
        const mName = normalizeName(m.name);
        if (resolvedNameNorm && mName && mName === resolvedNameNorm && (!resolvedWa || !mWa || resolvedWa === mWa)) {
          return true;
        }
        return false;
      });

      const candidateMemberIds = new Set<string>();
      if (memberId) candidateMemberIds.add(memberId);
      if (matchedUser?.memberId) candidateMemberIds.add(matchedUser.memberId);
      matchedMembers.forEach((m) => candidateMemberIds.add(m.id));

      const candidateWas = new Set<string>();
      if (resolvedWa) candidateWas.add(resolvedWa);
      if (userWhatsapp && userWhatsapp.replace(/\s+/g, '')) {
        candidateWas.add(userWhatsapp.replace(/\s+/g, ''));
      }
      if (matchedUser?.whatsapp) {
        const w = normalizeWhatsapp(matchedUser.whatsapp);
        if (w) candidateWas.add(w);
      }
      matchedMembers.forEach((m) => {
        const w = normalizeWhatsapp(m.whatsapp);
        if (w) candidateWas.add(w);
      });
      candidateWas.forEach((w) => {
        candidateMemberIds.add(`member_${w}`);
        candidateMemberIds.add(`user-${w}`);
      });

      const candidateNames = new Set<string>();
      if (resolvedNameNorm) candidateNames.add(resolvedNameNorm);
      matchedMembers.forEach((m) => {
        const n = normalizeName(m.name);
        if (n) candidateNames.add(n);
      });

      const userLogs = submissionLogs.filter((log) => {
        if (log.memberId && candidateMemberIds.has(log.memberId)) return true;
        const logWa = normalizeWhatsapp(log.whatsapp);
        if (logWa && candidateWas.has(logWa)) return true;
        const logName = normalizeName(log.memberName || '');
        if (logName && candidateNames.has(logName)) {
          if (!logWa || candidateWas.size === 0 || candidateWas.has(logWa)) {
            return true;
          }
        }
        return false;
      });

      const submittedDaysSet = new Set<string>();
      userLogs.forEach((log) => {
        if (log.date) {
          const [y, m] = log.date.split('-').map(Number);
          if (y === currentYear && m === currentMonth + 1) {
            submittedDaysSet.add(log.date);
          }
        }
        if (log.submittedAt) {
          try {
            const subDate =
              typeof log.submittedAt.toDate === 'function'
                ? log.submittedAt.toDate()
                : new Date(
                    log.submittedAt.seconds ? log.submittedAt.seconds * 1000 : log.submittedAt
                  );
            if (!isNaN(subDate.getTime()) && subDate.getFullYear() === currentYear && subDate.getMonth() === currentMonth) {
              const dStr = format(subDate, 'yyyy-MM-dd');
              submittedDaysSet.add(dStr);
              if (subDate.getHours() < 6) {
                const prev = new Date(subDate);
                prev.setDate(prev.getDate() - 1);
                if (prev.getFullYear() === currentYear && prev.getMonth() === currentMonth) {
                  submittedDaysSet.add(format(prev, 'yyyy-MM-dd'));
                }
              }
            }
          } catch {}
        }
      });

      // Match active session results across all candidate keys and credit the actual updatedAt date
      const matchingResults: Result[] = [];
      candidateMemberIds.forEach((id) => {
        if (results[id]) matchingResults.push(results[id]);
      });
      candidateWas.forEach((wa) => {
        if (results[wa]) matchingResults.push(results[wa]);
      });

      matchingResults.forEach((memberRes) => {
        if (!memberRes?.submitted) return;
        let creditedFromTimestamp = false;
        if (memberRes.updatedAt) {
          try {
            const resDate =
              typeof (memberRes.updatedAt as any).toDate === 'function'
                ? (memberRes.updatedAt as any).toDate()
                : new Date(
                    (memberRes.updatedAt as any).seconds
                      ? (memberRes.updatedAt as any).seconds * 1000
                      : memberRes.updatedAt
                  );
            if (!isNaN(resDate.getTime()) && resDate.getFullYear() === currentYear && resDate.getMonth() === currentMonth) {
              submittedDaysSet.add(format(resDate, 'yyyy-MM-dd'));
              creditedFromTimestamp = true;
              if (resDate.getHours() < 6) {
                const prev = new Date(resDate);
                prev.setDate(prev.getDate() - 1);
                if (prev.getFullYear() === currentYear && prev.getMonth() === currentMonth) {
                  submittedDaysSet.add(format(prev, 'yyyy-MM-dd'));
                }
              }
            }
          } catch {}
        }
        if (!creditedFromTimestamp) {
          submittedDaysSet.add(todayStr);
        }
      });

      const isTodaySubmitted = submittedDaysSet.has(todayStr);
      const totalWorkingDays = config.workingDaysInMonth || totalDaysInMonth;

      const submittedDaysInPeriod = (Array.from(submittedDaysSet) as string[]).filter(
        (dateStr) =>
          typeof dateStr === 'string' && dateStr >= fineStartDateStr && dateStr <= todayStr
      ).length;

      const submittedPastDays = (Array.from(submittedDaysSet) as string[]).filter(
        (dateStr) =>
          typeof dateStr === 'string' && dateStr >= fineStartDateStr && dateStr < todayStr
      ).length;

      // Missed days only accrue once 12:00 AM midnight passes for that day
      const missedDaysCount = Math.max(0, completedPastDays - submittedPastDays);

      const remainingDays = Math.max(0, totalDaysInMonth - dayOfMonth);
      const submissionPercentage =
        activeFineDaysRange > 0
          ? Math.min(100, Math.round((submittedDaysInPeriod / activeFineDaysRange) * 100))
          : 0;
      const attendancePercentage =
        totalWorkingDays > 0
          ? Math.min(100, Math.round((submittedDaysInPeriod / totalWorkingDays) * 100))
          : 0;

      const currentFineRate = config.fineAmount !== undefined ? config.fineAmount : 10;
      let userBalObj: UserBalance | undefined =
        (resolvedWa && userBalances[resolvedWa]) ||
        (userWhatsapp && userBalances[userWhatsapp]) ||
        (memberId && userBalances[memberId]) ||
        undefined;

      if (!userBalObj) {
        for (const id of candidateMemberIds) {
          if (userBalances[id]) {
            userBalObj = userBalances[id];
            break;
          }
        }
      }
      if (!userBalObj) {
        userBalObj = (Object.values(userBalances) as UserBalance[]).find((bal) => {
          const bWa = normalizeWhatsapp(bal.whatsapp);
          const bName = normalizeName(bal.userName || '');
          return (
            (bWa && candidateWas.has(bWa)) ||
            (bal.id && candidateMemberIds.has(bal.id)) ||
            (bName && candidateNames.has(bName) && (!bWa || candidateWas.size === 0 || candidateWas.has(bWa)))
          );
        });
      }

      const uniqueWaivedMissedDays = Array.from(
        new Set(
          (userBalObj?.waivedDays || []).filter(
            (d) =>
              Boolean(d) &&
              d >= fineStartDateStr &&
              d < todayStr &&
              !submittedDaysSet.has(d)
          )
        )
      );
      const waivedDaysCount = uniqueWaivedMissedDays.length;
      const effectiveMissedDays = Math.max(0, missedDaysCount - waivedDaysCount);

      const rawFine = isFineSystemActive ? effectiveMissedDays * currentFineRate : 0;
      const waivedAmount =
        userBalObj?.waivedFinesMonth && userBalObj.waivedFinesMonth !== currentMonthKey
          ? 0
          : userBalObj?.waivedFines || 0;
      const manualAdj = userBalObj?.manualAdjustments || 0;
      const totalFine = Math.max(0, rawFine + manualAdj - waivedAmount);

      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      let lastSubmissionDate = 'No record';
      if (submittedDaysSet.size > 0) {
        const sortedDates = Array.from(submittedDaysSet).sort().reverse();
        const [y, m, d] = sortedDates[0].split('-');
        lastSubmissionDate = `${parseInt(d, 10)} ${monthNames[parseInt(m, 10) - 1]}, ${y}`;
      } else if (isTodaySubmitted) {
        lastSubmissionDate = `${dayOfMonth} ${monthNames[currentMonth]}, ${currentYear}`;
      }

      let submissionStatus: 'Submitted' | 'Pending' | 'Missed' = 'Pending';
      if (isTodaySubmitted) submissionStatus = 'Submitted';
      else if (!config.timerActive && dayOfMonth > 0) submissionStatus = 'Missed';

      return {
        totalWorkingDays,
        submittedDays: submittedDaysInPeriod,
        missedDays: effectiveMissedDays,
        rawMissedDays: missedDaysCount,
        waivedDaysCount,
        remainingDays,
        submissionPercentage,
        attendancePercentage,
        rawFine,
        waivedAmount,
        manualAdj,
        totalFine,
        isFineSystemActive,
        fineStartDate: fineStartDateStr,
        lastSubmissionDate,
        submissionStatus,
        currentFineRate,
        isTodaySubmitted,
      };
    },
    [approvedUsers, config, members, results, submissionLogs, todayDateKey, userBalances]
  );

  // Helper to resolve canonical userBalance doc key and existing balance record
  const resolveBalanceTarget = useCallback(
    (userKey: string, userName: string) => {
      const cleanName = normalizeName(userName);
      const cleanInputKey = normalizeWhatsapp(userKey || '');
      const rawInputKey = (userKey || '').replace(/\s+/g, '');
      const matchedAppUser = approvedUsers.find(
        (u) =>
          (cleanInputKey && normalizeWhatsapp(u.whatsapp) === cleanInputKey) ||
          (cleanName && normalizeName(u.fullName) === cleanName)
      );
      const matchedMember = members.find(
        (m) =>
          m.id === userKey ||
          (cleanInputKey && normalizeWhatsapp(m.whatsapp) === cleanInputKey) ||
          (cleanName && normalizeName(m.name) === cleanName)
      );
      const resolvedWa = normalizeWhatsapp(
        matchedAppUser?.whatsapp ||
          matchedMember?.whatsapp ||
          (userKey !== matchedMember?.id ? userKey : '')
      );
      const primaryKey = resolvedWa || matchedMember?.id || cleanInputKey || rawInputKey || userKey;
      const existing =
        userBalances[primaryKey] ||
        (resolvedWa && userBalances[resolvedWa]) ||
        (matchedMember?.id && userBalances[matchedMember.id]) ||
        userBalances[userKey] ||
        Object.values(userBalances).find((b) => {
          const bal = b as UserBalance;
          return (
            (resolvedWa && normalizeWhatsapp(bal.whatsapp) === resolvedWa) ||
            (cleanName && normalizeName(bal.userName || '') === cleanName)
          );
        }) || {
          whatsapp: resolvedWa || primaryKey,
          userName,
          balance: 0,
          waivedFines: 0,
          waivedDays: [],
          manualAdjustments: 0,
        };
      return {
        primaryKey,
        resolvedWa,
        memberId: matchedMember?.id,
        existing,
      };
    },
    [approvedUsers, members, userBalances]
  );

  // Fine & Balance Admin Handlers
  const updateFineRate = async (amount: number) => {
    try {
      await updateDoc(doc(db, 'config', 'global'), { fineAmount: amount });
      await writeAuditLog('SYSTEM', 'All Users', 'Update Fine Settings', amount, `৳${amount}/day`);
      showMsg(`Fine rate updated to ৳${amount}/day!`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
    }
  };

  const toggleFineSystem = async (active: boolean) => {
    try {
      await updateDoc(doc(db, 'config', 'global'), { fineSystemActive: active });
      await writeAuditLog(
        'SYSTEM',
        'All Users',
        'Toggle Fine System',
        0,
        active ? 'Enabled' : 'Disabled'
      );
      showMsg(`Fine system ${active ? 'enabled' : 'disabled'}!`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
    }
  };

  // Clear All Fines: clears everyone's fine amount to ৳0 while keeping missed days & all submission details intact
  const clearAllFineData = async () => {
    try {
      const now = new Date();
      const todayStr = format(now, 'yyyy-MM-dd');
      const currentMonthKey = format(now, 'yyyy-MM');
      const monthStartStr = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');

      await updateDoc(doc(db, 'config', 'global'), {
        fineStartDate: monthStartStr,
        finesResetAt: new Date().toISOString(),
      });

      const batch = writeBatch(db);
      const nextBalances: Record<string, UserBalance> = { ...userBalances };
      const processedKeys = new Set<string>();

      const clearSingleTarget = (wa: string, memberId: string | undefined, displayName: string) => {
        const cleanWa = (wa || '').replace(/\s+/g, '');
        const key = cleanWa || memberId || '';
        if (!key || processedKeys.has(key)) return;
        processedKeys.add(key);

        const stats = computeUserSubmissionStats(cleanWa, memberId);
        const prev =
          userBalances[key] ||
          (memberId && userBalances[memberId]) ||
          ({
            whatsapp: cleanWa,
            userName: displayName,
            balance: 0,
            waivedDays: [],
            waivedFines: 0,
            manualAdjustments: 0,
          } as UserBalance);

        const updatedDoc: UserBalance = {
          ...prev,
          id: key,
          whatsapp: cleanWa || prev.whatsapp || '',
          userName: displayName || prev.userName || '',
          waivedFines: stats.rawFine,
          waivedFinesMonth: currentMonthKey,
          manualAdjustments: 0,
          balance: 0,
          clearedAt: new Date().toISOString(),
          updatedAt: serverTimestamp(),
        };
        nextBalances[key] = updatedDoc;
        batch.set(doc(db, 'userBalances', key), updatedDoc, { merge: true });

        // Remove any legacy duplicate doc keyed by memberId when WhatsApp key exists
        if (cleanWa && memberId && memberId !== cleanWa && userBalances[memberId]) {
          delete nextBalances[memberId];
          batch.delete(doc(db, 'userBalances', memberId));
        }
      };

      approvedUsers.forEach((u) => {
        const matchedM = members.find(
          (m) =>
            m.name.trim().toLowerCase() === u.fullName.trim().toLowerCase() ||
            (u.whatsapp &&
              m.whatsapp &&
              m.whatsapp.replace(/\s+/g, '') === u.whatsapp.replace(/\s+/g, ''))
        );
        clearSingleTarget(u.whatsapp, matchedM?.id, u.fullName);
      });

      members.forEach((m) => {
        clearSingleTarget(m.whatsapp || '', m.id, m.name);
      });

      setUserBalances(nextBalances);
      writeCacheWithTTL('unity_cache_allBalancesAndLogs', {
        bMap: nextBalances,
        logs: submissionLogs,
      });

      await batch.commit();
      await writeAuditLog(
        'SYSTEM',
        'All Users',
        'Clear All Fines',
        0,
        `Cleared fines to ৳0 (submission & missed-day details preserved, ${todayStr})`
      );
      showMsg('All fines cleared to ৳0! Missed days & history details remain preserved.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
    }
  };

  const handleAllReset = async () => {
    if (!isAdmin) return;
    try {
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      await updateDoc(doc(db, 'config', 'global'), {
        fineStartDate: todayStr,
        finesResetAt: new Date().toISOString(),
        totalConverts: 0,
        timerActive: false,
        timerEndTime: 0,
      });

      const batch = writeBatch(db);
      members.forEach((m) => {
        batch.set(
          doc(db, 'userBalances', m.id),
          {
            whatsapp: m.whatsapp || '',
            userName: m.name,
            waivedFines: 0,
            waivedDays: [],
            manualAdjustments: 0,
            balance: 0,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        if (m.whatsapp) {
          batch.set(
            doc(db, 'userBalances', m.whatsapp.replace(/\s+/g, '')),
            {
              whatsapp: m.whatsapp.replace(/\s+/g, ''),
              userName: m.name,
              waivedFines: 0,
              waivedDays: [],
              manualAdjustments: 0,
              balance: 0,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
      });

      const resultsSnap = await getDocs(collection(db, 'results'));
      resultsSnap.forEach((d) => batch.delete(d.ref));
      leaderRanking.forEach((r) => batch.update(doc(db, 'leaderRanking', r.id), { score: 0, leads: 0 }));
      trainerRanking.forEach((r) =>
        batch.update(doc(db, 'trainerRanking', r.id), { score: 0, leads: 0 })
      );
      await batch.commit();

      let iterations = 0;
      while (iterations < 10) {
        const snapshot = await getDocs(query(collection(db, 'submissionLogs'), limit(200)));
        if (snapshot.empty) break;
        const logBatch = writeBatch(db);
        snapshot.forEach((d) => logBatch.delete(d.ref));
        await logBatch.commit();
        iterations++;
      }

      await Promise.all([
        refreshAllBalancesAndLogs(true),
        refreshLeaderRanking(true),
        refreshTrainerRanking(true),
      ]);
      await writeAuditLog('SYSTEM', 'All Users', 'ALL SYSTEM RESET', 0, 'Complete system reset');
      showMsg('All system data reset successfully!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'global_reset', showMsg);
    }
  };

  const adminUpdateBalance = async (
    userKey: string,
    userName: string,
    amount: number,
    isDeduct: boolean,
    reason: string
  ) => {
    try {
      const currentMonthKey = format(new Date(), 'yyyy-MM');
      const { primaryKey, resolvedWa, memberId, existing } = resolveBalanceTarget(
        userKey,
        userName
      );
      const currentStats = computeUserSubmissionStats(resolvedWa || primaryKey, memberId);
      const targetTotal = isDeduct
        ? Math.max(0, currentStats.totalFine - amount)
        : currentStats.totalFine + amount;
      const newManual = targetTotal - currentStats.rawFine + currentStats.waivedAmount;

      const updatedDoc: UserBalance = {
        ...existing,
        id: primaryKey,
        whatsapp: resolvedWa || existing.whatsapp || primaryKey,
        userName,
        waivedFines: currentStats.waivedAmount,
        waivedFinesMonth: existing.waivedFinesMonth || currentMonthKey,
        manualAdjustments: newManual,
        updatedAt: serverTimestamp(),
      };

      const nextBalances = { ...userBalances, [primaryKey]: updatedDoc };
      if (memberId && memberId !== primaryKey && nextBalances[memberId]) {
        delete nextBalances[memberId];
      }
      setUserBalances(nextBalances);
      writeCacheWithTTL('unity_cache_allBalancesAndLogs', {
        bMap: nextBalances,
        logs: submissionLogs,
      });

      await setDoc(doc(db, 'userBalances', primaryKey), updatedDoc, { merge: true });
      if (memberId && memberId !== primaryKey && userBalances[memberId]) {
        await deleteDoc(doc(db, 'userBalances', memberId));
      }

      await writeAuditLog(
        primaryKey,
        userName,
        isDeduct ? 'Deduct Fine' : 'Add Fine',
        amount,
        reason
      );
      showMsg(
        `Fine ${isDeduct ? 'deducted' : 'added'} successfully! Current Fine: ৳${targetTotal}`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userBalances/${userKey}`, showMsg);
    }
  };

  const adminWaiveFine = async (
    userKey: string,
    userName: string,
    amount: number,
    reason: string
  ) => {
    try {
      const currentMonthKey = format(new Date(), 'yyyy-MM');
      const { primaryKey, resolvedWa, memberId, existing } = resolveBalanceTarget(
        userKey,
        userName
      );
      const currentWaived =
        existing.waivedFinesMonth && existing.waivedFinesMonth !== currentMonthKey
          ? 0
          : existing.waivedFines || 0;

      const updatedDoc: UserBalance = {
        ...existing,
        id: primaryKey,
        whatsapp: resolvedWa || existing.whatsapp || primaryKey,
        userName,
        waivedFines: currentWaived + amount,
        waivedFinesMonth: currentMonthKey,
        updatedAt: serverTimestamp(),
      };

      const nextBalances = { ...userBalances, [primaryKey]: updatedDoc };
      setUserBalances(nextBalances);
      writeCacheWithTTL('unity_cache_allBalancesAndLogs', {
        bMap: nextBalances,
        logs: submissionLogs,
      });

      await setDoc(doc(db, 'userBalances', primaryKey), updatedDoc, { merge: true });
      if (memberId && memberId !== primaryKey && userBalances[memberId]) {
        await deleteDoc(doc(db, 'userBalances', memberId));
      }
      await writeAuditLog(primaryKey, userName, 'Waive Fine', amount, reason);
      showMsg(`৳${amount} fine waived successfully!`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userBalances/${userKey}`, showMsg);
    }
  };

  const adminRemoveDayFine = async (
    userKey: string,
    userName: string,
    dateStr: string,
    reason: string
  ) => {
    try {
      const { primaryKey, resolvedWa, memberId, existing } = resolveBalanceTarget(
        userKey,
        userName
      );
      const currentWaivedDays = [...(existing.waivedDays || [])];
      if (!currentWaivedDays.includes(dateStr)) currentWaivedDays.push(dateStr);

      const updatedDoc: UserBalance = {
        ...existing,
        id: primaryKey,
        whatsapp: resolvedWa || existing.whatsapp || primaryKey,
        userName,
        waivedDays: currentWaivedDays,
        updatedAt: serverTimestamp(),
      };

      const nextBalances = { ...userBalances, [primaryKey]: updatedDoc };
      setUserBalances(nextBalances);
      writeCacheWithTTL('unity_cache_allBalancesAndLogs', {
        bMap: nextBalances,
        logs: submissionLogs,
      });

      await setDoc(doc(db, 'userBalances', primaryKey), updatedDoc, { merge: true });
      if (memberId && memberId !== primaryKey && userBalances[memberId]) {
        await deleteDoc(doc(db, 'userBalances', memberId));
      }
      await writeAuditLog(
        primaryKey,
        userName,
        'Remove Day Fine',
        config.fineAmount ?? 10,
        reason,
        dateStr
      );
      showMsg(`Missed day (${dateStr}) fine removed!`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userBalances/${userKey}`, showMsg);
    }
  };

  const adminWaiveDay1ForAll = async () => {
    try {
      const now = new Date();
      const day1Str = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
      const batch = writeBatch(db);
      const keysProcessed = new Set<string>();
      const nextBalances: Record<string, UserBalance> = { ...userBalances };

      approvedUsers.forEach((u) => {
        const cleanWa = (u.whatsapp || '').replace(/\s+/g, '');
        if (cleanWa && !keysProcessed.has(cleanWa)) {
          keysProcessed.add(cleanWa);
          const existing = userBalances[cleanWa] || {
            whatsapp: cleanWa,
            userName: u.fullName,
            balance: 0,
            waivedFines: 0,
            manualAdjustments: 0,
            waivedDays: [],
          };
          const days = [...(existing.waivedDays || [])];
          if (!days.includes(day1Str)) days.push(day1Str);
          const updated = { ...existing, id: cleanWa, waivedDays: days, updatedAt: serverTimestamp() };
          nextBalances[cleanWa] = updated;
          batch.set(doc(db, 'userBalances', cleanWa), updated, { merge: true });
        }
      });

      members.forEach((m) => {
        const key = (m.whatsapp || '').replace(/\s+/g, '') || m.id;
        if (key && !keysProcessed.has(key)) {
          keysProcessed.add(key);
          const existing = userBalances[key] || {
            whatsapp: (m.whatsapp || '').replace(/\s+/g, ''),
            userName: m.name,
            balance: 0,
            waivedFines: 0,
            manualAdjustments: 0,
            waivedDays: [],
          };
          const days = [...(existing.waivedDays || [])];
          if (!days.includes(day1Str)) days.push(day1Str);
          const updated = { ...existing, id: key, waivedDays: days, updatedAt: serverTimestamp() };
          nextBalances[key] = updated;
          batch.set(doc(db, 'userBalances', key), updated, { merge: true });
        }
      });

      setUserBalances(nextBalances);
      writeCacheWithTTL('unity_cache_allBalancesAndLogs', {
        bMap: nextBalances,
        logs: submissionLogs,
      });

      await batch.commit();
      await writeAuditLog('SYSTEM', 'All Users', 'Waive Day 1 Fine', 0, `${day1Str} fixed`);
      showMsg(`Day 1 fine (${day1Str}) waived for all members!`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'userBalances', showMsg);
    }
  };

  const adminRecalculateFine = async (whatsapp: string, userName: string) => {
    try {
      const { primaryKey, resolvedWa, memberId, existing } = resolveBalanceTarget(
        whatsapp,
        userName
      );
      const stats = computeUserSubmissionStats(resolvedWa || primaryKey, memberId);
      const updatedDoc: UserBalance = {
        ...existing,
        id: primaryKey,
        whatsapp: resolvedWa || existing.whatsapp || primaryKey,
        userName,
        balance: existing.balance ?? 0,
        updatedAt: serverTimestamp(),
      };
      const nextBalances = { ...userBalances, [primaryKey]: updatedDoc };
      setUserBalances(nextBalances);
      writeCacheWithTTL('unity_cache_allBalancesAndLogs', {
        bMap: nextBalances,
        logs: submissionLogs,
      });

      await setDoc(doc(db, 'userBalances', primaryKey), updatedDoc, { merge: true });
      await writeAuditLog(
        primaryKey,
        userName,
        'Recalculate Fine',
        stats.totalFine,
        `Fine recalculated: ৳${stats.totalFine}`
      );
      showMsg(`Fine recalculated for ${userName} (৳${stats.totalFine})!`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userBalances/${whatsapp}`, showMsg);
    }
  };

  // Ranking & Member Mutations
  const resetAndSyncRankings = async () => {
    setShowConfirm({
      title: 'Clear and Re-sync All Rankings?',
      message:
        'This will clear existing rankings and rebuild them from approved users and roster members.',
      onConfirm: async () => {
        try {
          const batch = writeBatch(db);
          leaderRanking.forEach((r) => batch.delete(doc(db, 'leaderRanking', r.id)));
          trainerRanking.forEach((r) => batch.delete(doc(db, 'trainerRanking', r.id)));

          const dedupedUsers = deduplicateApprovedUsers(approvedUsers);
          const dedupedAllMembers = deduplicateMembers(members, results);

          const addedLeaderNames = new Set<string>();
          const addedTrainerNames = new Set<string>();

          dedupedUsers.forEach((u) => {
            if (u.status === 'blocked') return;
            const isLeader = u.position === 'Team Leader';
            const isTrainer = u.position === 'Team Trainer';
            const nameKey = normalizeName(u.fullName);
            if (!nameKey) return;
            if (isLeader && !addedLeaderNames.has(nameKey)) {
              addedLeaderNames.add(nameKey);
              batch.set(doc(collection(db, 'leaderRanking')), {
                name: u.fullName,
                score: (u as any).score || 0,
                leads: (u as any).leads || 0,
                whatsapp: u.whatsapp,
                createdAt: serverTimestamp(),
              });
            } else if (isTrainer && !addedTrainerNames.has(nameKey)) {
              addedTrainerNames.add(nameKey);
              batch.set(doc(collection(db, 'trainerRanking')), {
                name: u.fullName,
                score: (u as any).score || 0,
                leads: (u as any).leads || 0,
                whatsapp: u.whatsapp,
                createdAt: serverTimestamp(),
              });
            }
          });

          dedupedAllMembers.forEach((m) => {
            const nameKey = normalizeName(m.name);
            if (!nameKey) return;
            if (m.type === 'leader' && !addedLeaderNames.has(nameKey)) {
              addedLeaderNames.add(nameKey);
              batch.set(doc(collection(db, 'leaderRanking')), {
                name: m.name,
                score: 0,
                leads: 0,
                whatsapp: m.whatsapp || '',
                createdAt: serverTimestamp(),
              });
            } else if (m.type === 'trainer' && !addedTrainerNames.has(nameKey)) {
              addedTrainerNames.add(nameKey);
              batch.set(doc(collection(db, 'trainerRanking')), {
                name: m.name,
                score: 0,
                leads: 0,
                whatsapp: m.whatsapp || '',
                createdAt: serverTimestamp(),
              });
            }
          });

          await batch.commit();
          await Promise.all([refreshLeaderRanking(true), refreshTrainerRanking(true)]);
          showMsg('Rankings re-synced successfully!', 'success');
          setShowConfirm(null);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'reset_sync_rankings', showMsg);
        }
      },
    });
  };

  const syncMembersToRankings = async () => {
    try {
      const batch = writeBatch(db);
      let count = 0;
      const dedupedUsers = deduplicateApprovedUsers(approvedUsers);
      const dedupedAllMembers = deduplicateMembers(members, results);

      const seenLeaderKeys = new Set(leaderRanking.map((r) => normalizeName(r.name)).filter(Boolean));
      const seenLeaderWas = new Set(leaderRanking.map((r) => normalizeWhatsapp(r.whatsapp)).filter(Boolean));
      const seenTrainerKeys = new Set(trainerRanking.map((r) => normalizeName(r.name)).filter(Boolean));
      const seenTrainerWas = new Set(trainerRanking.map((r) => normalizeWhatsapp(r.whatsapp)).filter(Boolean));

      dedupedUsers.forEach((u) => {
        if (u.status === 'blocked') return;
        const isLeader = u.position === 'Team Leader';
        const isTrainer = u.position === 'Team Trainer';
        if (!isLeader && !isTrainer) return;
        const nameKey = normalizeName(u.fullName);
        const waKey = normalizeWhatsapp(u.whatsapp);
        const seenNames = isLeader ? seenLeaderKeys : seenTrainerKeys;
        const seenWas = isLeader ? seenLeaderWas : seenTrainerWas;
        const exists = (waKey && seenWas.has(waKey)) || (nameKey && seenNames.has(nameKey));
        if (!exists && nameKey) {
          seenNames.add(nameKey);
          if (waKey) seenWas.add(waKey);
          const coll = isLeader ? 'leaderRanking' : 'trainerRanking';
          batch.set(doc(collection(db, coll)), {
            name: u.fullName,
            score: 0,
            leads: 0,
            whatsapp: u.whatsapp,
            createdAt: serverTimestamp(),
          });
          count++;
        }
      });

      dedupedAllMembers.forEach((m) => {
        if (m.type !== 'leader' && m.type !== 'trainer') return;
        const isLeader = m.type === 'leader';
        const nameKey = normalizeName(m.name);
        const waKey = normalizeWhatsapp(m.whatsapp);
        const seenNames = isLeader ? seenLeaderKeys : seenTrainerKeys;
        const seenWas = isLeader ? seenLeaderWas : seenTrainerWas;
        const exists = (waKey && seenWas.has(waKey)) || (nameKey && seenNames.has(nameKey));
        if (!exists && nameKey) {
          seenNames.add(nameKey);
          if (waKey) seenWas.add(waKey);
          const coll = isLeader ? 'leaderRanking' : 'trainerRanking';
          batch.set(doc(collection(db, coll)), {
            name: m.name,
            score: 0,
            leads: 0,
            whatsapp: m.whatsapp || '',
            createdAt: serverTimestamp(),
          });
          count++;
        }
      });

      if (count > 0) {
        await batch.commit();
        await Promise.all([refreshLeaderRanking(true), refreshTrainerRanking(true)]);
        showMsg(`${count} member(s) added to rankings!`, 'success');
      } else {
        showMsg('All members are already included in rankings', 'info');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'sync_rankings', showMsg);
    }
  };

  const addMember = async (name: string, type: 'leader' | 'trainer', target = 0) => {
    const trimmed = name.trim();
    const cleanNew = normalizeName(trimmed);
    if (!trimmed || !cleanNew) return;

    const existingMember = members.find(
      (m) => m.type === type && normalizeName(m.name) === cleanNew
    );
    if (existingMember) {
      if (target > 0) {
        await updateMemberTarget(existingMember.id, target);
      } else {
        showMsg(`${existingMember.name} ইতিমধ্যেই তালিকায় আছেন!`, 'info');
      }
      return;
    }

    try {
      const batch = writeBatch(db);
      batch.set(doc(collection(db, 'members')), {
        name: trimmed,
        type,
        target: Number(target) || 0,
        createdAt: serverTimestamp(),
      });
      const coll = type === 'leader' ? 'leaderRanking' : 'trainerRanking';
      const rankingList = type === 'leader' ? leaderRanking : trainerRanking;
      const existingRank = rankingList.find((r) => normalizeName(r.name) === cleanNew);
      if (!existingRank) {
        batch.set(doc(collection(db, coll)), {
          name: trimmed,
          score: 0,
          leads: 0,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      if (type === 'leader') refreshLeaderRanking(true);
      else refreshTrainerRanking(true);
      showMsg(`${trimmed} added!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'members', showMsg);
    }
  };

  const updateMemberTarget = async (id: string, target: number) => {
    try {
      await updateDoc(doc(db, 'members', id), { target: Math.max(0, Number(target) || 0) });
      showMsg('Target updated!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `members/${id}`, showMsg);
    }
  };

  const deleteMember = (id: string) => {
    const member = members.find((m) => m.id === id);
    setShowConfirm({
      title: `Delete ${member?.name || 'this member'}?`,
      onConfirm: async () => {
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'members', id));

          const memberNameKey = normalizeName(member?.name || '');
          const memberWaKey = normalizeWhatsapp(member?.whatsapp);

          if (member && (member.type === 'leader' || member.type === 'trainer')) {
            const coll = member.type === 'leader' ? 'leaderRanking' : 'trainerRanking';
            const list = member.type === 'leader' ? leaderRanking : trainerRanking;
            list
              .filter(
                (r) =>
                  r.id === id ||
                  (memberWaKey && normalizeWhatsapp(r.whatsapp) === memberWaKey) ||
                  (memberNameKey && normalizeName(r.name) === memberNameKey)
              )
              .forEach((entry) => batch.delete(doc(db, coll, entry.id)));
          }

          // Strip deleted member references from every STL's assignedTLs
          const stlUpdates = new Map<string, string[]>();
          stlMembers.forEach((stl) => {
            if (!Array.isArray(stl.assignedTLs) || stl.assignedTLs.length === 0) return;
            const filtered = stl.assignedTLs.filter((ref) => {
              if (ref === id) return false;
              const refWa = normalizeWhatsapp(ref.replace(/^(member_|user-)/, ''));
              const refName = normalizeName(ref);
              if (memberWaKey && refWa && refWa === memberWaKey) return false;
              if (memberNameKey && refName && refName === memberNameKey) return false;
              return true;
            });
            if (filtered.length !== stl.assignedTLs.length) {
              stlUpdates.set(stl.id, filtered);
              batch.update(doc(db, 'stlMembers', stl.id), { assignedTLs: filtered });
            }
          });

          await batch.commit();

          if (stlUpdates.size > 0) {
            setStlMembers((prev) => {
              const next = prev.map((s) =>
                stlUpdates.has(s.id) ? { ...s, assignedTLs: stlUpdates.get(s.id)! } : s
              );
              writeCacheWithTTL('unity_cache_stlMembers', next);
              return next;
            });
          }

          await Promise.all([
            refreshLeaderRanking(true),
            refreshTrainerRanking(true),
            refreshStlMembers(true),
          ]);
          showMsg('Member removed');
          setShowConfirm(null);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `members/${id}`, showMsg);
        }
      },
    });
  };

  const clearResults = async () => {
    if (!isAdmin) return;
    setShowConfirm({
      title: "Clear all of today's submission data?",
      message:
        "This will reset today's session submissions, total converts, total leads, and elite performers back to zero.",
      onConfirm: async () => {
        setShowConfirm(null);
        const emptyResults: Record<string, Result> = {};
        members.forEach((m) => {
          emptyResults[m.id] = {
            id: m.id,
            memberId: m.id,
            lead: 0,
            convert: 0,
            personalLead: 0,
            submitted: false,
            updatedAt: null,
          };
          if (m.whatsapp) {
            emptyResults[m.whatsapp] = {
              id: m.whatsapp,
              memberId: m.whatsapp,
              lead: 0,
              convert: 0,
              personalLead: 0,
              submitted: false,
              updatedAt: null,
            };
          }
        });
        setResults(emptyResults);
        showMsg("Today's submission data cleared instantly!", 'success');

        (async () => {
          try {
            const snap = await getDocs(collection(db, 'results'));
            const batch = writeBatch(db);
            for (const d of snap.docs) {
              batch.set(d.ref, {
                memberId: d.id,
                lead: 0,
                convert: 0,
                personalLead: 0,
                submitted: false,
                updatedAt: serverTimestamp(),
              });
            }
            for (const m of members) {
              batch.set(doc(db, 'results', m.id), {
                memberId: m.id,
                lead: 0,
                convert: 0,
                personalLead: 0,
                submitted: false,
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          } catch (err) {
            console.warn('Background clear results error:', err);
          }
        })();
      },
    });
  };

  // Config & Auxiliary Handlers
  const updateWebsiteLogo = async (logoUrl: string | null) => {
    try {
      await updateDoc(doc(db, 'config', 'global'), { customLogo: logoUrl || '' });
      showMsg(logoUrl ? 'Brand logo updated!' : 'Default logo restored', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
    }
  };

  const updateAnnouncement = async (text: string, active: boolean) => {
    try {
      await updateDoc(doc(db, 'config', 'global'), {
        announcement: text,
        announcementActive: active,
      });
      showMsg(active ? 'Announcement published' : 'Announcement hidden');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/global', showMsg);
    }
  };

  const updateAdminPassword = async (newPass: string) => {
    try {
      await setDoc(doc(db, 'systemConfig', 'adminAuth'), { password: newPass }, { merge: true });
      showMsg('Admin password updated!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'systemConfig/adminAuth', showMsg);
    }
  };

  const addQuickLink = async (name: string, url: string) => {
    try {
      await addDoc(collection(db, 'quickLinks'), {
        name: name.trim(),
        url: url.trim(),
        createdAt: serverTimestamp(),
      });
      await refreshQuickLinks(true);
      showMsg('Quick link added!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'quickLinks', showMsg);
    }
  };

  const deleteQuickLink = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'quickLinks', id));
      await refreshQuickLinks(true);
      showMsg('Quick link deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `quickLinks/${id}`, showMsg);
    }
  };

  const addPickingItem = async (name: string) => {
    try {
      await addDoc(collection(db, 'pickingSchedule'), {
        name: name.trim(),
        isSelected: false,
        createdAt: serverTimestamp(),
      });
      await refreshPickingSchedule(true);
      showMsg('Picking item added');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'pickingSchedule', showMsg);
    }
  };

  const deletePickingItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'pickingSchedule', id));
      await refreshPickingSchedule(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `pickingSchedule/${id}`, showMsg);
    }
  };

  const togglePickingItem = async (id: string, current: boolean) => {
    try {
      await setDoc(doc(db, 'pickingSchedule', id), { isSelected: !current }, { merge: true });
      await refreshPickingSchedule(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pickingSchedule/${id}`, showMsg);
    }
  };

  const addSTLMember = async (name: string, target?: number) => {
    const trimmed = name.trim();
    const cleanNew = normalizeName(trimmed);
    if (!trimmed || !cleanNew) return;
    try {
      const existingStl = stlMembers.find((s) => normalizeName(s.name) === cleanNew);
      if (existingStl) {
        if (target && target > 0) {
          await updateDoc(doc(db, 'stlMembers', existingStl.id), { target });
          await refreshStlMembers(true);
          showMsg(`${existingStl.name} target updated!`);
        } else {
          showMsg(`${existingStl.name} ইতিমধ্যেই STL তালিকায় আছেন!`, 'info');
        }
        return;
      }

      const matchingApprovedStl = approvedUsers.find(
        (u) =>
          (u.position === 'STL' || u.position === 'Senior Team Leader') &&
          normalizeName(u.fullName) === cleanNew
      );

      await addDoc(collection(db, 'stlMembers'), {
        name: trimmed,
        target: target || 0,
        whatsapp: matchingApprovedStl?.whatsapp || '',
        profilePic: matchingApprovedStl?.profilePic || '',
        assignedTLs: [],
        createdAt: serverTimestamp(),
      });
      await refreshStlMembers(true);
      showMsg('STL member added');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'stlMembers', showMsg);
    }
  };

  const deleteSTLMember = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'stlMembers', id));
      await refreshStlMembers(true);
      showMsg('STL member removed');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `stlMembers/${id}`, showMsg);
    }
  };

  const updateStlTarget = async (id: string, target: number) => {
    try {
      let realDocId = id;
      if (id.startsWith('user-')) {
        const userStl = approvedUsers.find(
          (u) => `user-${u.whatsapp}` === id || normalizeWhatsapp(u.whatsapp) === normalizeWhatsapp(id.replace(/^user-/, ''))
        );
        const userWa = normalizeWhatsapp(userStl?.whatsapp);
        const userNameKey = normalizeName(userStl?.fullName || '');
        const existingDoc = stlMembers.find(
          (s) =>
            (userWa && normalizeWhatsapp(s.whatsapp) === userWa) ||
            (userNameKey && normalizeName(s.name) === userNameKey)
        );
        if (existingDoc) {
          realDocId = existingDoc.id;
        } else if (userStl) {
          const docRef = await addDoc(collection(db, 'stlMembers'), {
            name: userStl.fullName,
            assignedTLs: [],
            whatsapp: userStl.whatsapp,
            profilePic: userStl.profilePic || '',
            target,
            createdAt: serverTimestamp(),
          });
          realDocId = docRef.id;
        }
      }
      if (realDocId && !realDocId.startsWith('user-')) {
        await updateDoc(doc(db, 'stlMembers', realDocId), { target });
      }
      await refreshStlMembers(true);
      showMsg('STL target updated!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `stlMembers/${id}`, showMsg);
    }
  };

  const saveStlAssignments = async (stlId: string, assignedTlIds: string[]) => {
    try {
      const cleanTlIds = Array.from(
        new Set(
          assignedTlIds.filter((tid) => {
            if (!tid || !tid.trim()) return false;
            return members.some(
              (m) =>
                m.type === 'leader' &&
                (m.id === tid ||
                  (normalizeName(m.name) && normalizeName(m.name) === normalizeName(tid)))
            );
          })
        )
      );

      let realDocId = stlId;
      if (stlId.startsWith('user-')) {
        const userStl = approvedUsers.find(
          (u) => `user-${u.whatsapp}` === stlId || normalizeWhatsapp(u.whatsapp) === normalizeWhatsapp(stlId.replace(/^user-/, ''))
        );
        const userWa = normalizeWhatsapp(userStl?.whatsapp);
        const userNameKey = normalizeName(userStl?.fullName || '');
        const existingDoc = stlMembers.find(
          (s) =>
            (userWa && normalizeWhatsapp(s.whatsapp) === userWa) ||
            (userNameKey && normalizeName(s.name) === userNameKey)
        );
        if (existingDoc) {
          realDocId = existingDoc.id;
        } else if (userStl) {
          const docRef = await addDoc(collection(db, 'stlMembers'), {
            name: userStl.fullName,
            assignedTLs: cleanTlIds,
            whatsapp: userStl.whatsapp,
            profilePic: userStl.profilePic || '',
            createdAt: serverTimestamp(),
          });
          realDocId = docRef.id;
        }
      }
      if (realDocId && !realDocId.startsWith('user-')) {
        await updateDoc(doc(db, 'stlMembers', realDocId), { assignedTLs: cleanTlIds });
      }
      for (const otherStl of stlMembers) {
        if (otherStl.id !== realDocId && otherStl.assignedTLs?.length) {
          const filtered = otherStl.assignedTLs.filter((id) => !cleanTlIds.includes(id));
          if (filtered.length !== otherStl.assignedTLs.length) {
            await updateDoc(doc(db, 'stlMembers', otherStl.id), { assignedTLs: filtered });
          }
        }
      }
      await refreshStlMembers(true);
      showMsg('TL assignments updated!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `stlMembers/${stlId}`, showMsg);
    }
  };

  const removeTLFromSTL = async (stlId: string, tlId: string) => {
    try {
      const stl = stlMembers.find((s) => s.id === stlId);
      if (stl?.assignedTLs) {
        await updateDoc(doc(db, 'stlMembers', stlId), {
          assignedTLs: stl.assignedTLs.filter((id) => id !== tlId),
        });
        await refreshStlMembers(true);
        showMsg('TL removed from STL');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `stlMembers/${stlId}`, showMsg);
    }
  };

  const addTeacher = async (name: string) => {
    try {
      await addDoc(collection(db, 'teachers'), { name: name.trim(), createdAt: serverTimestamp() });
      await refreshTeachers(true);
      showMsg('Trainer added!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'teachers', showMsg);
    }
  };

  const deleteTeacher = (id: string, name: string) => {
    setShowConfirm({
      title: `Remove ${name} from the trainer list?`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'teachers', id));
          const batch = writeBatch(db);
          attendanceRecords
            .filter((r) => r.teacherId === id)
            .forEach((r) => batch.delete(doc(db, 'teacherAttendance', r.id)));
          await batch.commit();
          await refreshTeachers(true);
          if (showTeacherHistory?.id === id) setShowTeacherHistory(null);
          setShowConfirm(null);
          showMsg('Trainer deleted');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `teachers/${id}`, showMsg);
        }
      },
    });
  };

  const addDemoMember = async (name: string) => {
    try {
      await addDoc(collection(db, 'demoMembers'), {
        name: name.trim(),
        createdAt: serverTimestamp(),
      });
      await refreshDemoMembers(true);
      showMsg('Demo member added');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'demoMembers', showMsg);
    }
  };

  const deleteDemoMember = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'demoMembers', id));
      await refreshDemoMembers(true);
      showMsg('Demo member removed');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `demoMembers/${id}`, showMsg);
    }
  };

  const addRankingMember = async (
    type: 'leader' | 'trainer',
    name: string,
    score: number,
    leads = 0
  ) => {
    const trimmed = name.trim();
    const cleanNew = normalizeName(trimmed);
    if (!trimmed || !cleanNew) return;
    const coll = type === 'leader' ? 'leaderRanking' : 'trainerRanking';
    const list = type === 'leader' ? leaderRanking : trainerRanking;
    const existing = list.find((r) => normalizeName(r.name) === cleanNew);
    try {
      if (existing) {
        await updateDoc(doc(db, coll, existing.id), { score, leads });
        if (type === 'leader') refreshLeaderRanking(true);
        else refreshTrainerRanking(true);
        showMsg(`${existing.name} ranking updated!`);
        return;
      }
      await addDoc(collection(db, coll), {
        name: trimmed,
        score,
        leads,
        createdAt: serverTimestamp(),
      });
      if (type === 'leader') refreshLeaderRanking(true);
      else refreshTrainerRanking(true);
      showMsg('Added to rankings');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, coll, showMsg);
    }
  };

  const deleteRankingMember = async (type: 'leader' | 'trainer', id: string) => {
    const coll = type === 'leader' ? 'leaderRanking' : 'trainerRanking';
    try {
      await deleteDoc(doc(db, coll, id));
      if (type === 'leader') refreshLeaderRanking(true);
      else refreshTrainerRanking(true);
      showMsg('Member removed from rankings');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${coll}/${id}`, showMsg);
    }
  };

  const setRankingScore = async (
    type: 'leader' | 'trainer',
    id: string,
    newScore: number
  ) => {
    const coll = type === 'leader' ? 'leaderRanking' : 'trainerRanking';
    try {
      const list = type === 'leader' ? leaderRanking : trainerRanking;
      const currentObj = list.find((r) => r.id === id);
      const oldScore = currentObj?.score || 0;
      const diffScore = newScore - oldScore;

      const batch = writeBatch(db);
      batch.update(doc(db, coll, id), {
        score: newScore,
      });
      if (type === 'leader' && diffScore !== 0) {
        batch.update(doc(db, 'config', 'global'), { totalConverts: increment(diffScore) });
      }
      await batch.commit();
      const setRankingState = type === 'leader' ? setLeaderRanking : setTrainerRanking;
      setRankingState((prev) => {
        const next = prev
          .map((r) => (r.id === id ? { ...r, score: newScore } : r))
          .sort((a, b) => (b.score || 0) - (a.score || 0));
        writeCacheWithTTL(`unity_cache_${coll}`, next);
        return next;
      });
      showMsg('Score updated successfully!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${coll}/${id}`, showMsg);
    }
  };

  const dedupedApprovedUsers = useMemo(
    () => deduplicateApprovedUsers(approvedUsers),
    [approvedUsers]
  );
  const dedupedMembers = useMemo(
    () => deduplicateMembers(members, results),
    [members, results]
  );
  const dedupedLeaderRanking = useMemo(
    () => deduplicateRankingMembers(leaderRanking),
    [leaderRanking]
  );
  const dedupedTrainerRanking = useMemo(
    () => deduplicateRankingMembers(trainerRanking),
    [trainerRanking]
  );
  const dedupedStlMembers = useMemo(
    () => deduplicateStlMembers(stlMembers, dedupedApprovedUsers),
    [stlMembers, dedupedApprovedUsers]
  );

  // Derived Stats & Rankings
  const {
    stats,
    topLeader,
    topTrainer,
    topOverall,
    sortedLeaders,
    sortedTrainers,
    sortedLeaderRanking,
    sortedTrainerRanking,
    sortedLeadersByRanking,
    sortedTrainersByRanking,
  } = useMemo(() => {
    let todayConverts = 0;
    let todayLeads = 0;

    const isLeaderMember = (m: Member) => {
      const t = (m.type || '').toLowerCase().trim();
      return t === 'leader' || t === 'team leader';
    };

    const isTrainerMember = (m: Member) => {
      const t = (m.type || '').toLowerCase().trim();
      return t === 'trainer' || t === 'team trainer';
    };

    const allLeaders = dedupedMembers
      .filter(isLeaderMember)
      .map((m) => {
        const cleanM = normalizeName(m.name);
        const cleanMWa = normalizeWhatsapp(m.whatsapp || '');
        const rankingEntry = dedupedLeaderRanking.find(
          (r) =>
            r.id === m.id ||
            (cleanMWa && (r.id === cleanMWa || normalizeWhatsapp((r as any).whatsapp) === cleanMWa)) ||
            (cleanM && r.name && (normalizeName(r.name) === cleanM || normalizeName(r.name).includes(cleanM) || cleanM.includes(normalizeName(r.name))))
        );
        const res =
          results[m.id] ||
          (cleanMWa ? results[cleanMWa] || results[`member_${cleanMWa}`] : undefined);
        const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
        const todayPersonalLead = res?.submitted && Number(res.personalLead) > 0 ? Number(res.personalLead) : 0;
        const baseScore = Number(rankingEntry?.score) || 0;
        const baseLeads = Number(rankingEntry?.leads) || 0;
        const totalScore = baseScore + todayConvert;
        const totalLeads = baseLeads + todayPersonalLead;
        return {
          ...m,
          type: 'leader' as const,
          baseScore,
          score: totalScore,
          leads: totalLeads,
          result: res || {
            id: m.id,
            memberId: m.id,
            lead: 0,
            convert: 0,
            personalLead: 0,
            submitted: false,
            updatedAt: null,
          },
        };
      });

    const allTrainers = dedupedMembers
      .filter(isTrainerMember)
      .map((m) => {
        const cleanM = normalizeName(m.name);
        const cleanMWa = normalizeWhatsapp(m.whatsapp || '');
        const rankingEntry = dedupedTrainerRanking.find(
          (r) =>
            r.id === m.id ||
            (cleanMWa && (r.id === cleanMWa || normalizeWhatsapp((r as any).whatsapp) === cleanMWa)) ||
            (cleanM && r.name && (normalizeName(r.name) === cleanM || normalizeName(r.name).includes(cleanM) || cleanM.includes(normalizeName(r.name))))
        );
        const res =
          results[m.id] ||
          (cleanMWa ? results[cleanMWa] || results[`member_${cleanMWa}`] : undefined);
        const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
        const todayPersonalLead = res?.submitted && Number(res.personalLead) > 0 ? Number(res.personalLead) : 0;
        const baseScore = Number(rankingEntry?.score) || 0;
        const baseLeads = Number(rankingEntry?.leads) || 0;
        const totalScore = baseScore + todayConvert;
        const totalLeads = baseLeads + todayPersonalLead;
        return {
          ...m,
          type: 'trainer' as const,
          baseScore,
          score: totalScore,
          leads: totalLeads,
          result: res || {
            id: m.id,
            memberId: m.id,
            lead: 0,
            convert: 0,
            personalLead: 0,
            submitted: false,
            updatedAt: null,
          },
        };
      });

    const getTimestampMs = (ts: any) => {
      if (!ts) return Date.now();
      if (typeof ts.toMillis === 'function') return ts.toMillis();
      if (typeof ts.seconds === 'number') return ts.seconds * 1000;
      if (typeof ts === 'number') return ts;
      return Date.now();
    };

    const sortByPerformance = (a: any, b: any) => {
      const convA = a.result?.convert || 0;
      const convB = b.result?.convert || 0;
      if (convB !== convA) return convB - convA;
      if (convA > 0 && convB > 0) {
        const timeA = getTimestampMs(a.result?.updatedAt);
        const timeB = getTimestampMs(b.result?.updatedAt);
        if (timeA !== timeB) return timeA - timeB;
      }
      const pLeadA = a.result?.personalLead || 0;
      const pLeadB = b.result?.personalLead || 0;
      if (pLeadB !== pLeadA) return pLeadB - pLeadA;
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      return (b.leads || 0) - (a.leads || 0);
    };

    const sortByTotalRanking = (a: any, b: any) => {
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      if ((b.leads || 0) !== (a.leads || 0)) return (b.leads || 0) - (a.leads || 0);
      const convA = a.result?.convert || 0;
      const convB = b.result?.convert || 0;
      if (convB !== convA) return convB - convA;
      return (a.name || '').localeCompare(b.name || '');
    };

    // Merge any ranking entries that aren't in members yet so Leaderboard Top 3 & Elite stay complete
    const mergedLeadersForRanking = [...allLeaders];
    dedupedLeaderRanking.forEach((r) => {
      const cleanR = normalizeName(r.name || '');
      const cleanRWa = normalizeWhatsapp((r as any).whatsapp || '');
      const exists = mergedLeadersForRanking.some(
        (m) =>
          m.id === r.id ||
          (cleanRWa && (normalizeWhatsapp(m.whatsapp) === cleanRWa || r.id === cleanRWa)) ||
          (cleanR && normalizeName(m.name) === cleanR)
      );
      if (!exists && !isRawGeneratedId(r.name)) {
        const res =
          results[r.id] ||
          (cleanRWa ? results[cleanRWa] || results[`member_${cleanRWa}`] : undefined);
        const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
        const todayPersonalLead = res?.submitted && Number(res.personalLead) > 0 ? Number(res.personalLead) : 0;
        const baseScore = Number(r.score) || 0;
        const baseLeads = Number(r.leads) || 0;
        const totalScore = baseScore + todayConvert;
        const totalLeads = baseLeads + todayPersonalLead;
        mergedLeadersForRanking.push({
          id: r.id,
          name: r.name || cleanRWa || 'Leader',
          whatsapp: (r as any).whatsapp || '',
          type: 'leader' as const,
          baseScore,
          score: totalScore,
          leads: totalLeads,
          result: res || {
            id: r.id,
            memberId: r.id,
            lead: 0,
            convert: 0,
            personalLead: 0,
            submitted: false,
            updatedAt: null,
          },
        } as any);
      }
    });

    const mergedTrainersForRanking = [...allTrainers];
    dedupedTrainerRanking.forEach((r) => {
      const cleanR = normalizeName(r.name || '');
      const cleanRWa = normalizeWhatsapp((r as any).whatsapp || '');
      const exists = mergedTrainersForRanking.some(
        (m) =>
          m.id === r.id ||
          (cleanRWa && (normalizeWhatsapp(m.whatsapp) === cleanRWa || r.id === cleanRWa)) ||
          (cleanR && normalizeName(m.name) === cleanR)
      );
      if (!exists && !isRawGeneratedId(r.name)) {
        const res =
          results[r.id] ||
          (cleanRWa ? results[cleanRWa] || results[`member_${cleanRWa}`] : undefined);
        const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
        const todayPersonalLead = res?.submitted && Number(res.personalLead) > 0 ? Number(res.personalLead) : 0;
        const baseScore = Number(r.score) || 0;
        const baseLeads = Number(r.leads) || 0;
        const totalScore = baseScore + todayConvert;
        const totalLeads = baseLeads + todayPersonalLead;
        mergedTrainersForRanking.push({
          id: r.id,
          name: r.name || cleanRWa || 'Trainer',
          whatsapp: (r as any).whatsapp || '',
          type: 'trainer' as const,
          baseScore,
          score: totalScore,
          leads: totalLeads,
          result: res || {
            id: r.id,
            memberId: r.id,
            lead: 0,
            convert: 0,
            personalLead: 0,
            submitted: false,
            updatedAt: null,
          },
        } as any);
      }
    });

    // Fallback: include active Team Trainers & Team Leaders from approvedUsers if ranking/members lacked them
    dedupedApprovedUsers.forEach((u) => {
      if (u.status === 'blocked') return;
      const pos = (u.position || '').toLowerCase().trim();
      const cleanU = normalizeName(u.fullName);
      const cleanUWa = normalizeWhatsapp(u.whatsapp || '');
      if (pos === 'team trainer' || pos === 'trainer') {
        const exists = mergedTrainersForRanking.some(
          (m) =>
            (cleanUWa && normalizeWhatsapp(m.whatsapp) === cleanUWa) ||
            (cleanU && normalizeName(m.name) === cleanU)
        );
        if (!exists) {
          const trainerRankMatch = dedupedTrainerRanking.find(
            (r) =>
              (cleanUWa && (normalizeWhatsapp((r as any).whatsapp) === cleanUWa || r.id === cleanUWa)) ||
              (cleanU && r.name && (normalizeName(r.name) === cleanU || normalizeName(r.name).includes(cleanU) || cleanU.includes(normalizeName(r.name))))
          );
          const res = results[trainerRankMatch?.id || ''] || results[u.whatsapp] || results[`member_${cleanUWa}`];
          const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
          const todayPersonalLead = res?.submitted && Number(res.personalLead) > 0 ? Number(res.personalLead) : 0;
          const baseScore = Number(trainerRankMatch?.score || (u as any).score) || 0;
          const baseLeads = Number(trainerRankMatch?.leads || (u as any).leads) || 0;
          const totalScore = baseScore + todayConvert;
          const totalLeads = baseLeads + todayPersonalLead;
          mergedTrainersForRanking.push({
            id: trainerRankMatch?.id || u.id || u.whatsapp,
            name: u.fullName,
            whatsapp: u.whatsapp,
            type: 'trainer' as const,
            baseScore,
            score: totalScore,
            leads: totalLeads,
            result: res || {
              id: u.whatsapp,
              memberId: u.whatsapp,
              lead: 0,
              convert: 0,
              personalLead: 0,
              submitted: false,
              updatedAt: null,
            },
          } as any);
        }
      } else if (pos === 'team leader') {
        const exists = mergedLeadersForRanking.some(
          (m) =>
            (cleanUWa && normalizeWhatsapp(m.whatsapp) === cleanUWa) ||
            (cleanU && normalizeName(m.name) === cleanU)
        );
        if (!exists) {
          const leaderRankMatch = dedupedLeaderRanking.find(
            (r) =>
              (cleanUWa && (normalizeWhatsapp((r as any).whatsapp) === cleanUWa || r.id === cleanUWa)) ||
              (cleanU && r.name && (normalizeName(r.name) === cleanU || normalizeName(r.name).includes(cleanU) || cleanU.includes(normalizeName(r.name))))
          );
          const res = results[leaderRankMatch?.id || ''] || results[u.whatsapp] || results[`member_${cleanUWa}`];
          const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
          const todayPersonalLead = res?.submitted && Number(res.personalLead) > 0 ? Number(res.personalLead) : 0;
          const baseScore = Number(leaderRankMatch?.score || (u as any).score) || 0;
          const baseLeads = Number(leaderRankMatch?.leads || (u as any).leads) || 0;
          const totalScore = baseScore + todayConvert;
          const totalLeads = baseLeads + todayPersonalLead;
          mergedLeadersForRanking.push({
            id: leaderRankMatch?.id || u.id || u.whatsapp,
            name: u.fullName,
            whatsapp: u.whatsapp,
            type: 'leader' as const,
            baseScore,
            score: totalScore,
            leads: totalLeads,
            result: res || {
              id: u.whatsapp,
              memberId: u.whatsapp,
              lead: 0,
              convert: 0,
              personalLead: 0,
              submitted: false,
              updatedAt: null,
            },
          } as any);
        }
      }
    });

    mergedLeadersForRanking.forEach((m) => {
      const r = m.result;
      if (r && r.submitted) {
        todayConverts += Number(r.convert) || 0;
        todayLeads += (Number(r.lead) || 0) + (Number(r.personalLead) || 0);
      }
    });

    const sortedL = [...allLeaders].sort(sortByPerformance);
    const sortedT = [...allTrainers].sort(sortByPerformance);
    const perfLeaders = [...mergedLeadersForRanking].sort(sortByPerformance);
    const perfTrainers = [...mergedTrainersForRanking].sort(sortByPerformance);
    const allSorted = [...perfLeaders, ...perfTrainers].sort(sortByPerformance);
    const sortedLR = [...mergedLeadersForRanking].sort(sortByTotalRanking);
    const sortedTR = [...mergedTrainersForRanking].sort(sortByTotalRanking);

    return {
      stats: {
        leaders: Math.max(allLeaders.length, mergedLeadersForRanking.length),
        trainers: Math.max(allTrainers.length, mergedTrainersForRanking.length),
        todayLeads,
        converts: todayConverts,
      },
      topLeader: perfLeaders[0]?.result?.submitted && perfLeaders[0]?.result?.convert > 0 ? perfLeaders[0] : null,
      topTrainer: perfTrainers[0]?.result?.submitted && perfTrainers[0]?.result?.convert > 0 ? perfTrainers[0] : null,
      topOverall:
        allSorted[0]?.result?.submitted && allSorted[0]?.result?.convert > 0 ? allSorted[0] : null,
      sortedLeaders: sortedL,
      sortedTrainers: sortedT,
      sortedLeaderRanking: [...dedupedLeaderRanking].map((r) => {
        const cleanR = normalizeName(r.name || '');
        const cleanRWa = normalizeWhatsapp((r as any).whatsapp || '');
        const res = results[r.id] || (cleanRWa ? results[cleanRWa] || results[`member_${cleanRWa}`] : undefined);
        const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
        return { ...r, score: (Number(r.score) || 0) + todayConvert };
      }).sort((a, b) => (b.score || 0) - (a.score || 0)),
      sortedTrainerRanking: [...dedupedTrainerRanking].map((r) => {
        const cleanR = normalizeName(r.name || '');
        const cleanRWa = normalizeWhatsapp((r as any).whatsapp || '');
        const res = results[r.id] || (cleanRWa ? results[cleanRWa] || results[`member_${cleanRWa}`] : undefined);
        const todayConvert = res?.submitted && Number(res.convert) > 0 ? Number(res.convert) : 0;
        return { ...r, score: (Number(r.score) || 0) + todayConvert };
      }).sort((a, b) => (b.score || 0) - (a.score || 0)),
      sortedLeadersByRanking: sortedLR,
      sortedTrainersByRanking: sortedTR,
    };
  }, [dedupedMembers, results, dedupedLeaderRanking, dedupedTrainerRanking, dedupedApprovedUsers]);

  const myUserStats = useMemo(() => {
    return computeUserSubmissionStats(currentAuthUser?.whatsapp || '', myMember?.id);
  }, [computeUserSubmissionStats, currentAuthUser, myMember]);

  const handleCopyAllResults = async () => {
    let text = `📊 Today's Performance Report (${format(new Date(), 'dd/MM/yyyy')})\n\n`;
    text += `👑 Team Leaders:\n`;
    sortedLeaders.forEach((m, i) => {
      const r = results[m.id] || { lead: 0, convert: 0, personalLead: 0 };
      text += `${i + 1}. ${m.name} - Convert: ${r.convert}, Lead: ${r.lead}, P.Lead: ${r.personalLead}\n`;
    });
    text += `\n🎓 Team Trainers:\n`;
    sortedTrainers.forEach((m, i) => {
      const r = results[m.id] || { lead: 0, convert: 0, personalLead: 0 };
      text += `${i + 1}. ${m.name} - Convert: ${r.convert}, Lead: ${r.lead}, P.Lead: ${r.personalLead}\n`;
    });
    const ok = await copyTextToClipboard(text);
    if (ok) showMsg('All results copied!', 'success');
    else showMsg('Failed to copy results!', 'error');
  };

  if (!isAuthReady || !isConfigReady) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-[#0F172A] select-none">
        <div className="relative w-24 h-24 flex items-center justify-center mb-6">
          {/* Clean circular progress track & smooth rotating arc */}
          <svg
            viewBox="0 0 96 96"
            className="absolute inset-0 w-full h-full animate-spin"
            style={{ animationDuration: '1s' }}
            aria-hidden="true"
          >
            <circle
              cx="48"
              cy="48"
              r="45"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="3"
            />
            <circle
              cx="48"
              cy="48"
              r="45"
              fill="none"
              stroke="#0B4F9C"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="72 212"
            />
          </svg>

          {/* Circular center logo matched snugly to the inner ring */}
          <div className="relative w-[84px] h-[84px] rounded-full bg-white flex items-center justify-center overflow-hidden">
            {config.customLogo ? (
              <img
                src={config.customLogo}
                alt="Unity Earning"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-extrabold text-2xl tracking-tight text-[#0B4F9C] font-mono">
                UE
              </span>
            )}
          </div>
        </div>

        <div className="text-center space-y-1.5">
          <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
            Unity <span className="text-[#0B4F9C]">Earning</span>
          </h2>
          <p className="text-xs text-[#64748B] font-medium tracking-wide">
            Loading portal...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin && !authenticatedUser) {
    return (
      <>
        <AuthContainer
          customLogo={config.customLogo}
          onLogin={loginUser}
          onRegister={registerUser}
          onAdminLogin={verifyAdminCredentials}
          onBiometricLogin={handleBiometricLogin}
          showMsg={showMsg}
          availableTeamLeaders={dedupedMembers.filter((m) => m.type === 'leader').map((m) => m.name)}
        />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className={`min-h-screen pb-24 flex flex-col transition-colors duration-300 ${isDarkMode ? 'bg-[#0B0F19] text-[#F1F5F9] dark' : 'bg-[#F4F6F9] text-[#0F172A]'}`}>
      <HeaderBar
        customLogo={config.customLogo}
        timerActive={config.timerActive}
        timerEndTime={config.timerEndTime}
        isAdmin={isAdmin}
        userAvatar={currentAuthUser?.profilePic}
        userName={currentAuthUser?.fullName}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => {
          setIsDarkMode((prev) => {
            const next = !prev;
            try {
              localStorage.setItem('unity_dark_mode', String(next));
            } catch {}
            return next;
          });
        }}
        onOpenProfile={() => setUserTab('profile')}
        onStartTimer={() => startTimer()}
        onStopTimer={stopTimer}
        onExpireTimer={expireTimer}
        onOpenMenu={() => setShowMenu(true)}
      />

      {config.announcementActive && config.announcement && !announcementDismissed && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 inset-x-0 z-[1600] px-4 flex justify-center pointer-events-none"
        >
          <div className="pointer-events-auto relative w-full max-w-lg bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-blue-200 dark:border-blue-900/50 rounded-2xl shadow-[0_20px_50px_rgba(11,79,156,0.18)] overflow-hidden animate-slide-down">
            <div className="flex items-start gap-3.5 p-4 sm:p-4.5 pr-12">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0B4F9C] to-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20 animate-pulse">
                <Megaphone size={18} strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0B4F9C] dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/40 text-[10px] font-extrabold uppercase tracking-wider">
                    <Sparkles size={10} /> System Announcement
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-slate-100 leading-relaxed break-words">
                  {config.announcement}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close announcement"
            >
              <X size={15} />
            </button>
            <div className="h-[3px] w-full bg-blue-100 dark:bg-slate-800">
              <div className="h-full bg-gradient-to-r from-[#0B4F9C] to-[#3B82F6] animate-countdown-3s" />
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-5 space-y-6">
        {userTab === 'home' && (
          <HomeSection
            stats={stats}
            config={config}
            results={results}
            members={dedupedMembers}
            approvedUsers={dedupedApprovedUsers}
            topLeader={topLeader}
            topTrainer={topTrainer}
            topOverall={topOverall}
            sortedLeadersByRanking={sortedLeadersByRanking}
            sortedTrainersByRanking={sortedTrainersByRanking}
            onGoSubmit={() => setUserTab('submit')}
            onOpenNotice={() => setShowNoticeModal(true)}
            onOpenLeaderRanking={() => setShowLeaderRankingModal(true)}
            onOpenTrainerRanking={() => setShowTrainerRankingModal(true)}
            onOpenOverallStats={() => setShowOverallStatsModal(true)}
          />
        )}

        {userTab === 'submit' && (
          <div className="space-y-7 animate-fade-in">
            {/* Formal Workspace Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                  Daily Result Workspace
                </h1>
                <p className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">
                  {format(new Date(), 'EEEE, d MMMM yyyy')} · Live Team Submission &amp; STL Standings
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleCopyAllResults}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white text-xs font-bold transition-colors cursor-pointer shrink-0 self-start sm:self-auto whitespace-nowrap"
                >
                  <Copy size={14} /> Copy All Results
                </button>
              )}
            </div>

            {(currentAuthUser || isAdmin) && (
              <UserQuickSubmitCard
                currentAuthUser={currentAuthUser}
                myMember={myMember as any}
                members={dedupedMembers as any}
                results={results}
                isTimerActive={config.timerActive}
                timerEndTime={config.timerEndTime}
                onSubmit={submitResult}
                isAdmin={isAdmin}
              />
            )}

            <StlWiseResultSection
              stlMembers={dedupedStlMembers}
              registeredUsers={dedupedApprovedUsers}
              teamLeaders={dedupedMembers.filter((m) => m.type === 'leader') as any}
              leaderRanking={dedupedLeaderRanking as any}
              results={results}
            />

            <div className="space-y-8 pt-1">
              <Board
                title="Team Leader Result Board"
                icon={<Crown size={18} />}
                members={sortedLeaders}
                results={results}
                timerActive={config.timerActive}
                onSubmit={submitResult}
                accentColor="gold"
                approvedUsers={dedupedApprovedUsers}
                isAdmin={isAdmin}
                currentMemberId={myMember?.id || null}
                computeUserSubmissionStats={computeUserSubmissionStats}
                onUpdateTarget={updateMemberTarget}
                currentAuthUser={currentAuthUser}
              />

              <Board
                title="Team Trainer Result Board"
                icon={<Award size={18} />}
                members={sortedTrainers}
                results={results}
                timerActive={config.timerActive}
                onSubmit={submitResult}
                accentColor="blue"
                approvedUsers={dedupedApprovedUsers}
                isAdmin={isAdmin}
                currentMemberId={myMember?.id || null}
                computeUserSubmissionStats={computeUserSubmissionStats}
                onUpdateTarget={updateMemberTarget}
                currentAuthUser={currentAuthUser}
              />
            </div>
          </div>
        )}

        {userTab === 'sheet' && (
          <div className="space-y-4 animate-fade-in">
            {currentAuthUser && (
              <MonthlySubmissionSummaryCard
                userStats={myUserStats}
                userName={currentAuthUser.fullName}
                profilePic={currentAuthUser.profilePic}
                onOpenCalendar={() =>
                  setShowCalendarUser({
                    whatsapp: currentAuthUser.whatsapp,
                    name: currentAuthUser.fullName,
                    memberId: myMember?.id,
                  })
                }
              />
            )}

            <AllMembersSubmissionSheet
              approvedUsers={dedupedApprovedUsers}
              members={dedupedMembers}
              userBalances={userBalances}
              computeUserSubmissionStats={computeUserSubmissionStats}
              currentAuthUser={currentAuthUser}
              results={results}
              isAdmin={isAdmin}
              config={config}
              onUpdateFine={updateFineRate}
              onToggleFineSystem={toggleFineSystem}
              onClearAllFines={clearAllFineData}
              onAllReset={handleAllReset}
              onShowCalendar={(whatsapp, name, memberId) =>
                setShowCalendarUser({ whatsapp, name, memberId })
              }
            />
          </div>
        )}

        {userTab === 'community' && (
          <Suspense
            fallback={
              <div className="fintech-card p-10 text-center text-xs text-[#64748B]">
                Loading community...
              </div>
            }
          >
            <CommunitySection
              currentUser={currentAuthUser}
              isAdmin={isAdmin}
              communityActive={Boolean(config.communityActive)}
              approvedUsers={approvedUsers}
              members={members}
              onToggleActive={async (val) => {
                await updateDoc(doc(db, 'config', 'global'), { communityActive: val });
              }}
            />
          </Suspense>
        )}

        {userTab === 'profile' && (
          <ProfileView
            currentAuthUser={currentAuthUser}
            isAdmin={isAdmin}
            customLogo={config.customLogo}
            myMember={myMember}
            results={results}
            leaderRanking={sortedLeaderRanking}
            trainerRanking={sortedTrainerRanking}
            savingPic={savingPic}
            updatingPass={updatingPass}
            onProfilePicFile={handleProfilePicFile}
            onRemoveProfilePic={handleRemoveProfilePic}
            onSelectCartoonAvatar={handleSelectCartoonAvatar}
            onUpdatePassword={handleUpdatePasswordFromProfile}
            onOpenAdminPanel={() => setShowAdminPanel(true)}
            onGoLogin={logout}
            onLogout={logout}
          />
        )}
      </main>

      <BottomNav
        userTab={userTab}
        onSelectTab={setUserTab}
        onOpenQuickLinks={() => setShowQuickLinksModal(true)}
        isLinksOpen={showQuickLinksModal}
        communityActive={Boolean(config.communityActive)}
        userAvatar={currentAuthUser?.profilePic}
        userName={currentAuthUser?.fullName}
      />

      <MenuDrawer
        isOpen={showMenu}
        onClose={() => setShowMenu(false)}
        currentAuthUser={currentAuthUser}
        config={config}
        isAdmin={isAdmin}
        hasStlAccess={hasStlAccess}
        stlAuthenticated={stlAuthenticated}
        onSelectProfile={() => setUserTab('profile')}
        onOpenApply={() => setShowApplyModal(true)}
        onOpenLeaderRanking={() => setShowLeaderRankingModal(true)}
        onOpenTrainerRanking={() => setShowTrainerRankingModal(true)}
        onOpenTeacherAttendance={() => setShowAttendanceModal(true)}
        onOpenOverallStats={() => setShowOverallStatsModal(true)}
        onOpenSTL={() => setShowSTLModal(true)}
        onOpenDemo={() => setShowDemoModal(true)}
        onOpenCounselling={() => setShowCounsellingModal(true)}
        onOpenNotice={() => setShowNoticeModal(true)}
        onOpenPicking={() => setShowPickingModal(true)}
        onOpenSocials={() => setShowSocialsModal(true)}
        onOpenSecurity={() => setShowSecurityModal(true)}
        onOpenInstallApps={() => {
          if (isStandalone) {
            showMsg('অ্যাপটি ইতিমধ্যে আপনার ফোনে ইনস্টল করা আছে!', 'info');
            return;
          }
          setForceInstallModal(true);
          setShowInstallModal(true);
        }}
        biometricEnabled={(() => {
          const role = isAdmin ? 'admin' : 'user';
          const b = getBiometricBinding(role);
          if (!b?.enabled) return false;
          if (isAdmin) return true;
          return Boolean(currentAuthUser?.whatsapp && b.whatsapp === currentAuthUser.whatsapp);
        })()}
        isAppStandalone={isStandalone}
        onToggleStlAuth={() => {
          if (stlAuthenticated) {
            setStlAuthenticated(false);
            localStorage.removeItem('stlAuth');
            showMsg('STL session logged out', 'info');
          } else {
            setShowStlLoginModal(true);
          }
        }}
        onOpenAdmin={() => setShowAdminPanel(true)}
        pendingCount={pendingUsers.length}
      />

      {showAdminPanel && isAdmin && (
        <Suspense fallback={null}>
          <AdminPanelDrawer
            isOpen={showAdminPanel}
            onClose={() => setShowAdminPanel(false)}
            onLogout={logout}
            config={config}
            members={dedupedMembers}
            sortedLeaders={sortedLeaders}
            sortedTrainers={sortedTrainers}
            results={results}
            quickLinks={quickLinks}
            stlMembers={dedupedStlMembers}
            stlAttendance={stlAttendance}
            demoMembers={demoMembers}
            demoAttendance={demoAttendance}
            teachers={teachers}
            attendanceRecords={attendanceRecords}
            applications={applications}
            pickingSchedule={pickingSchedule}
            leaderRanking={dedupedLeaderRanking}
            trainerRanking={dedupedTrainerRanking}
            pendingUsers={pendingUsers}
            approvedUsers={dedupedApprovedUsers}
            userBalances={userBalances}
            auditLogs={auditLogs}
            showMsg={showMsg}
            timerDurationSelect={timerDurationSelect}
            setTimerDurationSelect={setTimerDurationSelect}
            startTimer={startTimer}
            stopTimer={stopTimer}
            clearResults={clearResults}
            updateAutoTimer={async (enabled, time) => {
              setConfig((prev) => {
                const next = { ...prev, autoTimerEnabled: enabled, autoTimerTime: time };
                writeCacheWithTTL('unity_cache_config', next);
                return next;
              });
              await updateDoc(doc(db, 'config', 'global'), {
                autoTimerEnabled: enabled,
                autoTimerTime: time,
              });
              showMsg('Auto-timer updated');
            }}
            updateWebsiteLogo={updateWebsiteLogo}
            updateTotalConverts={async (val) => {
              await updateDoc(doc(db, 'config', 'global'), { totalConverts: val });
              showMsg(`Lifetime converts saved as ${val}!`, 'success');
            }}
            resetAndSyncRankings={resetAndSyncRankings}
            syncMembersToRankings={syncMembersToRankings}
            forceSyncFromRankings={async () => {
              const total = leaderRanking.reduce((s, r) => s + (r.score || 0), 0);
              await updateDoc(doc(db, 'config', 'global'), { totalConverts: total });
              showMsg(`Synced! Total leader converts: ${total}`);
            }}
            destructiveDataReset={() => {
              setShowConfirm({
                title: 'Reset all lifetime scores to zero?',
                onConfirm: async () => {
                  try {
                    const batch = writeBatch(db);
                    batch.update(doc(db, 'config', 'global'), { totalConverts: 0 });
                    leaderRanking.forEach((r) =>
                      batch.update(doc(db, 'leaderRanking', r.id), { score: 0 })
                    );
                    trainerRanking.forEach((r) =>
                      batch.update(doc(db, 'trainerRanking', r.id), { score: 0 })
                    );
                    await batch.commit();
                    await Promise.all([refreshLeaderRanking(true), refreshTrainerRanking(true)]);
                    showMsg('All scores reset to zero!', 'success');
                    setShowConfirm(null);
                  } catch (err) {
                    handleFirestoreError(err, OperationType.WRITE, 'reset-scores', showMsg);
                  }
                },
              });
            }}
            updateAnnouncement={updateAnnouncement}
            addQuickLink={addQuickLink}
            deleteQuickLink={deleteQuickLink}
            updateSocialLinks={async (links: SocialLinks) => {
              await updateDoc(doc(db, 'config', 'global'), { socialLinks: links });
              showMsg('Social links saved');
            }}
            updateNoticeText={async (text) => {
              await updateDoc(doc(db, 'config', 'global'), { noticeText: text });
              showMsg('Notice updated');
            }}
            toggleCommunityActive={async () => {
              await updateDoc(doc(db, 'config', 'global'), {
                communityActive: !Boolean(config.communityActive),
              });
            }}
            addSTLMember={addSTLMember}
            deleteSTLMember={deleteSTLMember}
            onOpenStlAssign={(stl) => {
              setSelectedStlForAssign(stl);
              setShowStlAssignModal(true);
            }}
            removeTLFromSTL={removeTLFromSTL}
            updateStlTarget={updateStlTarget}
            addMember={addMember}
            deleteMember={deleteMember}
            updateMemberTarget={updateMemberTarget}
            addTeacher={addTeacher}
            deleteTeacher={deleteTeacher}
            onViewTeacherHistory={(teacher) => setShowTeacherHistory(teacher)}
            onViewAppDetails={(app) => setShowAppDetails(app)}
            deleteApplication={(id) => {
              setShowConfirm({
                title: 'Delete this application?',
                onConfirm: async () => {
                  await deleteDoc(doc(db, 'applications', id));
                  setApplications((prev) => prev.filter((a) => a.id !== id));
                  if (showAppDetails?.id === id) setShowAppDetails(null);
                  setShowConfirm(null);
                  showMsg('Application deleted');
                },
              });
            }}
            addPickingItem={addPickingItem}
            deletePickingItem={deletePickingItem}
            togglePickingItem={togglePickingItem}
            addDemoMember={addDemoMember}
            deleteDemoMember={deleteDemoMember}
            updateAttendanceConfig={async (stl, demo, leaderR, trainerR) => {
              const updates: Record<string, any> = {};
              if (stl !== undefined) updates.stlActive = stl;
              if (demo !== undefined) updates.demoActive = demo;
              if (leaderR !== undefined) updates.leaderRankingActive = leaderR;
              if (trainerR !== undefined) updates.trainerRankingActive = trainerR;
              await updateDoc(doc(db, 'config', 'global'), updates);
              showMsg('Configuration updated');
            }}
            updateAdminPassword={updateAdminPassword}
            updateSecurity={async (password, locked) => {
              await updateDoc(doc(db, 'config', 'global'), {
                securityPassword: password,
                isLocked: locked,
              });
              showMsg('Security settings saved');
            }}
            updateStlSettings={async (password, active) => {
              await updateDoc(doc(db, 'config', 'global'), {
                stlPassword: password,
                stlLoginActive: active,
              });
              showMsg('STL settings updated');
            }}
            updateCounsellingSettings={async (
              schedules: CounsellingSchedule[],
              methods: PaymentMethods
            ) => {
              await updateDoc(doc(db, 'config', 'global'), {
                counsellingSchedules: schedules,
                paymentMethods: methods,
              });
              showMsg('Counselling schedule saved');
            }}
            addRankingMember={addRankingMember}
            deleteRankingMember={deleteRankingMember}
            setRankingScore={setRankingScore}
            approveUser={approveUser}
            rejectUser={rejectUser}
            toggleUserBlock={toggleUserBlock}
            deleteUser={deleteUser}
            changeUserPassword={changeUserPassword}
            updateFineRate={updateFineRate}
            toggleFineSystem={toggleFineSystem}
            clearAllFineData={clearAllFineData}
            adminWaiveDay1ForAll={adminWaiveDay1ForAll}
            handleAllReset={handleAllReset}
            adminUpdateBalance={adminUpdateBalance}
            adminWaiveFine={adminWaiveFine}
            adminRemoveDayFine={adminRemoveDayFine}
            adminRecalculateFine={adminRecalculateFine}
            computeUserSubmissionStats={computeUserSubmissionStats}
          />
        </Suspense>
      )}

      {/* Modals */}
      {showQuickLinksModal && (
        <QuickLinksModal links={quickLinks} onClose={() => setShowQuickLinksModal(false)} />
      )}

      {showPickingModal && (
        <PickingBoardModal items={pickingSchedule} onClose={() => setShowPickingModal(false)} />
      )}

      {showApplyModal && (
        <ApplicationForm
          onClose={() => setShowApplyModal(false)}
          onSubmit={async (data) => {
            await addDoc(collection(db, 'applications'), {
              ...data,
              createdAt: serverTimestamp(),
            });
            showMsg('Application submitted successfully!', 'success');
            setShowApplyModal(false);
            setShowMenu(false);
          }}
        />
      )}

      {showAppDetails && (
        <ApplicationDetailsModal
          application={showAppDetails}
          onClose={() => setShowAppDetails(null)}
          onRemove={(id) => {
            setShowConfirm({
              title: 'Delete this application?',
              onConfirm: async () => {
                await deleteDoc(doc(db, 'applications', id));
                setApplications((prev) => prev.filter((a) => a.id !== id));
                setShowAppDetails(null);
                setShowConfirm(null);
                showMsg('Application deleted');
              },
            });
          }}
        />
      )}

      {showAttendanceModal && (
        <TeacherAttendanceModal
          teachers={teachers}
          courses={COURSES}
          onClose={() => setShowAttendanceModal(false)}
          onSubmit={async (teacherId, teacherName, course, date) => {
            await addDoc(collection(db, 'teacherAttendance'), {
              teacherId,
              teacherName,
              course,
              date,
              submittedAt: serverTimestamp(),
            });
            await fetchCollectionOnce<AttendanceRecord>(
              'teacherAttendance',
              query(collection(db, 'teacherAttendance'), orderBy('submittedAt', 'desc'), limit(50)),
              setAttendanceRecords,
              true
            );
            showMsg('Trainer attendance submitted!', 'success');
            setShowAttendanceModal(false);
            setShowMenu(false);
          }}
        />
      )}

      {showTeacherHistory && (
        <TeacherHistoryModal
          teacher={showTeacherHistory}
          records={attendanceRecords.filter((r) => r.teacherId === showTeacherHistory.id)}
          onClose={() => setShowTeacherHistory(null)}
          onDeleteRecord={async (id) => {
            await deleteDoc(doc(db, 'teacherAttendance', id));
            setAttendanceRecords((prev) => prev.filter((r) => r.id !== id));
            showMsg('Record deleted');
          }}
        />
      )}

      {showSTLModal && (
        <SimpleAttendanceModal
          title="STL Meeting Attendance"
          icon={Users}
          members={stlMembers}
          onClose={() => setShowSTLModal(false)}
          onConfirm={async (memberId, memberName) => {
            await addDoc(collection(db, 'stlAttendance'), {
              memberId,
              memberName,
              submittedAt: serverTimestamp(),
            });
            showMsg('STL attendance submitted!');
            setShowSTLModal(false);
          }}
          isActive={config.stlActive || false}
          attendanceRecords={stlAttendance}
        />
      )}

      {showDemoModal && (
        <SimpleAttendanceModal
          title="Demo Attendance"
          icon={Presentation}
          members={demoMembers}
          onClose={() => setShowDemoModal(false)}
          onConfirm={async (memberId, memberName) => {
            await addDoc(collection(db, 'demoAttendance'), {
              memberId,
              memberName,
              submittedAt: serverTimestamp(),
            });
            showMsg('Demo attendance submitted!');
            setShowDemoModal(false);
          }}
          isActive={config.demoActive || false}
          attendanceRecords={demoAttendance}
        />
      )}

      {showSTLHistory && (
        <AttendanceLogsModal
          title="STL Meeting Attendance Logs"
          records={stlAttendance}
          onClose={() => setShowSTLHistory(false)}
        />
      )}

      {showDemoHistory && (
        <AttendanceLogsModal
          title="Demo Attendance Logs"
          records={demoAttendance}
          onClose={() => setShowDemoHistory(false)}
        />
      )}

      {showLeaderRankingModal && (
        <RankingBoardModal
          title="Team Leader Ranking"
          icon={Crown}
          members={sortedLeadersByRanking as any}
          allLeaders={sortedLeadersByRanking as any}
          allTrainers={sortedTrainersByRanking as any}
          approvedUsers={dedupedApprovedUsers}
          rosterMembers={dedupedMembers}
          results={results}
          customLogo={config.customLogo}
          onClose={() => setShowLeaderRankingModal(false)}
          isActive={config.leaderRankingActive !== false}
        />
      )}

      {showTrainerRankingModal && (
        <RankingBoardModal
          title="Team Trainer Ranking"
          icon={Award}
          members={sortedTrainersByRanking as any}
          allLeaders={sortedLeadersByRanking as any}
          allTrainers={sortedTrainersByRanking as any}
          approvedUsers={dedupedApprovedUsers}
          rosterMembers={dedupedMembers}
          results={results}
          customLogo={config.customLogo}
          onClose={() => setShowTrainerRankingModal(false)}
          isActive={config.trainerRankingActive !== false}
        />
      )}

      {showOverallStatsModal && (
        <OverallStatsModal
          onClose={() => setShowOverallStatsModal(false)}
          leaders={sortedLeadersByRanking as any}
          trainers={sortedTrainersByRanking as any}
          approvedUsers={dedupedApprovedUsers}
          rosterMembers={dedupedMembers}
          results={results}
          customLogo={config.customLogo}
        />
      )}

      {showSocialsModal && (
        <SocialLinksModal links={config.socialLinks} onClose={() => setShowSocialsModal(false)} />
      )}

      {showNoticeModal && (
        <NoticeModal text={config.noticeText} onClose={() => setShowNoticeModal(false)} />
      )}

      {showCounsellingModal && (
        <CounsellingScheduleModal config={config} onClose={() => setShowCounsellingModal(false)} />
      )}

      {showStlLoginModal && (
        <StlLoginModal
          onClose={() => setShowStlLoginModal(false)}
          onSuccess={() => {
            setShowStlLoginModal(false);
            setStlAuthenticated(true);
            localStorage.setItem('stlAuth', 'true');
            showMsg('STL access activated');
          }}
          config={config}
        />
      )}

      {showAdminLoginModal && (
        <AdminLoginModal
          onClose={() => setShowAdminLoginModal(false)}
          onSuccess={async () => {
            await verifyAdminCredentials(initialAdminPass);
            setShowAdminLoginModal(false);
          }}
          initialAdminPass={initialAdminPass}
        />
      )}

      <StlAssignmentModal
        isOpen={showStlAssignModal}
        onClose={() => {
          setShowStlAssignModal(false);
          setSelectedStlForAssign(null);
        }}
        stl={selectedStlForAssign}
        allStls={dedupedStlMembers}
        teamLeaders={dedupedMembers.filter((m) => m.type === 'leader') as any}
        leaderRanking={dedupedLeaderRanking as any}
        results={results}
        onSave={saveStlAssignments}
      />

      {showLoginPerformanceModal && authenticatedUser && (
        <LoginPerformanceModal
          user={authenticatedUser}
          totalConverts={(() => {
            const uWa = normalizeWhatsapp(authenticatedUser.whatsapp);
            const uNameKey = normalizeName(authenticatedUser.fullName || '');
            const pos = (authenticatedUser.position || '').toLowerCase();
            if (pos.includes('stl') || pos.includes('senior')) {
              const stl = dedupedStlMembers.find(
                (s) =>
                  (uWa && normalizeWhatsapp(s.whatsapp) === uWa) ||
                  (uNameKey && normalizeName(s.name) === uNameKey)
              );
              if (stl?.assignedTLs) {
                let sum = 0;
                const seenTL = new Set<string>();
                stl.assignedTLs.forEach((idOrName) => {
                  const cleanIdOrName = normalizeName(idOrName);
                  const m = dedupedMembers.find(
                    (x) =>
                      x.type === 'leader' &&
                      (x.id === idOrName || (cleanIdOrName && normalizeName(x.name) === cleanIdOrName))
                  );
                  const rankMatch = dedupedLeaderRanking.find(
                    (r) =>
                      !isRawGeneratedId(r.name) &&
                      (r.id === idOrName || (cleanIdOrName && normalizeName(r.name) === cleanIdOrName))
                  );
                  if (!m && !rankMatch) return;
                  const d = resolveTLConvertData(
                    idOrName,
                    dedupedMembers.filter((x) => x.type === 'leader') as any,
                    dedupedLeaderRanking as any,
                    results,
                    m as any
                  );
                  if (!d.name || isRawGeneratedId(d.name)) return;
                  const k = normalizeName(d.name);
                  if (!k || seenTL.has(k)) return;
                  seenTL.add(k);
                  sum += d.convert;
                });
                return sum;
              }
              return 0;
            }
            const match = [...dedupedLeaderRanking, ...dedupedTrainerRanking].find(
              (r) =>
                (uWa && normalizeWhatsapp((r as any).whatsapp) === uWa) ||
                (uNameKey && normalizeName(r.name) === uNameKey)
            );
            return match?.score || 0;
          })()}
          monthlyTarget={(() => {
            const uWa = normalizeWhatsapp(authenticatedUser.whatsapp);
            const uNameKey = normalizeName(authenticatedUser.fullName || '');
            const pos = (authenticatedUser.position || '').toLowerCase();
            if (pos.includes('stl') || pos.includes('senior')) {
              const stl = dedupedStlMembers.find(
                (s) =>
                  (uWa && normalizeWhatsapp(s.whatsapp) === uWa) ||
                  (uNameKey && normalizeName(s.name) === uNameKey)
              );
              return stl?.target || 30;
            }
            const mem = dedupedMembers.find(
              (m) =>
                (uWa && normalizeWhatsapp(m.whatsapp) === uWa) ||
                (uNameKey && normalizeName(m.name) === uNameKey)
            );
            return mem?.target || 30;
          })()}
          onClose={() => setShowLoginPerformanceModal(false)}
        />
      )}

      {submissionFeedbackData && (
        <SubmissionFeedbackModal
          data={submissionFeedbackData}
          onClose={() => setSubmissionFeedbackData(null)}
        />
      )}

      {showConfirm && (
        <ConfirmModal
          title={showConfirm.title}
          message={showConfirm.message}
          onConfirm={showConfirm.onConfirm}
          onClose={() => setShowConfirm(null)}
        />
      )}

      {showCalendarUser && (
        <UserCalendarModal
          user={showCalendarUser}
          submissionLogs={submissionLogs}
          onClose={() => setShowCalendarUser(null)}
        />
      )}

      <SecurityModal
        isOpen={showSecurityModal}
        onClose={() => {
          setShowSecurityModal(false);
          setBiometricTick((t) => t + 1);
        }}
        isAdmin={isAdmin}
        currentAuthUser={currentAuthUser}
        onSyncBiometricState={syncBiometricState}
        showMsg={showMsg}
      />

      <PWAInstallModal
        isOpen={showInstallModal && (forceInstallModal || (!isInstalled && !isStandalone))}
        forceShow={forceInstallModal}
        onClose={() => {
          setShowInstallModal(false);
          setForceInstallModal(false);
          if (pendingPerformanceModal && authenticatedUser) {
            setPendingPerformanceModal(false);
            setShowLoginPerformanceModal(true);
          }
        }}
        onInstalled={() => {
          setShowInstallModal(false);
          setForceInstallModal(false);
          showMsg('অ্যাপটি ফোনের হোম স্ক্রিনে সফলভাবে যুক্ত হয়েছে!', 'success');
          if (pendingPerformanceModal && authenticatedUser) {
            setPendingPerformanceModal(false);
            setShowLoginPerformanceModal(true);
          }
        }}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
