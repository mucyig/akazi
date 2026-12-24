import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, MapPin, BadgeCheck, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatRelativeTime } from '../utils/time';
import { usePageTitle } from '../hooks/usePageTitle';

export default function HomePage() {
  const { tr, language } = useLanguage();
  usePageTitle(tr('Verified Jobs in Rwanda', 'Akazi kemejwe mu Rwanda'));

  const STEPS = [
    [
      tr('Create a profile', 'Fungura konti yawe'),
      tr('Add your details and CV once in about two minutes.', 'Shyiramo amakuru yawe na CV rimwe mu minota nka ibiri.'),
    ],
    [
      tr('Apply to verified employers', 'Saba akazi ku bakoresha bemewe'),
      tr('Every company is checked by our team before posting.', 'Buri kigo gisuzumwa n’itsinda ryacu mbere yo gushyiraho akazi.'),
    ],
    [
      tr('Talk when approved', 'Vugana umaze kwemerwa'),
      tr('Approved applications open direct chat—no spam.', 'Iyo wemewe, ikiganiro gifunguka ako kanya—nta butumwa bubangamira.'),
    ],
  ];

  const TRENDING = [
    { label: 'Kigali', q: 'Kigali' },
    { label: tr('Remote', 'Kure / Online'), q: 'Remote' },
    { label: tr('Finance', 'Imari'), q: 'Finance' },
    { label: tr('Software & IT', 'Ikoranabuhanga'), q: 'Software' },
  ];

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const fetchHomeData = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const jobsRes = await api.get('/jobs');
      setJobs(jobsRes.jobs || []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHomeData();
  }, [fetchHomeData]);

  const go = (e) => {
    e.preventDefault();
    navigate(`/jobs${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  return (
    <>
      <section className="page pt-8 sm:pt-16 pb-10 sm:pb-12">
        <div className="max-w-2xl">
          <h1 className="display text-3xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.08] text-blue-950">
            {tr('Find work you can trust, from employers who’ve been checked.', 'Shaka akazi wizeye, gatanzwe n’abakoresha bemewe.')}
          </h1>
          <p className="mt-3 sm:mt-4 text-base sm:text-lg text-zinc-600 leading-relaxed">
            {tr('Verified openings across Rwanda. Apply directly and track every response.', 'Imirimo yemejwe mu Rwanda hose. Saba akazi ako kanya kandi ukurikirane igisubizo.')}
          </p>
          <form
            onSubmit={go}
            className="mt-6 flex max-w-xl bg-white border-2 border-blue-900 rounded-full p-1 pl-3.5 sm:pl-5 items-center gap-2 shadow-xs focus-within:ring-4 focus-within:ring-blue-600/10"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 shrink-0" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Job title, company, or Kigali...', 'Umwanya, ikigo, cyangwa Kigali...')}
              aria-label={tr('Search jobs', 'Shakisha imirimo')}
              className="flex-1 min-w-0 py-2 text-sm sm:text-base bg-transparent text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-blue-800 hover:bg-blue-900 text-white font-semibold text-xs sm:text-sm transition shrink-0"
            >
              {tr('Search', 'Shakisha')}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-zinc-600">
            <span className="font-medium text-zinc-500 mr-0.5">{tr('Popular:', 'Ibikunzwe:')}</span>
            {TRENDING.map((item) => (
              <button
                key={item.q}
                type="button"
                onClick={() => navigate(`/jobs?q=${encodeURIComponent(item.q)}`)}
                className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-900 hover:bg-blue-100 transition font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white border-y rule">
        <div className="page py-10 sm:py-14">
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="display text-2xl sm:text-3xl font-bold text-blue-950">
              {tr('Latest openings', 'Imyanya mishya')}
            </h2>
            <Link
              to="/jobs"
              className="text-sm font-semibold text-blue-800 inline-flex items-center gap-1 hover:underline shrink-0"
            >
              {tr('All jobs', 'Imirimo yose')} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="border-t rule divide-y divide-[#e4e1d8]" aria-busy="true">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 animate-pulse">
                  <div className="h-4 bg-zinc-200 rounded w-2/3 sm:w-1/3" />
                  <div className="h-3.5 bg-zinc-100 rounded w-1/2 sm:w-44" />
                  <div className="h-3 bg-zinc-100 rounded w-1/3 sm:w-28 sm:ml-auto" />
                </div>
              ))}
            </div>
          ) : failed ? (
            <div className="py-8 text-center border rule rounded-2xl bg-[#faf9f6] px-4">
              <p className="text-sm text-zinc-700">
                {tr('Could not load openings. Check your connection and try again.', 'Ntitwabashije kubona imyanya. Reba murandasi maze wongere ugerageze.')}
              </p>
              <button
                type="button"
                onClick={fetchHomeData}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-800 text-white text-xs font-semibold hover:bg-blue-900 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {tr('Try again', 'Ongera ugerageze')}
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <p className="text-zinc-600 text-sm py-4">
              {tr('No openings yet. Check back soon.', 'Nta myanya ihari ubu. Ongera urebe vuba.')}
            </p>
          ) : (
            <ul className="border-t rule">
              {jobs.slice(0, 6).map((j) => (
                <li key={j.id} className="border-b rule">
                  <Link
                    to={`/jobs/${j.id}`}
                    className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6 py-4 group"
                  >
                    <span className="flex-1 font-bold text-zinc-950 group-hover:text-blue-800">
                      {j.title}
                    </span>
                    <span className="text-sm text-zinc-600 sm:w-56 truncate inline-flex items-center gap-1.5">
                      <span className="truncate">{j.company_name}</span>
                      {j.is_verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0 inline" title={tr('Verified Business', 'Ikigo cyemewe')} />
                      )}
                    </span>
                    <span className="text-sm text-zinc-500 inline-flex items-center gap-1 sm:w-44 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {j.location}
                    </span>
                    {j.created_at && (
                      <span className="text-xs text-zinc-500 sm:w-28 text-left sm:text-right shrink-0">
                        {formatRelativeTime(j.created_at, language)}
                      </span>
                    )}
                    <ArrowRight className="hidden sm:block w-4 h-4 text-zinc-400 group-hover:text-blue-800 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="page py-12 sm:py-16">
        <h2 className="display text-2xl sm:text-3xl font-bold text-blue-950">
          {tr('How Akazi works', 'Uko Akazi gakora')}
        </h2>
        <ol className="mt-6 grid md:grid-cols-3 gap-6 sm:gap-10">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="border-t-2 border-orange-500/80 pt-4">
              <span className="text-xs font-bold text-orange-600">
                {tr(`Step ${i + 1}`, `Intambwe ya ${i + 1}`)}
              </span>
              <h3 className="mt-1.5 text-lg font-bold text-blue-950">{t}</h3>
              <p className="mt-1.5 text-sm sm:text-base text-zinc-600 leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {!user && (
        <section className="page">
          <div className="rounded-3xl bg-blue-900 text-white p-7 sm:p-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <h2 className="display text-2xl sm:text-3xl font-bold max-w-md">
              {tr('Hiring? Meet candidates who are ready to start.', 'Urashaka abakozi? Menya abakandida biteguye gutangira.')}
            </h2>
            <Link
              to="/register?role=hire"
              className="self-start px-6 py-3 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition"
            >
              {tr('Start hiring', 'Tangira gushaka abakozi')}
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
