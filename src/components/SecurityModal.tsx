import React, { useEffect, useState } from 'react';
import {
  Fingerprint,
  ShieldCheck,
  X,
  CheckCircle2,
  Power,
  Trash2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import {
  BiometricBinding,
  checkPlatformAuthenticatorAvailable,
  getBiometricBinding,
  registerDeviceFingerprint,
  removeBiometricBinding,
  saveBiometricBinding,
  setBiometricBindingEnabled,
} from '../utils/biometricAuth';
import { UserRegistration, ShowMsgFn } from '../types';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  currentAuthUser: UserRegistration | null;
  onSyncBiometricState: (params: {
    role: 'user' | 'admin';
    enabled: boolean;
    token?: string;
    whatsapp?: string;
  }) => Promise<void>;
  showMsg: ShowMsgFn;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  currentAuthUser,
  onSyncBiometricState,
  showMsg,
}) => {
  const role: 'user' | 'admin' = isAdmin ? 'admin' : 'user';
  const [binding, setBinding] = useState<BiometricBinding | null>(null);
  const [sensorAvailable, setSensorAvailable] = useState<boolean | null>(null);
  const [processing, setProcessing] = useState(false);
  const [errorHint, setErrorHint] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorHint(null);
    setBinding(getBiometricBinding(role));
    checkPlatformAuthenticatorAvailable().then((avail) => setSensorAvailable(avail));
  }, [isOpen, role]);

  if (!isOpen) return null;

  const accountLabel = isAdmin
    ? 'Admin Account'
    : currentAuthUser
      ? `${currentAuthUser.fullName} (${currentAuthUser.whatsapp})`
      : 'No Account Logged In';

  const isEnabled = Boolean(binding?.enabled && binding?.credentialId);
  const hasMatchingUserBinding =
    role === 'admin'
      ? Boolean(binding?.credentialId)
      : Boolean(
          binding?.credentialId &&
            currentAuthUser?.whatsapp &&
            binding.whatsapp === currentAuthUser.whatsapp
        );

  const handleEnableFingerprint = async () => {
    if (!isAdmin && !currentAuthUser) {
      showMsg('ফিঙ্গারপ্রিন্ট সেটআপ করতে প্রথমে অ্যাকাউন্টে লগইন করুন।', 'error');
      return;
    }

    setProcessing(true);
    setErrorHint(null);
    try {
      // If an existing disabled credential exists for the exact same account, verify or re-enable cleanly,
      // or set up fresh if none / user wants permission prompt
      const identifier = isAdmin ? 'admin@unityearning' : currentAuthUser!.whatsapp;
      const displayName = isAdmin ? 'Unity Earning Admin' : currentAuthUser!.fullName;

      const reg = await registerDeviceFingerprint({
        role,
        identifier,
        displayName,
      });

      if (!reg.ok || !reg.credentialId) {
        const msg =
          !reg.ok && 'message' in reg
            ? reg.message
            : 'ফিঙ্গারপ্রিন্ট সেটআপ করা যায়নি।';
        setErrorHint(msg);
        showMsg(msg, 'error');
        return;
      }

      const newBinding: BiometricBinding = {
        role,
        credentialId: reg.credentialId,
        whatsapp: isAdmin ? undefined : currentAuthUser!.whatsapp,
        userName: displayName,
        token: reg.token || '',
        enabled: true,
        updatedAt: Date.now(),
      };

      saveBiometricBinding(role, newBinding);
      setBinding(newBinding);

      await onSyncBiometricState({
        role,
        enabled: true,
        token: newBinding.token,
        whatsapp: isAdmin ? undefined : currentAuthUser!.whatsapp,
      });

      showMsg('ফিঙ্গারপ্রিন্ট লক সফলভাবে সেটআপ ও ইনেবল করা হয়েছে!', 'success');
    } finally {
      setProcessing(false);
    }
  };

  const handleToggleDisable = async () => {
    if (!binding) return;
    setProcessing(true);
    setErrorHint(null);
    try {
      const nextEnabled = !binding.enabled;
      if (nextEnabled) {
        // Prompt fingerprint setup/permission again when enabling
        await handleEnableFingerprint();
        return;
      }
      const updated = setBiometricBindingEnabled(role, false);
      setBinding(updated);
      await onSyncBiometricState({
        role,
        enabled: false,
        whatsapp: isAdmin ? undefined : currentAuthUser?.whatsapp || binding.whatsapp,
      });
      showMsg('ফিঙ্গারপ্রিন্ট লক ডিজেবল করা হয়েছে।', 'info');
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveFingerprint = async () => {
    setProcessing(true);
    setErrorHint(null);
    try {
      const wa = binding?.whatsapp || currentAuthUser?.whatsapp;
      removeBiometricBinding(role);
      setBinding(null);
      await onSyncBiometricState({
        role,
        enabled: false,
        whatsapp: isAdmin ? undefined : wa,
      });
      showMsg('সেভ করা ফিঙ্গারপ্রিন্ট রিমুভ করা হয়েছে।', 'info');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-2xl shadow-2xl overflow-hidden animate-slide-up"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] border border-[#D6E6FF] text-[#0B4F9C] flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[#0F172A] truncate">
                Security &amp; Fingerprint Lock
              </h3>
              <p className="text-[11px] text-[#64748B] font-medium truncate">
                অ্যাকাউন্টের ফিঙ্গারপ্রিন্ট লগইন নিয়ন্ত্রণ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Active Account & Status */}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                Active Account
              </span>
              <span className="text-xs font-extrabold text-[#0F172A] truncate block mt-0.5">
                {accountLabel}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 ${
                isEnabled && hasMatchingUserBinding
                  ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                  : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
              }`}
            >
              {isEnabled && hasMatchingUserBinding ? (
                <>
                  <CheckCircle2 size={12} />
                  <span>Enabled</span>
                </>
              ) : (
                <>
                  <Lock size={12} />
                  <span>Disabled</span>
                </>
              )}
            </span>
          </div>

          {/* Fingerprint Setup Card */}
          <div className="p-4 rounded-2xl border border-[#D6E6FF] bg-[#EEF5FF]/45 space-y-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isEnabled && hasMatchingUserBinding
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-white text-[#0B4F9C] border-[#D6E6FF]'
                }`}
              >
                <Fingerprint size={26} strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-extrabold text-[#0F172A]">
                  ফিঙ্গারপ্রিন্ট লক (Biometric Access)
                </h4>
                <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                  {isEnabled && hasMatchingUserBinding
                    ? 'আপনার ফিঙ্গারপ্রিন্ট এই ডিভাইসে সক্রিয় আছে। লগইন পেজ থেকে সরাসরি ফিঙ্গারপ্রিন্ট দিয়ে অ্যাকাউন্টে প্রবেশ করতে পারবেন।'
                    : 'ফিঙ্গারপ্রিন্ট লক ইনেবল করলে ব্রাউজার/ফোন থেকে ফিঙ্গারপ্রিন্ট পারমিশন চাওয়া হবে এবং পরে এক টাচেই লগইন করা যাবে।'}
                </p>
              </div>
            </div>

            {sensorAvailable === false && (
              <div className="p-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[11px] text-[#92400E] flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5 text-[#D97706]" />
                <span>
                  এই ডিভাইস বা ব্রাউজারে বিল্ট-ইন ফিঙ্গারপ্রিন্ট / বায়োমেট্রিক লক শনাক্ত হয়নি। সরাসরি মোবাইল ব্রাউজার বা ইনস্টল করা অ্যাপে চেষ্টা করুন।
                </span>
              </div>
            )}

            {errorHint && (
              <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[11px] text-[#DC2626] flex items-start gap-2 font-medium">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{errorHint}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              {!isEnabled || !hasMatchingUserBinding ? (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleEnableFingerprint}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Fingerprint size={15} />
                  <span>{processing ? 'পারমিশন নেওয়া হচ্ছে...' : 'Enable Fingerprint Lock'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleToggleDisable}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Power size={14} />
                    <span>{processing ? 'Updating...' : 'Disable Lock'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleEnableFingerprint}
                    className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0B4F9C] border border-[#D6E6FF] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    title="পুনরায় সেটআপ করুন"
                  >
                    <Fingerprint size={14} />
                    <span>Re-setup</span>
                  </button>
                </>
              )}

              {binding && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleRemoveFingerprint}
                  className="py-2.5 px-3 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                  title="ফিঙ্গারপ্রিন্ট ডাটা মুছে ফেলুন"
                >
                  <Trash2 size={14} />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-[11px] text-[#64748B] space-y-1 leading-relaxed">
            <p>• প্রথমবার অবশ্যই পাসওয়ার্ড দিয়ে লগইন করে এখান থেকে ফিঙ্গারপ্রিন্ট সেটআপ করতে হবে।</p>
            <p>• প্রয়োজন অনুযায়ী যেকোনো সময় এখান থেকে ফিঙ্গারপ্রিন্ট লক Enable বা Disable করে রাখতে পারবেন।</p>
            <p>• অ্যাডমিন কোনো অ্যাকাউন্ট ব্লক/ডিঅ্যাক্টিভেট বা ডিলিট করলে ফিঙ্গারপ্রিন্ট লগইন আর কাজ করবে না।</p>
          </div>
        </div>
      </div>
    </div>
  );
};
