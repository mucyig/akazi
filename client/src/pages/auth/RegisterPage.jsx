import { ageOnToday, todayKigali } from '../../utils/time';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Briefcase, Building2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePageTitle } from '../../hooks/usePageTitle';
import AuthBackdrop from '../../components/AuthBackdrop';

const EDU = ['Primary', 'Secondary (O-Level)', 'A-Level / TVET', "Bachelor's degree", "Master's or higher"];
const GENDER = ['Male', 'Female', 'Other / Prefer not to say'];
const INDUSTRY = ['Technology', 'Hospitality & Tourism', 'Health', 'Education', 'Agriculture', 'Finance', 'Construction', 'Logistics', 'Retail', 'Other'];

const isAtLeast18 = (birthDate) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate || '')) return false;
  const [year, month, day] = birthDate.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return false;
  return ageOnToday(birthDate) >= 18;
};

const getMaxBirthDate = () => {
  const [y, m, d] = todayKigali().split('-');
  return `${Number(y) - 18}-${m}-${d}`;
};

const OPT_RW = {
  'Male': 'Gabo', 'Female': 'Gore', 'Other / Prefer not to say': 'Ibindi / Sinshaka kubivuga',
  'Primary': 'Amashuri abanza', 'Secondary (O-Level)': 'Ayisumbuye (O-Level)', 'A-Level / TVET': 'A-Level / Imyuga (TVET)', "Bachelor's degree": 'Impamyabumenyi ya Kaminuza', "Master's or higher": 'Icyiciro cya gatatu cyangwa hejuru',
  'Technology': 'Ikoranabuhanga', 'Hospitality & Tourism': 'Amahoteli n’ubukerarugendo', 'Health': 'Ubuzima', 'Education': 'Uburezi', 'Agriculture': 'Ubuhinzi n’ubworozi', 'Finance': 'Imari', 'Construction': 'Ubwubatsi', 'Logistics': 'Ubwikorezi', 'Retail': 'Ubucuruzi', 'Other': 'Ibindi',
};

const validateFullName = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Please enter your full name.';
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return 'Please enter at least two names (e.g. first and last name).';
  if (parts.some((p) => p.length < 2)) return 'Each name must be at least 2 characters long.';
  if (!/^[a-zA-Z\u00C0-\u024F\s'-]+$/.test(s)) return 'Names can only contain letters, hyphens, and apostrophes.';
  return true;
};

const validatePhoneRw = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Please enter your phone number.';
  const digits = s.replace(/\D/g, '');
  let local = digits;
  if (digits.startsWith('2507') && digits.length === 12) local = '0' + digits.slice(3);
  else if (digits.startsWith('7') && digits.length === 9) local = '0' + digits;
  if (local.length < 10) return 'Phone number cannot be fewer than 10 digits.';
  if (local.length > 10) return 'Phone number cannot exceed 10 digits.';
  if (!/^07[2389]\d{7}$/.test(local)) return 'Rwandan phone numbers must start with 07 (e.g. 078XXXXXXX).';
  return true;
};

const RW = {
  'e.g. Sarah Uwase': 'urugero: Sarah Uwase', 'you@example.com': 'wowe@urugero.com', '078XXXXXXX': '078XXXXXXX',
  'e.g. Kigali, Gasabo': 'urugero: Kigali, Gasabo', 'e.g. Apex Technologies Ltd': 'urugero: Apex Technologies Ltd',
  'e.g. Nyarugenge, Kigali': 'urugero: Nyarugenge, Kigali', 'e.g. Jean Claude Mugabo': 'urugero: Jean Claude Mugabo',
  'hr@company.rw': 'abakozi@ikigo.rw', 'A short description…': 'Ubusobanuro bugufi…',
  'We verify every employer before they can post jobs.': 'Dusuzuma buri mukoresha mbere y’uko ashyiraho akazi.',
  'Click to choose a file': 'Kanda uhitemo dosiye', 'max 10 MB': 'ntarengwa 10 MB', 'File is larger than 10 MB.': 'Dosiye irengeje 10 MB.',
  'Please answer this question to continue.': 'Subiza iki kibazo kugira ngo ukomeze.', 'Enter a valid email address.': 'Andika imeri yemewe.',
  'Terms of Use': 'Amategeko yo gukoresha', 'Privacy Policy': 'Politiki y’ibanga', 'Please accept the Terms and Conditions.': 'Emera amategeko n’amabwiriza.',
  'You must be at least 18 years old to create an account.': 'Ugomba kuba ufite nibura imyaka 18 kugira ngo ufungure konti.',
  'Something went wrong. Please try again.': 'Hari ikitagenze neza. Ongera ugerageze.', 'Step': 'Intambwe',
  'What brings you to Akazi?': 'Ni iki kikuzanye kuri Akazi?', 'I’m looking for work': 'Ndashaka akazi',
  'Find jobs and apply in minutes': 'Shaka imirimo usabe mu minota mike', 'I’m hiring': 'Ndashaka abakozi',
  'Post jobs and meet verified candidates': 'Shyiraho imirimo ubone abakandida bemewe',
  'Good work is easier to find when both sides are verified.': 'Akazi karoroha kuboneka iyo impande zombi zemewe.',
  'Every employer is checked by our team. Every message starts with a real approval. Join in under two minutes.': 'Buri mukoresha asuzumwa n’itsinda ryacu. Buri kiganiro gitangira ku kwemererwa nyako. Iyandikishe mu minota itarenze ibiri.',
  'Verified employers only': 'Abakoresha bemewe gusa', 'Chat opens when you are approved': 'Ikiganiro gifungurwa umaze kwemerwa',
  'Available in English and Kinyarwanda': 'Biboneka mu Cyongereza no mu Kinyarwanda',
  'Our team will review your documents before you can post jobs. You’ll be notified.': 'Itsinda ryacu rizasuzuma inyandiko zawe mbere y’uko ushyiraho akazi. Uzabimenyeshwa.',
  'Your profile is ready. You can start applying right away.': 'Konti yawe yiteguye. Ushobora gutangira gusaba akazi ako kanya.',
  'I agree to the Akazi Terms and Conditions and confirm my details are accurate.': 'Nemeye amategeko n’amabwiriza ya Akazi kandi nemeza ko amakuru yanjye ari ukuri.',
  'Create my account': 'Fungura konti', 'Back': 'Subira inyuma', 'Next': 'Komeza', 'Sign in': 'Injira', 'Already have an account?': 'Usanzwe ufite konti?',
  'Almost done': 'Turarangiza',
  'Please enter your full name.': 'Nyamuneka andika amazina yawe yose.',
  'Please enter at least two names (e.g. first and last name).': 'Nyamuneka andika nibura amazina abiri (urugero: izina ry’umuryango n’irindi).',
  'Each name must be at least 2 characters long.': 'Buri zina rigomba kuba rigizwe nibura n’inyuguti 2.',
  'Names can only contain letters, hyphens, and apostrophes.': 'Amazina agomba kuba agizwe n’inyuguti gusa.',
  'Please enter your phone number.': 'Nyamuneka andika numero ya telefoni yawe.',
  'Phone number cannot be fewer than 10 digits.': 'Nimero ya telefoni ntigomba kujya munsi y’imibare 10.',
  'Phone number cannot exceed 10 digits.': 'Nimero ya telefoni ntigomba kurenza imibare 10.',
  'Rwandan phone numbers must start with 07 (e.g. 078XXXXXXX).': 'Nimero ya telefoni igomba gutangira na 07 (urugero 078XXXXXXX).',
  'Please enter a valid location (at least 3 characters).': 'Nyamuneka andika aho utuye neza (nibura inyuguti 3).',
  'Company name must be at least 2 characters.': 'Izina ry’ikigo rigomba kuba rigizwe nibura n’inyuguti 2.',
  'Please provide a description of at least 10 characters.': 'Nyamuneka tanga ubusobanuro bufite nibura inyuguti 10.',
  'Use at least 8 characters with letters and numbers.': 'Koresha nibura inyuguti 8 zikubiyemo inyuguti n’imibare.',
  '8+ characters, letters and numbers': 'Nibura inyuguti 8 n’imibare',
};

const SEEKER_GROUPS = [
  {
    title: { en: 'Your contact details', rw: 'Amakuru yo kukugeraho' },
    fields: [
      { key: 'name', label: { en: 'Full name', rw: 'Amazina yombi' }, type: 'text', ph: 'e.g. Sarah Uwase', req: true, check: validateFullName },
      { key: 'email', label: { en: 'Email address', rw: 'Imeri yawe' }, type: 'email', ph: 'you@example.com', req: true },
      { key: 'phone', label: { en: 'Phone number', rw: 'Nimero ya telefoni' }, type: 'tel', ph: '078XXXXXXX', req: true, check: validatePhoneRw },
    ],
  },
  {
    title: { en: 'About you', rw: 'Ibyawe bwite' },
    fields: [
      { key: 'gender', label: { en: 'Gender', rw: 'Igitsina' }, type: 'choice', options: GENDER, req: true },
      { key: 'date_of_birth', label: { en: 'Date of birth', rw: 'Itariki y’amavuko' }, type: 'date', req: true },
      { key: 'location', label: { en: 'Where do you live?', rw: 'Utuye he?' }, type: 'text', ph: 'e.g. Kigali, Gasabo', req: true, check: (v) => String(v || '').trim().length >= 3 || 'Please enter a valid location (at least 3 characters).' },
      { key: 'education_level', label: { en: 'Highest education level', rw: 'Amashuri wize cyane' }, type: 'choice', options: EDU, req: true },
    ],
  },
  {
    title: { en: 'CV & password', rw: 'CV n’ijambo ry’ibanga' },
    fields: [
      { key: 'resume', label: { en: 'Upload your CV (optional)', rw: 'Shyiramo CV yawe (si itegeko)' }, type: 'file', accept: '.pdf,.docx' },
      { key: 'password', label: { en: 'Create a password', rw: 'Hitamo ijambo ry’ibanga' }, type: 'password', ph: '8+ characters, letters and numbers', req: true, check: (v) => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)) || 'Use at least 8 characters with letters and numbers.' },
    ],
  },
];

const EMPLOYER_GROUPS = [
  {
    title: { en: 'Company details', rw: 'Amakuru y’ikigo' },
    fields: [
      { key: 'company_name', label: { en: 'Company name', rw: 'Izina ry’ikigo' }, type: 'text', ph: 'e.g. Apex Technologies Ltd', req: true, check: (v) => String(v || '').trim().length >= 2 || 'Company name must be at least 2 characters.' },
      { key: 'industry', label: { en: 'Industry', rw: 'Ishami mukoramo' }, type: 'choice', options: INDUSTRY, req: true },
      { key: 'location', label: { en: 'Company location', rw: 'Aho ikigo giherereye' }, type: 'text', ph: 'e.g. Nyarugenge, Kigali', req: true, check: (v) => String(v || '').trim().length >= 3 || 'Please enter a valid location (at least 3 characters).' },
      { key: 'description', label: { en: 'What does your company do?', rw: 'Ikigo cyanyu gikora iki?' }, type: 'textarea', ph: 'A short description…', req: true, check: (v) => String(v || '').trim().length >= 10 || 'Please provide a description of at least 10 characters.' },
    ],
  },
  {
    title: { en: 'Contact person', rw: 'Uhagarariye ikigo' },
    fields: [
      { key: 'contact_person', label: { en: 'Contact person name', rw: 'Amazina y’uhagarariye ikigo' }, type: 'text', ph: 'e.g. Jean Claude Mugabo', req: true, check: validateFullName },
      { key: 'date_of_birth', label: { en: 'Date of birth', rw: 'Itariki y’amavuko' }, type: 'date', req: true },
      { key: 'phone', label: { en: 'Company phone number', rw: 'Telefoni y’ikigo' }, type: 'tel', ph: '078XXXXXXX', req: true, check: validatePhoneRw },
      { key: 'email', label: { en: 'Business email', rw: 'Imeri y’ikigo' }, type: 'email', ph: 'hr@company.rw', req: true },
    ],
  },
  {
    title: { en: 'Verification & password', rw: 'Iyemeza n’ijambo ry’ibanga' },
    fields: [
      { key: 'website', label: { en: 'Website (optional)', rw: 'Urubuga (si itegeko)' }, type: 'url', ph: 'https://' },
      { key: 'registration_doc', label: { en: 'Business registration document', rw: 'Icyemezo cy’iyandikisha ry’ikigo' }, type: 'file', accept: '.pdf,.jpg,.jpeg,.png', req: true, hint: 'We verify every employer before they can post jobs.' },
      { key: 'password', label: { en: 'Create a password', rw: 'Hitamo ijambo ry’ibanga' }, type: 'password', ph: '8+ characters, letters and numbers', req: true, check: (v) => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)) || 'Use at least 8 characters with letters and numbers.' },
    ],
  },
];

export default function RegisterPage() {
  const { registerEmployee, registerEmployer } = useAuth();
  const { language } = useLanguage();
  usePageTitle(language === 'rw' ? 'Fungura Konti' : 'Create an Account');
  const L = language === 'rw' ? 'rw' : 'en';
  const x = (e) => (L === 'rw' && RW[e]) || e;
  const opt = (o) => (L === 'rw' && OPT_RW[o]) || o;

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initial = params.get('role') === 'hire' ? 'employer' : params.get('role') === 'work' ? 'employee' : null;

  const [role, setRole] = useState(initial);
  const [step, setStep] = useState(0);
  const [data, setData] = useState({});
  const [files, setFiles] = useState({});
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const groups = role === 'employer' ? EMPLOYER_GROUPS : SEEKER_GROUPS;
  const total = groups.length + 1;
  const isFinal = role && step === groups.length;
  const curGroup = role && !isFinal ? groups[step] : null;

  const validateGroup = () => {
    if (!curGroup) return true;
    for (const f of curGroup.fields) {
      const empty = f.type === 'file' ? !files[f.key] : !String(data[f.key] || '').trim();
      if (f.req && empty) {
        setError(`${f.label[L]}: ${x('Please answer this question to continue.')}`);
        return false;
      }
      if (!empty && f.check) {
        const r = f.check(String(data[f.key]));
        if (r !== true) { setError(x(r)); return false; }
      }
      if (f.type === 'email' && !empty && !/^\S+@\S+\.\S+$/.test(data[f.key])) {
        setError(x('Enter a valid email address.'));
        return false;
      }
      if (f.key === 'date_of_birth' && !isAtLeast18(data[f.key])) {
        setError(x('You must be at least 18 years old to create an account.'));
        return false;
      }
    }
    return true;
  };

  const next = () => { setError(''); if (validateGroup()) setStep((s) => s + 1); };
  const back = () => { setError(''); if (step === 0) setRole(null); else setStep((s) => s - 1); };

  const submit = async () => {
    if (!terms) { setError(x('Please accept the Terms and Conditions.')); return; }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(data).forEach(([k, v]) => fd.append(k, String(v).trim()));
      if (role === 'employer') fd.append('registration_doc', files.registration_doc);
      else if (files.resume) fd.append('resume', files.resume);
      fd.append('terms_accepted', 'true');
      if (role === 'employer') { await registerEmployer(fd); navigate('/employer/status'); }
      else { await registerEmployee(fd); navigate('/jobs'); }
    } catch (e) {
      setError(x(e.message) || x('Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const setField = (key, v) => setData((d) => ({ ...d, [key]: v }));
  const inputCls = 'w-full rounded-xl border border-[#d9d5c9] bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15 transition';

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-4rem)] grid lg:grid-cols-[2fr_3fr]">
      <AuthBackdrop />
      <aside className="hidden lg:flex flex-col justify-between bg-blue-950 text-white p-12">
        <div>
          <p className="text-sm font-semibold tracking-wide text-orange-400">AKAZI</p>
          <h1 className="display mt-8 text-4xl font-bold leading-tight">
            {x('Good work is easier to find when both sides are verified.')}
          </h1>
          <p className="mt-5 text-blue-200 leading-relaxed">
            {x('Every employer is checked by our team. Every message starts with a real approval. Join in under two minutes.')}
          </p>
        </div>
        <ul className="space-y-3 text-sm text-blue-100">
          {['Verified employers only', 'Chat opens when you are approved', 'Available in English and Kinyarwanda'].map(x).map((t) => (
            <li key={t} className="flex items-center gap-2"><Check className="w-4 h-4 text-orange-400" />{t}</li>
          ))}
        </ul>
      </aside>

      <section className="relative flex flex-col px-4 sm:px-8 pt-6 pb-20 lg:px-16 lg:py-10">
        <div className="lg:hidden mb-4 text-white">
          <Link to="/" className="inline-flex items-center gap-2" aria-label="Akazi home">
            <img src="/icon-192.png" alt="" className="w-8 h-8 rounded-xl ring-1 ring-white/20" />
            <span className="display text-2xl font-bold">akazi</span>
          </Link>
          <h1 className="display mt-3 text-2xl font-bold leading-tight">
            {L === 'rw' ? 'Fungura konti yawe' : 'Create your account'}
          </h1>
        </div>

        <div className="flex-1 flex flex-col w-full max-w-xl mx-auto lg:mx-0 rounded-3xl bg-white p-5 sm:p-8 shadow-xl shadow-blue-950/10 ring-1 ring-black/5 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0">
          {role && (
            <div className="mb-6" aria-label="Progress">
              <div className="h-1.5 rounded-full bg-zinc-200 overflow-hidden">
                <div className="h-full bg-blue-800 transition-all duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
              </div>
              <p className="mt-2 text-xs font-medium text-zinc-600">{x('Step')} {step + 1} / {total}</p>
            </div>
          )}

          <div className="flex-1 flex flex-col justify-center w-full">
            <div key={`${role}-${step}`} className="anim-fade-up">
              {!role && (
                <>
                  <h2 className="display text-2xl sm:text-3xl font-bold text-blue-950">{x('What brings you to Akazi?')}</h2>
                  <div className="mt-6 grid sm:grid-cols-2 gap-4">
                    {[
                      ['employee', Briefcase, x('I’m looking for work'), x('Find jobs and apply in minutes')],
                      ['employer', Building2, x('I’m hiring'), x('Post jobs and meet verified candidates')],
                    ].map(([r, Icon, title, sub]) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => { setRole(r); setStep(0); setError(''); }}
                        className="text-left p-5 sm:p-6 rounded-2xl border-2 border-[#e4e1d8] bg-white hover:border-blue-700 hover:shadow-md transition"
                      >
                        <Icon className="w-7 h-7 text-blue-800" />
                        <p className="mt-3 font-bold text-blue-950">{title}</p>
                        <p className="mt-1 text-sm text-zinc-600">{sub}</p>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {curGroup && (
                <div className="space-y-4">
                  <h2 className="display text-2xl font-bold text-blue-950">{curGroup.title[L]}</h2>
                  {curGroup.fields.map((f) => {
                    const val = f.type === 'file' ? files[f.key] : data[f.key] || '';
                    return (
                      <div key={f.key} className="space-y-1.5">
                        <label className="block text-xs sm:text-sm font-semibold text-zinc-800">
                          {f.label[L]} {f.req && <span className="text-orange-600">*</span>}
                        </label>

                        {['text', 'email', 'tel', 'password', 'date', 'url'].includes(f.type) && (
                          <input
                            type={f.type}
                            value={val}
                            max={f.type === 'date' ? getMaxBirthDate() : undefined}
                            maxLength={f.type === 'tel' ? 10 : f.type === 'text' ? 120 : undefined}
                            placeholder={x(f.ph)}
                            onChange={(e) => {
                              let v = e.target.value;
                              if (f.type === 'tel') {
                                const raw = v.replace(/\D/g, '');
                                v = raw.startsWith('2507') && raw.length <= 12 ? ('0' + raw.slice(3)).slice(0, 10) : raw.slice(0, 10);
                              }
                              setField(f.key, v);
                            }}
                            className={inputCls}
                          />
                        )}

                        {f.type === 'textarea' && (
                          <textarea
                            rows={3}
                            value={val}
                            placeholder={x(f.ph)}
                            onChange={(e) => setField(f.key, e.target.value)}
                            className={inputCls}
                          />
                        )}

                        {f.type === 'choice' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {f.options.map((o) => (
                              <button
                                key={o}
                                type="button"
                                onClick={() => { setField(f.key, o); setError(''); }}
                                className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition ${
                                  val === o
                                    ? 'border-blue-800 bg-blue-50 text-blue-950 font-semibold'
                                    : 'border-[#d9d5c9] bg-white hover:border-blue-600 text-zinc-700'
                                }`}
                              >
                                {opt(o)}
                              </button>
                            ))}
                          </div>
                        )}

                        {f.type === 'file' && (
                          <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border-2 border-dashed border-[#d9d5c9] bg-[#faf9f6] cursor-pointer hover:border-blue-700">
                            <Upload className="w-6 h-6 text-blue-800" />
                            <span className="text-xs sm:text-sm font-medium text-zinc-800 text-center">
                              {files[f.key] ? files[f.key].name : x('Click to choose a file')}
                            </span>
                            <span className="text-xs text-zinc-500">
                              {f.accept.replaceAll('.', '').toUpperCase().replaceAll(',', ', ')} · {x('max 10 MB')}
                            </span>
                            <input
                              type="file"
                              accept={f.accept}
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && file.size > 10 * 1024 * 1024) {
                                  setError(x('File is larger than 10 MB.'));
                                  return;
                                }
                                setError('');
                                setFiles((prev) => ({ ...prev, [f.key]: file }));
                              }}
                            />
                          </label>
                        )}

                        {f.hint && <p className="text-xs text-zinc-500">{x(f.hint)}</p>}
                      </div>
                    );
                  })}
                </div>
              )}

              {isFinal && (
                <>
                  <h2 className="display text-2xl sm:text-3xl font-bold text-blue-950">{x('Almost done')}</h2>
                  <p className="mt-2 text-sm text-zinc-600">
                    {role === 'employer'
                      ? x('Our team will review your documents before you can post jobs. You’ll be notified.')
                      : x('Your profile is ready. You can start applying right away.')}
                  </p>
                  <label className="mt-6 flex items-start gap-3 p-4 rounded-2xl border rule bg-[#faf9f6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(e) => setTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-blue-800"
                    />
                    <span className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                      {x('I agree to the Akazi Terms and Conditions and confirm my details are accurate.')}{' '}
                      <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-800 underline underline-offset-2">
                        {x('Terms of Use')}
                      </a>{' '}
                      ·{' '}
                      <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-800 underline underline-offset-2">
                        {x('Privacy Policy')}
                      </a>
                    </span>
                  </label>
                </>
              )}

              {error && <p role="alert" className="mt-4 text-xs sm:text-sm font-semibold text-red-700">{error}</p>}

              {role && (
                <div className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={back}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border rule text-zinc-700 hover:bg-zinc-100 text-sm font-medium"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    {x('Back')}
                  </button>
                  {isFinal ? (
                    <button
                      type="button"
                      onClick={submit}
                      disabled={loading}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold disabled:opacity-60"
                    >
                      {loading ? '…' : x('Create my account')}
                      <Check className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={next}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold"
                    >
                      {x('Next')}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <p className="mt-6 pt-4 border-t rule text-sm text-zinc-600">
            {x('Already have an account?')}{' '}
            <Link to="/login" className="font-semibold text-blue-800 hover:underline">
              {x('Sign in')}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
