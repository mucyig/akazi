import { formatDate } from '../utils/time';
import FileLink from '../components/ProtectedFile';
import ChangePasswordCard from '../components/ChangePasswordCard';
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  BadgeCheck,
  FileText,
  LogOut,
  ExternalLink,
  Globe,
} from 'lucide-react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';

export default function ProfilePage() {
  const { user, employer, profile, logout, loading } = useAuth();
  const { t, tr, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  usePageTitle(t('profile.title'));

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const roleLabel =
    user.role === 'employee'
      ? tr('Job Seeker', 'Ushaka akazi')
      : user.role === 'employer'
        ? tr('Employer', 'Umukoresha')
        : tr('Admin', 'Umuyobozi');

  const rawGender = (profile?.gender || user?.gender || '').toLowerCase();
  const genderLabel =
    rawGender === 'female'
      ? t('apply.female')
      : rawGender === 'male'
        ? t('apply.male')
        : rawGender
          ? t('apply.otherGender')
          : '';

  return (
    <div className="min-h-screen bg-[#faf9f6] py-8 sm:py-10 text-zinc-900">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b rule">
          <div>
            <h1 className="display text-3xl font-bold text-blue-950">
              {t('profile.title')}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 mt-0.5">
              {t('profile.subtitle')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 border rule bg-white hover:border-blue-700 rounded-full text-xs font-semibold text-zinc-800 transition shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('profile.signOut')}</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl border rule shadow-xs p-5 sm:p-7 space-y-6 text-xs sm:text-sm">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-900 text-white display flex items-center justify-center font-bold text-2xl shrink-0">
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0">
              <h2 className="display text-xl font-bold text-blue-950 truncate">{user.name}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-full font-semibold text-[11px] bg-blue-50 text-blue-900 border border-blue-200">
                  {roleLabel}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                    user.status === 'approved'
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : 'bg-orange-50 text-orange-800 border border-orange-200'
                  }`}
                >
                  {user.status === 'approved' ? t('nav.statusApproved') : t('nav.statusPending')}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t rule">
            <div>
              <span className="text-zinc-500 block text-[11px]">{t('profile.email')}</span>
              <span className="font-semibold text-zinc-900 text-xs sm:text-sm break-all">{user.email}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[11px]">{t('profile.phone')}</span>
              <span className="font-semibold text-zinc-900 text-xs sm:text-sm">{user.phone || '—'}</span>
            </div>

            {genderLabel && (
              <div>
                <span className="text-zinc-500 block text-[11px]">{t('profile.gender')}</span>
                <span className="font-semibold text-zinc-900 text-xs sm:text-sm">{genderLabel}</span>
              </div>
            )}

            {user.location && (
              <div>
                <span className="text-zinc-500 block text-[11px]">{tr('Location', 'Aho uba')}</span>
                <span className="font-semibold text-zinc-900 text-xs sm:text-sm">{user.location}</span>
              </div>
            )}

            {user.education_level && (
              <div>
                <span className="text-zinc-500 block text-[11px]">{tr('Education', 'Amashuri')}</span>
                <span className="font-semibold text-zinc-900 text-xs sm:text-sm">{user.education_level}</span>
              </div>
            )}

            <div>
              <span className="text-zinc-500 block text-[11px]">{t('profile.memberSince')}</span>
              <span className="font-medium text-zinc-800 text-xs sm:text-sm">
                {formatDate(user.created_at)}
              </span>
            </div>
          </div>

          {user.role === 'employer' && employer && (
            <div className="pt-4 border-t rule space-y-3">
              <h3 className="font-bold text-blue-950 text-xs sm:text-sm">
                {tr('Business details', 'Amakuru y’ubucuruzi')}
              </h3>
              <div className="p-4 rounded-2xl bg-[#faf9f6] border rule space-y-2.5 text-xs">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-600">{tr('Business Name', 'Izina ry’ubucuruzi')}:</span>
                  <span className="font-semibold text-blue-950 inline-flex items-center gap-1.5">
                    {employer.company_name}
                    {employer.is_verified && (
                      <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" title={tr('Verified Business', 'Ikigo cyemewe')} />
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-600">{tr('Company Logo', 'Ikimenyetso (Logo)')}:</span>
                  <div className="flex items-center gap-2">
                    {employer.logo_url ? (
                      <img src={employer.logo_url} alt={employer.company_name} loading="lazy" className="w-8 h-8 rounded-lg object-contain border rule bg-white p-0.5" />
                    ) : (
                      <span className="text-zinc-500 italic">{tr('No logo uploaded', 'Nta kirimo')}</span>
                    )}
                    <Link to="/employer/dashboard" className="text-blue-800 hover:underline font-semibold ml-1">
                      {employer.logo_url ? tr('Change', 'Hindura') : tr('Upload', 'Shyiramo')}
                    </Link>
                  </div>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-600">{tr('Sector', 'Ibyo bukora')}:</span>
                  <span className="font-medium text-zinc-900">{employer.industry}</span>
                </div>
                {employer.registration_doc_url && (
                  <div className="flex justify-between pt-1 gap-2">
                    <span className="text-zinc-600">{tr('Registration Doc', 'Inyandiko y’ubucuruzi')}:</span>
                    <FileLink fileKey={employer.registration_doc_url} icon={false} className="inline-flex items-center gap-1 font-semibold text-blue-800 underline underline-offset-2">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{tr('Inspect', 'Reba')}</span>
                    </FileLink>
                  </div>
                )}
              </div>
            </div>
          )}

          {user.role === 'employee' && profile?.resume_url && (
            <div className="pt-4 border-t rule flex items-center justify-between p-3.5 bg-[#faf9f6] rounded-2xl border rule">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-800" />
                <span className="font-semibold text-blue-950 text-xs sm:text-sm">Curriculum Vitae (CV)</span>
              </div>
              <FileLink fileKey={profile.resume_url} icon={false} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline">
                <span>{tr('View CV', 'Reba CV')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </FileLink>
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border rule shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-900 grid place-items-center shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-blue-950 text-xs sm:text-sm">{tr('Language', 'Ururimi')}</p>
              <p className="text-xs text-zinc-600">{tr('Choose your preferred language', 'Hitamo ururimi wifuza gukoresha')}</p>
            </div>
          </div>
          <div className="flex p-0.5 rounded-full bg-[#faf9f6] border rule text-xs font-semibold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3.5 py-1.5 rounded-full transition ${language === 'en' ? 'bg-blue-800 text-white font-bold' : 'text-zinc-600 hover:text-zinc-950'}`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('rw')}
              className={`px-3.5 py-1.5 rounded-full transition ${language === 'rw' ? 'bg-blue-800 text-white font-bold' : 'text-zinc-600 hover:text-zinc-950'}`}
            >
              Kinyarwanda
            </button>
          </div>
        </div>

        <ChangePasswordCard />
      </div>
    </div>
  );
}
