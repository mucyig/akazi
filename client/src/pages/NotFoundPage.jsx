import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  const { tr } = useLanguage();
  usePageTitle(tr('Page not found', 'Urupapuro ntirubonetse'));

  return (
    <main className="min-h-screen flex flex-col justify-between bg-blue-950 text-[#faf9f6] px-5 py-8 sm:px-10">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-baseline gap-0.5" aria-label="Akazi home">
          <span className="display text-2xl sm:text-3xl font-bold text-white">akazi</span>
          <span className="w-2 h-2 rounded-full bg-orange-500" />
        </Link>
        <span className="text-xs font-semibold text-blue-200">404</span>
      </header>

      <section className="max-w-2xl w-full mx-auto my-12">
        <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-400/30 text-orange-400 grid place-items-center mb-6">
          <Compass className="w-6 h-6" />
        </div>
        <h1 className="display text-4xl sm:text-6xl font-bold leading-tight text-white">
          {tr('This page is not here.', 'Iki gice ntikibonetse.')}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-blue-200 leading-relaxed max-w-lg">
          {tr(
            'The link may have expired or moved. You can head back home or browse open jobs across Rwanda.',
            'Umurongo wakoresheje ushobora kuba warahinduwe cyangwa utakibaho. Subira ahabanza cyangwa urebe imirimo ifunguye mu Rwanda.'
          )}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
          <Link
            to="/jobs"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm transition"
          >
            <span>{tr('Browse open jobs', 'Reba imirimo ifunguye')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-blue-800 hover:border-blue-600 text-blue-100 font-semibold text-sm transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{tr('Back to home', 'Subira ahabanza')}</span>
          </Link>
        </div>
      </section>

      <footer className="max-w-4xl w-full mx-auto pt-6 border-t border-blue-900 flex items-center justify-between text-xs text-blue-300">
        <span>Akazi · Kigali, Rwanda</span>
        <Link to="/jobs" className="hover:text-white underline underline-offset-4">
          {tr('Open positions', 'Imyanya ifunguye')}
        </Link>
      </footer>
    </main>
  );
}
