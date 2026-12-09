import React, { useEffect, useState } from 'react';
import proMale1 from '../assets/images/avatar_pro_male_1_1796829972179.jpg';
import proMale2 from '../assets/images/avatar_pro_male_2_1796829972224.jpg';
import proMale3 from '../assets/images/avatar_pro_male_3_1796829972533.jpg';
import proFemale1 from '../assets/images/avatar_pro_female_1_1796829972870.jpg';
import proFemale2 from '../assets/images/avatar_pro_female_2_1796829972022.jpg';
import proFemale3 from '../assets/images/avatar_pro_female_3_1796829974005.jpg';

export type GenderType = 'male' | 'female' | 'auto';

// Deterministically detect gender from common Bengali/English names
export function detectGenderFromName(name?: string): 'male' | 'female' {
  if (!name) return 'male';
  const lower = name.toLowerCase().trim();

  const femaleKeywords = [
    'akter', 'aktar', 'khatun', 'begum', 'sultana', 'jannat', 'fatema', 'fatima',
    'sadia', 'nusrat', 'mim', 'sumaiya', 'farzana', 'tania', 'marufa', 'poly',
    'ruma', 'sharmin', 'shirin', 'tasnim', 'moriyom', 'marium', 'aisha', 'marzia',
    'khadija', 'nasrin', 'rupa', 'sonia', 'nargis', 'sabina', 'priya', 'moni',
    'parvin', 'shila', 'shanta', 'mousumi', 'afroza', 'tahmina', 'rokeya', 'fahmida',
    'asma', 'salma', 'samia', 'fariha', 'anika', 'afia', 'rifa', 'sumi', 'panna',
    'eti', 'sheuly', 'shikha', 'tumpa', 'munni', 'mithila', 'urmi', 'bithi', 'lamia',
    'laboni', 'sohana', 'shohana', 'tamanna', 'suraiya', 'nadia', 'liza', 'lima',
    'rina', 'mina', 'shilpi', 'farhana', 'lubna', 'nazma', 'jesmin', 'jasmin',
    'hasina', 'khaleda', 'zannat', 'jannatul', 'ferdousi', 'moriom', 'meghla',
    'nipa', 'bristy', 'nodi', 'tripti', 'misti', 'pori', 'mumu', 'rima', 'dola',
    'shampa', 'setu', 'bina', 'papia', 'shathi', 'sathi', 'eva', 'mita', 'rita',
    'tasfiha', 'riya', 'dolna', 'shil', 'afrin', 'ishrat', 'mehreen', 'tabassum',
    'আক্তার', 'বেগম', 'খাতুন', 'সুলতানা', 'জান্নাত', 'ফাতিমা', 'সাদিয়া', 'নুসরাত',
    'মীম', 'মিম', 'সুমাইয়া', 'ফারজানা', 'তানিয়া', 'তানিয়া', 'রুমী', 'রুমা',
    'শারমিন', 'শিরিন', 'তাসনিম', 'মরিয়ম', 'আয়েশা', 'খাদিজা', 'নাসরিন', 'সোনিয়া',
    'পারভীন', 'শান্তা', 'মৌসুমী', 'আফরিন', 'ফারিহা', 'অনিকা', 'রিতা', 'মিতু',
    'লিজা', 'লীমা', 'রিমা', 'প্রিয়া', 'সাথী', 'মনি', 'পপি', 'রুবি', 'নাজমীন',
    'লামিয়া', 'তাসফিহা', 'রিয়া',
  ];

  for (const kw of femaleKeywords) {
    if (lower.includes(kw)) {
      return 'female';
    }
  }

  const maleKeywords = [
    'md', 'mohammad', 'mohammed', 'ahmed', 'hossain', 'rahman', 'islam', 'hasan',
    'ali', 'uddin', 'khan', 'sheikh', 'chowdhury', 'mahmud', 'alam', 'haque',
    'mia', 'babu', 'rana', 'shohel', 'sohel', 'shakil', 'sakil', 'tanvir', 'arif',
    'sabbir', 'nahid', 'shuvo', 'suvo', 'imran', 'rakib', 'ashik', 'saiful',
    'kamrul', 'rubel', 'sohag', 'shohag', 'jahid', 'zillur', 'masud', 'alamin',
    'shomik', 'sohag', 'karim', 'rahim', 'tarek', 'nadim', 'fahim', 'farhan',
    'রাহমান', 'হোসেন', 'আহমেদ', 'হাসান', 'ইসলাম', 'খান', 'উদ্দিন', 'আলী',
    'সাকিব', 'রাকিব', 'তানভীর', 'ইমরান', 'আরিফ', 'রাব্বি', 'বাবু', 'সোহেল',
    'শাকিল', 'সোহাগ', 'শুভ', 'রুবেল', 'কামরুল', 'জাহিদ', 'মাসুদ', 'শমিক',
  ];

  for (const kw of maleKeywords) {
    if (lower.includes(kw)) {
      return 'male';
    }
  }

  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash << 5) - hash + lower.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 2 === 0 ? 'male' : 'female';
}

export function getAvatarVariantIndex(name?: string): number {
  if (!name) return 0;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 3;
}

const MALE_PORTRAITS = [proMale1, proMale2, proMale3] as const;
const FEMALE_PORTRAITS = [proFemale1, proFemale2, proFemale3] as const;

export interface ProfessionalAvatarOption {
  id: string;
  label: string;
  gender: 'male' | 'female';
  image: string;
}

export const PROFESSIONAL_AVATAR_LIST: readonly ProfessionalAvatarOption[] = [
  { id: 'boy-1', label: 'Executive Male', gender: 'male', image: proMale1 },
  { id: 'boy-2', label: 'Specialist Male', gender: 'male', image: proMale2 },
  { id: 'boy-3', label: 'Corporate Trainer', gender: 'male', image: proMale3 },
  { id: 'girl-1', label: 'Executive Female', gender: 'female', image: proFemale1 },
  { id: 'girl-2', label: 'Hijab Manager', gender: 'female', image: proFemale2 },
  { id: 'girl-3', label: 'Coordinator Female', gender: 'female', image: proFemale3 },
];

// Keep CARTOON_AVATAR_LIST exported for full backwards compatibility across callers
export const CARTOON_AVATAR_LIST = PROFESSIONAL_AVATAR_LIST;

function resolveStoredAvatarIdToImage(rawId: string): string | null {
  const direct = PROFESSIONAL_AVATAR_LIST.find((a) => a.id === rawId);
  if (direct) return direct.image;

  const boyMatch = rawId.match(/^boy-(\d+)$/);
  if (boyMatch) {
    const idx = Math.max(0, (parseInt(boyMatch[1], 10) - 1) % MALE_PORTRAITS.length);
    return MALE_PORTRAITS[idx];
  }

  const girlMatch = rawId.match(/^girl-(\d+)$/);
  if (girlMatch) {
    const idx = Math.max(0, (parseInt(girlMatch[1], 10) - 1) % FEMALE_PORTRAITS.length);
    return FEMALE_PORTRAITS[idx];
  }

  return null;
}

export function getProfessionalPortraitUrl(
  gender: 'male' | 'female',
  variant: number
): string {
  const pool = gender === 'female' ? FEMALE_PORTRAITS : MALE_PORTRAITS;
  return pool[Math.abs(variant) % pool.length];
}

function getInitials(name?: string): string {
  const cleaned = (name || '')
    .replace(/^(TL|TT|STL|Admin)\s+/i, '')
    .trim();
  if (!cleaned) return 'UE';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

interface CartoonAvatarProps {
  src?: string | null;
  name?: string;
  gender?: GenderType;
  className?: string;
  alt?: string;
}

export const CartoonAvatar: React.FC<CartoonAvatarProps> = ({
  src,
  name,
  gender = 'auto',
  className = '',
  alt = 'Profile photo',
}) => {
  const [customLoadFailed, setCustomLoadFailed] = useState(false);
  const [fallbackLoadFailed, setFallbackLoadFailed] = useState(false);

  useEffect(() => {
    setCustomLoadFailed(false);
    setFallbackLoadFailed(false);
  }, [src, name]);

  const resolvedGender: 'male' | 'female' =
    gender === 'male' || gender === 'female' ? gender : detectGenderFromName(name);
  const variantIndex = getAvatarVariantIndex(name);
  const defaultPortrait = getProfessionalPortraitUrl(resolvedGender, variantIndex);

  let resolvedImage: string | null = null;
  let isCustomImage = false;

  if (src && src.startsWith('cartoon:')) {
    const storedId = src.replace('cartoon:', '');
    resolvedImage = resolveStoredAvatarIdToImage(storedId) || defaultPortrait;
  } else if (
    src &&
    !customLoadFailed &&
    (src.startsWith('data:') ||
      src.startsWith('http://') ||
      src.startsWith('https://') ||
      src.startsWith('/'))
  ) {
    resolvedImage = src;
    isCustomImage = true;
  } else {
    resolvedImage = defaultPortrait;
  }

  if (fallbackLoadFailed || !resolvedImage) {
    return (
      <div
        aria-label={alt || name || 'User Avatar'}
        className={`w-full h-full flex items-center justify-center bg-[#EEF5FF] text-[#0B4F9C] font-bold text-xs tracking-tight select-none ${className}`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={resolvedImage}
      alt={alt || name || 'User Profile'}
      referrerPolicy="no-referrer"
      onError={() => {
        if (isCustomImage) {
          setCustomLoadFailed(true);
        } else {
          setFallbackLoadFailed(true);
        }
      }}
      className={`block w-full h-full object-cover object-top select-none ${className}`}
    />
  );
};

export default CartoonAvatar;
