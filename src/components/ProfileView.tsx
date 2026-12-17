import React, { useRef, useState } from 'react';
import {
  User,
  Shield,
  LogIn,
  Camera,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import CartoonAvatar, { CARTOON_AVATAR_LIST } from './CartoonAvatar';
import { Member, RankingMember, Result, UserRegistration } from '../types';

interface ProfileViewProps {
  currentAuthUser: UserRegistration | null;
  isAdmin: boolean;
  customLogo?: string;
  myMember: Member | null;
  results: Record<string, Result>;
  leaderRanking: RankingMember[];
  trainerRanking: RankingMember[];
  savingPic: boolean;
  updatingPass: boolean;
  onProfilePicFile: (file: File) => void;
  onRemoveProfilePic: () => void;
  onSelectCartoonAvatar: (avatarId: string) => void;
  onUpdatePassword: (newPassword: string) => Promise<void>;
  onOpenAdminPanel: () => void;
  onGoLogin: () => void;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentAuthUser,
  isAdmin,
  customLogo,
  myMember,
  results,
  leaderRanking,
  trainerRanking,
  savingPic,
  updatingPass,
  onProfilePicFile,
  onRemoveProfilePic,
  onSelectCartoonAvatar,
  onUpdatePassword,
  onOpenAdminPanel,
  onGoLogin,
  onLogout,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showPass, setShowPass] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const handleSavePass = async () => {
    if (!newPassword.trim()) return;
    await onUpdatePassword(newPassword);
    setNewPassword('');
  };

  const totalConvertsScore = currentAuthUser
    ? [...leaderRanking, ...trainerRanking].find(
        (r) => r.name.trim().toLowerCase() === currentAuthUser.fullName.trim().toLowerCase()
      )?.score || 0
    : 0;

  const todayConvert = myMember ? results[myMember.id]?.convert || 0 : 0;
  const todayPersonalLead = myMember ? results[myMember.id]?.personalLead || 0 : 0;

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      {/* Compact Header Bar with Organization Crest */}
      <div className="fintech-card px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] text-[#0B4F9C] flex items-center justify-center shrink-0">
            <User size={19} strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-[#0F172A] truncate">
              My Profile
            </h1>
            <p className="text-xs text-[#64748B] truncate">
              Account identity, performance &amp; security
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-full bg-[#0B4F9C] text-white flex items-center justify-center overflow-hidden ring-1 ring-[#D6E6FF]">
            {customLogo ? (
              <img
                src={customLogo}
                alt="Unity Earning"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.06]"
              />
            ) : (
              <span className="font-extrabold text-[11px]">UE</span>
            )}
          </div>
          <span className="hidden sm:inline text-xs font-bold text-[#0F172A]">Unity Earning</span>
        </div>
      </div>

      {!currentAuthUser ? (
        <div className="fintech-card p-8 text-center max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF5FF] text-[#0B4F9C] flex items-center justify-center mx-auto mb-4">
            <Shield size={28} />
          </div>
          <h3 className="text-lg font-bold text-[#0F172A] mb-1.5">
            {isAdmin ? 'Admin Session Active' : 'Login Required'}
          </h3>
          <p className="text-xs sm:text-sm text-[#64748B] mb-6 leading-relaxed">
            {isAdmin
              ? 'You are currently signed in as System Administrator. Manage portal settings, brand logo, and team records from the Admin Panel.'
              : 'Sign in with your account to view your profile details, change avatar, and manage password settings.'}
          </p>
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold py-3 px-6 rounded-xl inline-flex items-center gap-2 text-sm cursor-pointer transition-colors"
            >
              <Shield size={17} />
              Open Admin Panel
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoLogin}
              className="bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold py-3 px-6 rounded-xl inline-flex items-center gap-2 text-sm cursor-pointer transition-colors"
            >
              <LogIn size={17} />
              Go to Login
            </button>
          )}
        </div>
      ) : (
        <div className="fintech-card overflow-hidden">
          {/* Clean Identity Hero */}
          <div className="px-5 py-6 bg-gradient-to-b from-[#F4F8FF] to-white border-b border-[#E5E7EB] flex flex-col items-center text-center">
            <div
              className="relative cursor-pointer mb-3"
              onClick={() => fileInputRef.current?.click()}
              title="Change Profile Picture"
            >
              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-full p-[2.5px] bg-gradient-to-br from-[#0B4F9C] via-[#38BDF8] to-[#047857] shadow-sm">
                <div className="w-full h-full rounded-full overflow-hidden bg-white ring-2 ring-white relative">
                  {savingPic ? (
                    <div className="absolute inset-0 bg-[#0B4F9C]/85 flex items-center justify-center text-xs text-white font-bold z-20">
                      Saving...
                    </div>
                  ) : (
                    <CartoonAvatar src={currentAuthUser.profilePic} name={currentAuthUser.fullName} />
                  )}
                </div>
              </div>
              <div className="absolute bottom-0 right-0 bg-[#0B4F9C] text-white p-1.5 rounded-full border-2 border-white shadow-xs">
                <Camera size={13} />
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onProfilePicFile(f);
                e.target.value = '';
              }}
              accept="image/*"
              className="hidden"
            />

            <h2 className="text-lg sm:text-xl font-extrabold text-[#0F172A] tracking-tight">
              {currentAuthUser.fullName}
            </h2>
            <div className="mt-1 flex items-center justify-center gap-2 text-xs text-[#64748B] font-medium">
              <span className="font-bold text-[#0B4F9C]">
                {currentAuthUser.position || 'Sub-Admin'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                <CheckCircle2 size={12} />
                Verified Account
              </span>
            </div>

            {/* Compact Photo & Avatar Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={savingPic}
                className="min-h-[40px] bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold px-4 rounded-xl inline-flex items-center gap-1.5 text-xs cursor-pointer transition-colors disabled:opacity-50"
              >
                <Upload size={14} />
                <span>{savingPic ? 'Uploading...' : 'Upload Photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAvatarPicker((prev) => !prev)}
                className="min-h-[40px] bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0] font-bold px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs cursor-pointer transition-colors"
              >
                <span>Preset Avatars</span>
                {showAvatarPicker ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {currentAuthUser.profilePic && (
                <button
                  type="button"
                  onClick={onRemoveProfilePic}
                  disabled={savingPic}
                  className="min-h-[40px] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] font-bold px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs cursor-pointer transition-colors"
                >
                  <Trash2 size={14} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Expandable Preset Avatars Grid */}
            {showAvatarPicker && (
              <div className="w-full mt-4 pt-4 border-t border-[#E5E7EB] text-left animate-fade-in">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                    Choose a Default Portrait
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    {CARTOON_AVATAR_LIST.length} Avatars
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CARTOON_AVATAR_LIST.map((avatar) => {
                    const isSelected = currentAuthUser.profilePic === `cartoon:${avatar.id}`;
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        onClick={() => onSelectCartoonAvatar(avatar.id)}
                        disabled={savingPic}
                        className={`p-2 rounded-xl flex items-center gap-2.5 transition-colors text-left cursor-pointer border ${
                          isSelected
                            ? 'bg-[#EEF5FF] border-[#0B4F9C]'
                            : 'bg-white border-[#E5E7EB] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-white border border-[#E5E7EB] relative shrink-0">
                          <CartoonAvatar src={`cartoon:${avatar.id}`} name={avatar.label} />
                          {isSelected && (
                            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0B4F9C] text-white flex items-center justify-center border border-white">
                              <Check size={10} strokeWidth={3} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#0F172A] truncate">{avatar.label}</div>
                          <div className="text-[10px] font-medium text-[#64748B]">
                            {avatar.gender === 'male' ? 'Male' : 'Female'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Performance Summary Strip (Single Horizontal Hairline Grid) */}
          <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] bg-[#F8FAFC] border-b border-[#E5E7EB]">
            <div className="py-3.5 px-2 text-center">
              <span className="block text-[11px] font-semibold text-[#64748B]">
                Total Converts
              </span>
              <span className="mt-0.5 block text-lg sm:text-xl font-extrabold font-mono tabular-nums text-[#047857]">
                {totalConvertsScore}
              </span>
            </div>
            <div className="py-3.5 px-2 text-center">
              <span className="block text-[11px] font-semibold text-[#64748B]">
                Today Converts
              </span>
              <span className="mt-0.5 block text-lg sm:text-xl font-extrabold font-mono tabular-nums text-[#0B4F9C]">
                {todayConvert}
              </span>
            </div>
            <div className="py-3.5 px-2 text-center">
              <span className="block text-[11px] font-semibold text-[#64748B]">
                Personal Leads
              </span>
              <span className="mt-0.5 block text-lg sm:text-xl font-extrabold font-mono tabular-nums text-[#0F172A]">
                {todayPersonalLead}
              </span>
            </div>
          </div>

          {/* Organized Account Details List */}
          <div className="p-5 sm:p-6 space-y-6">
            <div>
              <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-2">
                Account Details
              </h3>
              <div className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
                <div className="py-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-[#64748B] font-medium">Full Name</span>
                  <span className="text-[#0F172A] font-bold text-right truncate">
                    {currentAuthUser.fullName}
                  </span>
                </div>

                <div className="py-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-[#64748B] font-medium">WhatsApp Number</span>
                  <span className="text-[#0B4F9C] font-bold font-mono tabular-nums text-right">
                    {currentAuthUser.whatsapp}
                  </span>
                </div>

                <div className="py-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-[#64748B] font-medium">Position Role</span>
                  <span className="text-[#0F172A] font-bold text-right">
                    {currentAuthUser.position || 'Sub-Admin'}
                  </span>
                </div>

                <div className="py-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-[#64748B] font-medium">Current Password</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#0F172A] font-bold font-mono">
                      {showPass ? currentAuthUser.password : '••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="text-[#0B4F9C] hover:bg-[#EEF5FF] p-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Password Security */}
            <div>
              <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-2.5">
                Change Password
              </h3>
              <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="fintech-input flex-1 rounded-xl px-4 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={handleSavePass}
                  disabled={updatingPass || !newPassword.trim()}
                  className="min-h-[42px] bg-[#0B4F9C] hover:bg-[#094182] text-white font-bold px-5 rounded-xl text-xs disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {updatingPass ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] flex justify-end">
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] font-bold px-5 rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-colors"
              >
                <LogOut size={15} />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
