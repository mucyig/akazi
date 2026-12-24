import { formatYmd, formatRelativeTime } from '../utils/time';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  MapPin,
  Clock,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  ShieldCheck,
  BadgeCheck,
  ChevronRight,
  Share2,
  Check,
  Flag,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ApplyModal from '../components/ApplyModal';
import ReportJobModal from '../components/ReportJobModal';
import { isJobReported, markJobReported } from '../utils/reportedJobs';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatSalary, formatJobType } from '../utils/format';

export default function JobDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, tr, language } = useLanguage();
  const autoOpenedApplyRef = useRef(false);

  const [job, setJob] = useState(null);
  const [hasApplied, setHasApplied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roleNotice, setRoleNotice] = useState('');
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [hasReported, setHasReported] = useState(false);
  const [copied, setCopied] = useState(false);

  usePageTitle(job ? `${job.title} — ${job.company_name}` : tr('Job Details', 'Amakuru y’umurimo'));

  const handleShare = async () => {
    if (!job) return;
    const shareData = {
      title: `${job.title} — ${job.company_name} | Akazi`,
      text: `${job.title} (${job.company_name}) — Akazi`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  useEffect(() => {
    async function loadJob() {
      setLoading(true);
      try {
        const data = await api.get(`/jobs/${id}`);
        setJob(data.job);
        setHasApplied(data.has_applied);
        setHasReported(Boolean(data.has_reported || isJobReported(id)));
      } catch (err) {
        setError(err.message || tr('Job opening not found.', 'Umurimo ntabwo ubonetse.'));
      } finally {
        setLoading(false);
      }
    }
    loadJob();
    const onJobReported = (e) => {
      if (e.detail?.jobId === Number(id)) setHasReported(true);
    };
    window.addEventListener('akazi_job_reported', onJobReported);
    return () => window.removeEventListener('akazi_job_reported', onJobReported);
  }, [id, tr]);

  useEffect(() => {
    if (autoOpenedApplyRef.current) return;
    if (searchParams.get('apply') !== '1') return;
    if (!loading && job && user?.role === 'employee' && !hasApplied && job.status === 'active' && !job.is_expired) {
      autoOpenedApplyRef.current = true;
      setApplyModalOpen(true);
    }
  }, [loading, job, user, hasApplied, searchParams]);

  const handleApplyClick = () => {
    setRoleNotice('');
    if (!user) {
      navigate(`/login?redirect=/jobs/${id}`);
      return;
    }
    if (user.role !== 'employee') {
      setRoleNotice(
        tr(
          'Only job seeker accounts can apply for positions.',
          'Konti z’abashaka akazi nizo zishobora gusaba iyi mirimo.'
        )
      );
      return;
    }
    setApplyModalOpen(true);
  };

  const handleApplySuccess = () => {
    setHasApplied(true);
    setApplyModalOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-zinc-600 py-20 px-4" role="status">
        <div className="w-7 h-7 border-2 border-blue-800 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium">{t('common.loading')}</p>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-2xl mx-auto py-20 px-4 text-center">
        <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="display text-2xl font-bold text-blue-950">
          {tr('Position not found', 'Umurimo ntabwo ubonetse')}
        </h2>
        <p className="text-sm text-zinc-600 mt-2 max-w-md mx-auto">
          {error || tr('This job posting may have expired or been removed by the employer.', 'Uyu murimo ushobora kuba warakuweho cyangwa warafunzwe.')}
        </p>
        <Link
          to="/jobs"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-full transition"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('jobDetails.back')}
        </Link>
      </div>
    );
  }

  const customFields = Array.isArray(job.custom_fields)
    ? job.custom_fields
    : typeof job.custom_fields === 'string'
      ? JSON.parse(job.custom_fields || '[]')
      : [];

  const employmentTypeMap = {
    'full-time': 'FULL_TIME',
    'part-time': 'PART_TIME',
    contract: 'CONTRACTOR',
    temporary: 'TEMPORARY',
    internship: 'INTERN',
    volunteer: 'VOLUNTEER',
  };

  const schemaJson = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: `${job.description || ''}\n\n${job.requirements || ''}`,
    identifier: { '@type': 'PropertyValue', name: job.company_name, value: String(job.id) },
    datePosted: job.created_at,
    validThrough: job.deadline ? `${job.deadline}T23:59:59+02:00` : undefined,
    employmentType: employmentTypeMap[job.job_type?.toLowerCase()] || 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company_name,
      sameAs: job.website || undefined,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location || 'Kigali',
        addressRegion: 'Kigali',
        addressCountry: 'RW',
      },
    },
  };

  const canApply = !hasApplied && !job.is_expired && job.status === 'active';

  return (
    <div className="min-h-screen bg-[#faf9f6] py-6 sm:py-10 pb-28 md:pb-12 text-zinc-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJson) }} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Top Breadcrumb & Actions */}
        <div className="flex items-center justify-between gap-2 mb-5">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-900 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('jobDetails.back')}</span>
          </Link>

          <div className="flex items-center gap-2">
            {!hasReported ? (
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                aria-label={t('jobDetails.reportJob')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border rule bg-white hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-zinc-700 transition"
              >
                <Flag className="w-3.5 h-3.5 text-zinc-500" />
                <span>{t('jobDetails.reportJob')}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-900">
                <Check className="w-3.5 h-3.5 text-blue-700" />
                <span>{tr('Reported', 'Raporo yatanzwe')}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleShare}
              aria-label={tr('Share this job', 'Sangiza uyu murimo')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border rule bg-white hover:border-blue-600 text-xs font-semibold text-zinc-700 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-blue-700" />
                  <span className="text-blue-800">{tr('Link copied!', 'Byakoporowe!')}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-zinc-500" />
                  <span>{tr('Share', 'Sangiza')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {roleNotice && (
          <div role="alert" className="mb-4 p-3.5 rounded-2xl border border-orange-200 bg-orange-50 text-orange-950 text-xs sm:text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <span>{roleNotice}</span>
          </div>
        )}

        <article className="bg-white rounded-3xl border rule shadow-xs overflow-hidden">
          <div className="p-5 sm:p-8 border-b rule bg-[#fcfbf8]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  {job.logo_url ? (
                    <img
                      src={job.logo_url}
                      alt={job.company_name}
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-12 rounded-xl object-contain border rule bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-blue-900 text-white display font-bold text-xl grid place-items-center shrink-0">
                      {job.company_name ? job.company_name[0] : 'A'}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-700">
                    <span className="font-bold text-blue-950 text-sm">{job.company_name}</span>
                    {job.is_verified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        <BadgeCheck className="w-3.5 h-3.5 text-blue-600" />
                        <span>{tr('Verified', 'Wemewe')}</span>
                      </span>
                    )}
                  </div>
                </div>

                <h1 className="display text-2xl sm:text-4xl font-bold tracking-tight text-blue-950 leading-tight">
                  {job.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs sm:text-sm text-zinc-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-zinc-500" />
                    {job.location}
                  </span>
                  <span className="font-semibold text-blue-900">
                    {formatJobType(job.job_type, language)}
                  </span>
                  {job.category && <span className="text-zinc-600">{job.category}</span>}
                  {job.created_at && (
                    <span className="inline-flex items-center gap-1 text-zinc-500">
                      <Clock className="w-3.5 h-3.5" />
                      {formatRelativeTime(job.created_at, language)}
                    </span>
                  )}
                </div>
              </div>

              <div className="hidden sm:block shrink-0">
                {hasApplied ? (
                  <div className="space-y-1.5 text-right">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 text-white font-semibold text-xs rounded-full">
                      <CheckCircle2 className="w-4 h-4 text-orange-400" />
                      <span>{t('jobDetails.alreadyApplied')}</span>
                    </div>
                    <Link to="/applications" className="block text-xs text-blue-800 hover:underline font-medium">
                      {t('jobDetails.viewApplicationStatus')}
                    </Link>
                  </div>
                ) : !canApply ? (
                  <span className="inline-flex items-center px-4 py-2.5 rounded-full bg-zinc-100 text-zinc-700 text-xs font-semibold">
                    {tr('Applications closed', 'Gusaba byarafunzwe')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyClick}
                    className="px-7 py-3 bg-blue-800 hover:bg-blue-900 text-white font-semibold text-sm rounded-full transition shadow-xs"
                  >
                    {t('jobDetails.applyButton')}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t rule text-xs">
              <div className="p-3 rounded-xl bg-white border rule">
                <span className="text-zinc-600 block text-[11px] mb-1">{t('jobDetails.salary')}</span>
                <span className="font-semibold text-blue-950 text-sm">
                  {formatSalary(job.salary_range) || t('jobDetails.salaryNotSpecified')}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border rule">
                <span className="text-zinc-600 block text-[11px] mb-1">{t('jobDetails.jobType')}</span>
                <span className="font-semibold text-blue-950 text-sm">
                  {formatJobType(job.job_type, language)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border rule">
                <span className="text-zinc-600 block text-[11px] mb-1">{tr('Posted', 'Byashyizweho')}</span>
                <span className="font-semibold text-blue-950 text-sm">
                  {job.created_at ? formatRelativeTime(job.created_at, language) : '—'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border rule">
                <span className="text-zinc-600 block text-[11px] mb-1">{t('jobDetails.deadline')}</span>
                <span className="font-semibold text-blue-950 text-sm">
                  {job.deadline ? formatYmd(job.deadline) : t('jobDetails.deadlineNotSpecified')}
                </span>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8 space-y-7 text-sm">
            {job.working_conditions && (
              <section className="space-y-2">
                <h2 className="text-sm font-bold text-blue-950">{t('jobDetails.workingConditions')}</h2>
                <div className="p-4 rounded-2xl bg-[#faf9f6] border rule text-zinc-800 leading-relaxed whitespace-pre-line">
                  {job.working_conditions}
                </div>
              </section>
            )}

            <section className="space-y-2">
              <h2 className="text-sm font-bold text-blue-950">{t('jobDetails.responsibilities')}</h2>
              <div className="text-zinc-700 leading-relaxed whitespace-pre-line">
                {job.responsibilities || job.description}
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold text-blue-950">{t('jobDetails.requirements')}</h2>
              <div className="p-4 rounded-2xl bg-[#faf9f6] border rule text-zinc-800 leading-relaxed whitespace-pre-line">
                {job.requirements}
              </div>
            </section>

            {customFields.length > 0 && (
              <section className="space-y-2.5 pt-4 border-t rule">
                <h2 className="text-sm font-bold text-blue-950">{t('jobDetails.requiredDocuments')}</h2>
                <ul className="space-y-2 text-xs sm:text-sm text-zinc-700">
                  {customFields.map((field, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900">{field.label}</span>
                        {field.required && <span className="ml-1.5 text-zinc-500">({t('common.required')})</span>}
                        {field.description && <p className="text-zinc-600 mt-0.5">{field.description}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="pt-5 border-t rule space-y-2">
              <h2 className="text-sm font-bold text-blue-950">{t('jobDetails.aboutEmployer')}</h2>
              <div className="flex items-center gap-2.5 mt-1">
                {job.logo_url && (
                  <img src={job.logo_url} alt={job.company_name} loading="lazy" decoding="async" className="w-8 h-8 rounded-lg object-contain border rule bg-white p-0.5" />
                )}
                <span className="font-bold text-blue-950 flex items-center gap-1.5">
                  {job.company_name}
                  {job.is_verified && <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" title={tr('Verified Business', 'Ikigo cyemewe')} />}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                {job.employer_description || tr('Registered business on Akazi platform.', 'Ubucuruzi bwiyandikishije kuri Akazi.')}
              </p>
            </section>

            <section className="pt-5 border-t rule">
              {!hasReported ? (
                <div className="rounded-2xl border rule bg-[#faf9f6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-start sm:items-center gap-2.5 text-zinc-700">
                    <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5 sm:mt-0" />
                    <span>{t('jobDetails.reportNotice')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(true)}
                    className="inline-flex items-center gap-1.5 font-semibold text-red-700 hover:underline shrink-0"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{t('jobDetails.reportLink')}</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex items-center gap-2.5 text-xs text-blue-950">
                  <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{tr('You have reported this job listing. Our moderation team is actively reviewing it.', 'Wamaze gutanga raporo kuri iri tangazo. Itsinda riracyarisuzuma.')}</span>
                </div>
              )}
            </section>

            <div className="hidden sm:flex pt-5 border-t rule items-center justify-between gap-4">
              <p className="text-xs text-zinc-600">{!user ? t('jobDetails.signInToApply') : ''}</p>
              {canApply ? (
                <button
                  type="button"
                  onClick={handleApplyClick}
                  className="px-8 py-3 bg-blue-800 hover:bg-blue-900 text-white font-semibold text-sm rounded-full transition"
                >
                  {t('jobDetails.applyButton')}
                </button>
              ) : hasApplied ? (
                <Link to="/applications" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:underline">
                  <span>{t('jobDetails.viewApplicationStatus')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              ) : null}
            </div>
          </div>
        </article>
      </div>

      {/* Sticky mobile action bar above MobileBottomNav */}
      <div className="md:hidden fixed bottom-14 inset-x-0 z-30 bg-[#faf9f6]/95 backdrop-blur border-t rule px-4 py-2.5">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          {hasApplied ? (
            <Link
              to="/applications"
              className="w-full py-2.5 px-4 rounded-full bg-blue-900 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-orange-400" />
              <span>{t('jobDetails.alreadyApplied')}</span>
            </Link>
          ) : !canApply ? (
            <span className="w-full py-2.5 px-4 rounded-full bg-zinc-200 text-zinc-700 text-xs font-semibold text-center">
              {tr('Applications closed', 'Gusaba byarafunzwe')}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleApplyClick}
              className="w-full py-3 px-5 rounded-full bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold transition"
            >
              {t('jobDetails.applyButton')}
            </button>
          )}
        </div>
      </div>

      {applyModalOpen && (
        <ApplyModal
          job={job}
          onClose={() => setApplyModalOpen(false)}
          onSuccess={handleApplySuccess}
        />
      )}

      {reportModalOpen && (
        <ReportJobModal
          job={job}
          onClose={() => setReportModalOpen(false)}
          onReportSuccess={() => {
            setHasReported(true);
            markJobReported(job?.id);
          }}
        />
      )}
    </div>
  );
}
