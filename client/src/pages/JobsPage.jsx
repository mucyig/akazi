import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ChevronDown, BadgeCheck, ArrowRight, X, Flag, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { formatRelativeTime } from '../utils/time';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatSalary, formatJobType } from '../utils/format';
import ReportJobModal from '../components/ReportJobModal';
import { getReportedJobIds, markJobReported } from '../utils/reportedJobs';

const GENERAL_RWANDA_JOB_TERMS = [
  'akazi mu rwanda', 'job in rwanda', 'jobs in rwanda',
  'imirimo mu rwanda', 'work in rwanda', 'imirimo',
  'akazi', 'jobs', 'job', 'mu rwanda', 'in rwanda', 'rwanda', 'kazi', 'umurimo'
];

function cleanSearchQuery(raw) {
  let cleaned = (raw || '').toLowerCase().trim();
  for (const phrase of GENERAL_RWANDA_JOB_TERMS) {
    cleaned = cleaned.replace(new RegExp(`\\b${phrase}\\b`, 'gi'), ' ').replace(/\s+/g, ' ').trim();
  }
  return cleaned;
}

const PAGE_SIZE = 15;

export default function JobsPage() {
  const { tr, language } = useLanguage();
  usePageTitle(tr('Browse Jobs', 'Reba Imirimo'));
  const [params] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState(params.get('q') || '');
  const [loc, setLoc] = useState('all');
  const [collapsedKeys, setCollapsedKeys] = useState(() => new Set());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [reportingJob, setReportingJob] = useState(null);
  const [reportedJobIds, setReportedJobIds] = useState(() => new Set(getReportedJobIds()));
  const [qrNoticeDismissed, setQrNoticeDismissed] = useState(false);
  const qrNotice = !qrNoticeDismissed ? params.get('qr') : null;

  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.jobId) setReportedJobIds((prev) => new Set([...prev, Number(e.detail.jobId)]));
    };
    window.addEventListener('akazi_job_reported', handler);
    return () => window.removeEventListener('akazi_job_reported', handler);
  }, []);

  const loadJobs = useCallback(() => {
    setLoading(true);
    setFailed(false);
    api.get('/jobs')
      .then((d) => setJobs(d.jobs || []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const locations = useMemo(() => {
    const s = new Set();
    jobs.forEach((j) => (j.location || '').split(',').forEach((p) => p.trim().length > 2 && s.add(p.trim())));
    return [...s].sort();
  }, [jobs]);

  const groups = useMemo(() => {
    const rawTerm = q.toLowerCase().trim();
    const specificKeyword = cleanSearchQuery(rawTerm);
    const isGeneralRwandaSearch = rawTerm.length > 0 && specificKeyword.length === 0;

    const g = {};
    const filtered = jobs.filter((j) => {
      const where = loc === 'all' || (j.location || '').toLowerCase().includes(loc.toLowerCase());
      if (!where) return false;
      if (!rawTerm || isGeneralRwandaSearch) return true;

      const searchTarget = specificKeyword || rawTerm;
      const terms = searchTarget.split(/\s+/).filter(Boolean);
      return terms.some((t) =>
        [j.title, j.company_name, j.description, j.responsibilities, j.category, j.location, j.job_type]
          .some((f) => (f || '').toLowerCase().includes(t))
      );
    });

    const scored = filtered.map((j) => {
      let score = 0;
      const target = specificKeyword || rawTerm;
      if (target) {
        const titleLower = (j.title || '').toLowerCase();
        const companyLower = (j.company_name || '').toLowerCase();
        if (titleLower.includes(target)) score += 100;
        else if (titleLower.split(/\s+/).some((w) => target.includes(w))) score += 50;
        if (companyLower.includes(target)) score += 40;
      }
      return { job: j, score };
    });

    scored.sort((a, b) => b.score - a.score);

    scored.forEach(({ job: j }) => {
      const k = String(j.employer_id ?? j.company_name ?? 'x');
      (g[k] ||= {
        key: k,
        name: j.company_name || tr('Employer', 'Umukoresha'),
        logo_url: j.logo_url || null,
        place: j.employer_location || j.location,
        industry: j.industry,
        is_verified: !!j.is_verified,
        positions: [],
      }).positions.push(j);
    });
    return Object.values(g);
  }, [jobs, q, loc, tr]);

  const total = groups.reduce((n, g) => n + g.positions.length, 0);
  const searching = Boolean(q.trim() || loc !== 'all');
  const toggle = (k) =>
    setCollapsedKeys((c) => {
      const n = new Set(c);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });

  const QUICK_SEARCHES = [
    { label: 'Kigali', val: 'Kigali' },
    { label: tr('Remote', 'Kure / Online'), val: 'Remote' },
    { label: tr('Full-time', 'Igihe cyose'), val: 'Full-time' },
    { label: tr('Finance', 'Imari'), val: 'Finance' },
  ];

  const visibleGroups = groups.slice(0, visibleCount);
  const hasMore = groups.length > visibleCount;

  return (
    <div className="page py-8 sm:py-12">
      {qrNotice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs text-orange-950">
          <span>
            {qrNotice === 'unavailable'
              ? tr('This job QR link is no longer active. Browse other open positions below.', 'Iyi kode ya QR ntigikora. Reba indi myanya ifunguye hasi.')
              : tr('That QR code link was refreshed or invalid. Browse open positions below.', 'Iyo kode ya QR yahinduwe cyangwa ntikora. Reba imyanya ifunguye hasi.')}
          </span>
          <button type="button" onClick={() => setQrNoticeDismissed(true)} aria-label={tr('Dismiss', 'Funga')} className="p-1 rounded-full hover:bg-orange-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <h1 className="display text-3xl sm:text-4xl font-bold text-blue-950">
        {tr('Open positions', 'Imyanya ifunguye')}
      </h1>

      {/* Compact sticky search on mobile; full filter bar sticky on sm+ */}
      <div className="mt-4 sm:mt-6 flex flex-col gap-2.5 sm:sticky sm:top-16 z-20 sm:py-3 bg-[#faf9f6]">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <label className="flex-1 flex items-center gap-2 bg-white border rule rounded-full px-4 focus-within:border-blue-700 shadow-xs">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setVisibleCount(PAGE_SIZE); }}
              placeholder={tr('Search job title or company...', 'Shakisha umwanya cyangwa ikigo...')}
              className="flex-1 min-w-0 py-2.5 sm:py-3 text-sm bg-transparent focus:outline-none"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} aria-label={tr('Clear search', 'Siba ibyashakishijwe')}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            )}
          </label>
          <label className="flex items-center gap-2 bg-white border rule rounded-full px-4 sm:w-56 shadow-xs">
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
            <select
              value={loc}
              onChange={(e) => { setLoc(e.target.value); setVisibleCount(PAGE_SIZE); }}
              className="flex-1 py-2.5 sm:py-3 text-sm bg-transparent focus:outline-none"
              aria-label={tr('Location', 'Aho biherereye')}
            >
              <option value="all">{tr('Anywhere in Rwanda', 'Hose mu Rwanda')}</option>
              {locations.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="text-zinc-500 font-medium shrink-0">{tr('Quick:', 'Byihuse:')}</span>
          {QUICK_SEARCHES.map((chip) => {
            const active = q.toLowerCase() === chip.val.toLowerCase();
            return (
              <button
                key={chip.val}
                type="button"
                onClick={() => { setQ(active ? '' : chip.val); setVisibleCount(PAGE_SIZE); }}
                className={`px-3 py-1 rounded-full border transition font-medium shrink-0 ${
                  active
                    ? 'bg-blue-900 text-white border-blue-900 shadow-xs'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-blue-700 hover:text-blue-900'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-2 text-sm text-zinc-600" aria-live="polite">
        {loading
          ? tr('Finding open positions…', 'Turimo gushaka imirimo…')
          : tr(
              `${total} position${total === 1 ? '' : 's'} at ${groups.length} verified employer${groups.length === 1 ? '' : 's'}`,
              `Imyanya ${total} ku bakoresha bemewe ${groups.length}`
            )}
      </p>

      {loading && (
        <div className="mt-4 space-y-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border rule rounded-2xl p-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-zinc-200 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-zinc-200 rounded w-1/3" />
                  <div className="h-3 bg-zinc-100 rounded w-1/2" />
                </div>
                <div className="w-16 h-6 bg-zinc-100 rounded-full shrink-0" />
              </div>
            </div>
          ))}
        </div>
      )}

      {failed && (
        <div className="mt-6 p-5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>{tr('We couldn’t load jobs. Check your connection and refresh.', 'Ntitwabashije gutanga imirimo. Reba murandasi maze usubiremo.')}</span>
          <button
            type="button"
            onClick={loadJobs}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {tr('Retry', 'Ongera ugerageze')}
          </button>
        </div>
      )}

      {!loading && !failed && groups.length === 0 && (
        <div className="mt-8 py-12 text-center border rule rounded-2xl bg-white px-4">
          <p className="font-bold text-zinc-900">{tr('No positions match your search', 'Nta myanya ihuye n’ibyo washatse')}</p>
          <button
            type="button"
            onClick={() => { setQ(''); setLoc('all'); }}
            className="mt-3 text-sm font-semibold text-blue-800 hover:underline"
          >
            {tr('Clear filters', 'Siba ayo wahisemo')}
          </button>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {visibleGroups.map((g) => {
          const open = searching || !collapsedKeys.has(g.key);
          return (
            <section key={g.key} className="bg-white border rule rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => toggle(g.key)}
                aria-expanded={open}
                disabled={searching}
                className="w-full flex items-center gap-3 sm:gap-4 p-4 sm:p-5 text-left hover:bg-blue-50/40 disabled:hover:bg-transparent"
              >
                {g.logo_url ? (
                  <img
                    src={g.logo_url}
                    alt={g.name}
                    loading="lazy"
                    decoding="async"
                    className="w-11 h-11 rounded-xl object-contain border border-zinc-200 bg-white p-1 shrink-0"
                  />
                ) : (
                  <span className="w-11 h-11 rounded-xl bg-blue-900 text-white display text-lg font-bold grid place-items-center shrink-0">
                    {g.name[0]}
                  </span>
                )}
                <span className="flex-1 min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2">
                    <span className="font-bold text-zinc-950 truncate">{g.name}</span>
                    {g.is_verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800">
                        <BadgeCheck className="w-4 h-4 text-blue-600" />
                        {tr('Verified', 'Wemewe')}
                      </span>
                    )}
                  </span>
                  <span className="block text-xs sm:text-sm text-zinc-500 truncate">
                    {[g.place, g.industry].filter(Boolean).join(', ')}
                  </span>
                </span>
                <span className="text-xs sm:text-sm font-semibold text-blue-900 bg-blue-50 rounded-full px-3 py-1 shrink-0">
                  {g.positions.length} {tr('open', 'ifunguye')}
                </span>
                {!searching && (
                  <ChevronDown className={`w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 transition shrink-0 ${open ? 'rotate-180' : ''}`} />
                )}
              </button>
              {open && (
                <ul className="border-t rule">
                  {g.positions.map((j) => (
                    <li key={j.id} className="border-b rule last:border-0">
                      <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-blue-50/40 group">
                        <Link to={`/jobs/${j.id}`} className="flex-1 min-w-0">
                          <span className="block font-semibold text-zinc-950 group-hover:text-blue-800">
                            {j.title}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-600">
                            {j.location && <span>{j.location}</span>}
                            {j.job_type && <span className="font-medium text-blue-900">{formatJobType(j.job_type, language)}</span>}
                            {j.salary_range && <span>{formatSalary(j.salary_range)}</span>}
                            {j.created_at && <span className="text-zinc-500">{formatRelativeTime(j.created_at, language)}</span>}
                          </span>
                        </Link>
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          {!reportedJobIds.has(Number(j.id)) && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setReportingJob(j); }}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition"
                              title={tr('Report this job', 'Tanga raporo')}
                              aria-label={tr('Report this job', 'Tanga raporo')}
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <Link
                            to={`/jobs/${j.id}`}
                            className="text-xs sm:text-sm font-semibold text-blue-800 inline-flex items-center gap-1"
                          >
                            {tr('View', 'Reba')} <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {hasMore && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="px-6 py-2.5 rounded-full border rule bg-white hover:border-blue-700 text-sm font-semibold text-blue-900 transition"
          >
            {tr(`Show more employers (${groups.length - visibleCount} remaining)`, `Erekana abandi bakoresha (${groups.length - visibleCount} basigaye)`)}
          </button>
        </div>
      )}

      {reportingJob && (
        <ReportJobModal
          job={reportingJob}
          onClose={() => setReportingJob(null)}
          onReportSuccess={() => {
            if (reportingJob) {
              markJobReported(reportingJob.id);
              setReportedJobIds((prev) => new Set([...prev, Number(reportingJob.id)]));
            }
          }}
        />
      )}
    </div>
  );
}
