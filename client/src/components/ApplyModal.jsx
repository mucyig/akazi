import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  BadgeCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

export default function ApplyModal({ job, onClose, onSuccess }) {
  const { user, profile } = useAuth();
  const { t, tr } = useLanguage();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedSuccessfully, setSubmittedSuccessfully] = useState(false);

  const userGender = profile?.gender || user?.gender || 'male';

  const getGenderLabel = (g) => {
    const key = (g || '').toLowerCase();
    if (key === 'female') return t('apply.female') || 'Female';
    if (key === 'other') return t('apply.otherGender') || 'Other / Prefer not to say';
    return t('apply.male') || 'Male';
  };

  const [candidateInfo, setCandidateInfo] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    location: user?.location || profile?.district || '',
    education: user?.education_level || profile?.education_level || '',
  });

  const [useProfileResume, setUseProfileResume] = useState(!!profile?.resume_url);
  const [resumeFile, setResumeFile] = useState(null);
  const [customAnswers, setCustomAnswers] = useState({});
  const [coverNote, setCoverNote] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const customFields = Array.isArray(job.custom_fields)
    ? job.custom_fields
    : typeof job.custom_fields === 'string'
      ? JSON.parse(job.custom_fields || '[]')
      : [];

  const requiresCv = true;
  const textQuestions = customFields.filter(
    (f) => !['require_cv', 'require_id', 'require_cert', 'require_experience'].includes(f.id)
  );

  const handleCustomFieldChange = (fieldId, value) => {
    setCustomAnswers((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleNextStep = () => {
    setError('');
    if (step === 1) {
      if (!candidateInfo.fullName.trim()) {
        setError(t('apply.errors.nameRequired'));
        return;
      }
      const nameParts = candidateInfo.fullName.trim().split(/\s+/).filter(Boolean);
      if (nameParts.length < 2) {
        setError(t('apply.errors.nameMinWords'));
        return;
      }
      if (nameParts.some((p) => p.length < 2)) {
        setError(tr('Each name must be at least 2 characters long.', 'Buri zina rigomba kuba rigizwe nibura n’inyuguti 2.'));
        return;
      }
      if (!/^[a-zA-Z\u00C0-\u024F\s'-]+$/.test(candidateInfo.fullName.trim())) {
        setError(t('apply.errors.nameInvalid'));
        return;
      }

      const digits = candidateInfo.phone.replace(/\D/g, '');
      let local = digits;
      if (digits.startsWith('2507') && digits.length === 12) local = '0' + digits.slice(3);
      else if (digits.startsWith('7') && digits.length === 9) local = '0' + digits;

      if (!local) { setError(t('apply.errors.phoneRequired')); return; }
      if (local.length < 10) { setError(t('apply.errors.phoneTooShort')); return; }
      if (local.length > 10) { setError(t('apply.errors.phoneTooLong')); return; }
      if (!/^07[2389]\d{7}$/.test(local)) { setError(t('apply.errors.phonePrefix')); return; }

      setCandidateInfo((prev) => ({ ...prev, phone: local }));
      setStep(2);
    } else if (step === 2) {
      if (requiresCv && !useProfileResume && !resumeFile) {
        setError(t('apply.errors.cvRequired'));
        return;
      }
      for (const q of textQuestions) {
        if (q.required && (!customAnswers[q.id] || customAnswers[q.id].toString().trim() === '')) {
          setError(t('apply.errors.customQuestionRequired'));
          return;
        }
      }
      setStep(3);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!agreedToTerms) {
      setError(t('apply.errors.termsRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('job_id', job.id);
      formData.append(
        'submitted_data',
        JSON.stringify({
          candidate_name: candidateInfo.fullName,
          gender: userGender,
          phone: candidateInfo.phone,
          email: candidateInfo.email,
          location: candidateInfo.location,
          education_level: candidateInfo.education,
          experience_summary: '',
          cover_note: coverNote,
          answers: customAnswers,
        })
      );

      if (!useProfileResume && resumeFile) {
        formData.append('resume', resumeFile);
      }

      const res = await api.post('/applications', formData, true);
      setSubmittedSuccessfully(true);
      if (onSuccess) {
        setTimeout(() => onSuccess(res.application), 300);
      }
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border rule focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15 text-sm bg-white';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/60 backdrop-blur-xs flex items-stretch sm:items-center justify-center sm:p-4">
      <div className="relative bg-white sm:rounded-3xl shadow-xl max-w-xl w-full min-h-full sm:min-h-0 flex flex-col overflow-hidden border rule">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b rule flex items-start justify-between bg-[#faf9f6]">
          <div className="min-w-0 pr-3">
            <div className="text-xs font-semibold text-blue-800 flex items-center gap-1.5">
              <span className="truncate">{job.company_name}</span>
              {job.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" title={tr('Verified Business', 'Ikigo cyemewe')} />}
            </div>
            <h2 className="display text-lg sm:text-xl font-bold text-blue-950 leading-snug truncate">
              {job.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Close', 'Funga')}
            className="p-2 rounded-full text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress */}
        {!submittedSuccessfully && (
          <div className="px-5 sm:px-6 py-3 bg-[#faf9f6]/60 border-b rule flex items-center justify-between text-xs text-zinc-600">
            <span className="font-semibold text-blue-950">
              {t('apply.stepIndicator', { current: step, total: 3 })}:{' '}
              <span className="font-normal text-zinc-600">
                {step === 1 && t('apply.step1Title')}
                {step === 2 && t('apply.step2Title')}
                {step === 3 && t('apply.step3Title')}
              </span>
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`w-3 h-1.5 rounded-full ${step >= n ? 'bg-blue-800' : 'bg-zinc-200'}`} />
              ))}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {submittedSuccessfully ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="display text-2xl font-bold text-blue-950">{t('apply.successTitle')}</h3>
              <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
                {t('apply.successDesc', { company: job.company_name })}
              </p>
              <div className="pt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  to="/applications"
                  onClick={onClose}
                  className="w-full sm:w-auto px-6 py-3 bg-blue-800 hover:bg-blue-900 text-white rounded-full text-sm font-semibold transition"
                >
                  {t('apply.goToApplications')}
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-6 py-3 border rule text-zinc-700 hover:bg-zinc-50 rounded-full text-sm font-medium transition"
                >
                  {t('apply.close')}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 sm:p-6">
              {error && (
                <div role="alert" className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-900">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <p className="text-xs sm:text-sm text-zinc-600">{t('apply.step1Desc')}</p>
                  <div className="space-y-3.5 text-xs sm:text-sm">
                    <div>
                      <label className="block font-semibold text-zinc-800 mb-1">
                        {t('apply.fullName')} <span className="text-orange-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={candidateInfo.fullName}
                        onChange={(e) => setCandidateInfo({ ...candidateInfo, fullName: e.target.value })}
                        className={inputCls}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-semibold text-zinc-800 mb-1 flex items-center justify-between">
                          <span>{t('apply.gender')}</span>
                          <span className="text-[11px] text-zinc-500 font-normal">{t('apply.genderLocked')}</span>
                        </label>
                        <input
                          type="text"
                          value={getGenderLabel(userGender)}
                          readOnly
                          disabled
                          className="w-full px-3.5 py-2.5 rounded-xl border rule text-sm bg-[#faf9f6] text-zinc-700 font-medium cursor-not-allowed"
                        />
                        <span className="text-[11px] text-zinc-500 mt-1 block">{t('apply.genderLockedHelp')}</span>
                      </div>

                      <div>
                        <label className="block font-semibold text-zinc-800 mb-1">
                          {t('apply.phone')} <span className="text-orange-600">*</span>
                        </label>
                        <input
                          type="tel"
                          value={candidateInfo.phone}
                          maxLength={10}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, '');
                            const v = raw.startsWith('2507') && raw.length <= 12 ? ('0' + raw.slice(3)).slice(0, 10) : raw.slice(0, 10);
                            setCandidateInfo({ ...candidateInfo, phone: v });
                          }}
                          placeholder="078XXXXXXX"
                          className={inputCls}
                          required
                        />
                        <span className="text-[11px] text-zinc-500 mt-1 block">{t('apply.phoneHelp')}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-semibold text-zinc-800 mb-1">{t('apply.location')}</label>
                        <input
                          type="text"
                          value={candidateInfo.location}
                          onChange={(e) => setCandidateInfo({ ...candidateInfo, location: e.target.value })}
                          placeholder={tr('e.g. Nyarugenge, Kigali', 'urugero: Nyarugenge, Kigali')}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-zinc-800 mb-1">{t('apply.education')}</label>
                        <input
                          type="text"
                          value={candidateInfo.education}
                          onChange={(e) => setCandidateInfo({ ...candidateInfo, education: e.target.value })}
                          placeholder={t('apply.educationPlaceholder')}
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-blue-800 hover:bg-blue-900 text-white rounded-full text-sm font-semibold transition"
                    >
                      <span>{t('apply.nextStep')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5 text-xs sm:text-sm">
                  <p className="text-zinc-600">{t('apply.step2Desc')}</p>

                  <div className="p-4 rounded-2xl bg-[#faf9f6] border rule space-y-2.5">
                    <label className="font-semibold text-blue-950 block">
                      {t('apply.cvDocument')} <span className="text-orange-600">*</span>
                    </label>
                    <p className="text-xs text-zinc-600">{t('apply.cvHelp')}</p>

                    {profile?.resume_url && (
                      <div className="space-y-2 py-1">
                        <label className="flex items-center gap-2 text-xs sm:text-sm text-zinc-800 cursor-pointer">
                          <input
                            type="radio"
                            name="cvChoice"
                            checked={useProfileResume}
                            onChange={() => setUseProfileResume(true)}
                            className="accent-blue-800"
                          />
                          <span>{tr('Use saved resume from your profile', 'Koresha CV iri kuri konti yawe')}</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs sm:text-sm text-zinc-800 cursor-pointer">
                          <input
                            type="radio"
                            name="cvChoice"
                            checked={!useProfileResume}
                            onChange={() => setUseProfileResume(false)}
                            className="accent-blue-800"
                          />
                          <span>{tr('Upload a specific CV for this application', 'Shyiraho indi CV nshya')}</span>
                        </label>
                      </div>
                    )}

                    {(!profile?.resume_url || !useProfileResume) && (
                      <input
                        type="file"
                        accept=".pdf,.docx"
                        onChange={(e) => setResumeFile(e.target.files[0])}
                        className="block w-full text-xs text-zinc-600 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-800 file:text-white hover:file:bg-blue-900 cursor-pointer"
                      />
                    )}
                  </div>

                  {textQuestions.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <div className="font-semibold text-blue-950 border-b rule pb-1.5">
                        {tr('Employer questions', 'Ibibazo by’umukoresha')}
                      </div>
                      {textQuestions.map((q) => (
                        <div key={q.id} className="space-y-1">
                          <label className="block text-zinc-800 font-medium">
                            {q.label} {q.required && <span className="text-orange-600">*</span>}
                          </label>
                          {q.type === 'textarea' ? (
                            <textarea
                              rows={2}
                              value={customAnswers[q.id] || ''}
                              onChange={(e) => handleCustomFieldChange(q.id, e.target.value)}
                              className={inputCls}
                              placeholder={tr('Your answer...', 'Igisubizo cyawe...')}
                            />
                          ) : (
                            <input
                              type="text"
                              value={customAnswers[q.id] || ''}
                              onChange={(e) => handleCustomFieldChange(q.id, e.target.value)}
                              className={inputCls}
                              placeholder={q.placeholder || tr('Your answer...', 'Igisubizo cyawe...')}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block font-semibold text-zinc-800">{t('apply.extraNote')}</label>
                    <textarea
                      rows={2}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder={t('apply.extraNotePlaceholder')}
                      className={inputCls}
                    />
                  </div>

                  <div className="pt-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 border rule rounded-full text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t('apply.prevStep')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-blue-800 hover:bg-blue-900 text-white rounded-full text-sm font-semibold transition"
                    >
                      <span>{t('apply.nextStep')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <form onSubmit={handleSubmit} className="space-y-5 text-xs sm:text-sm">
                  <p className="text-zinc-600">{t('apply.step3Desc')}</p>

                  <div className="p-4 rounded-2xl bg-[#faf9f6] border rule space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-zinc-500 block text-[11px]">{t('apply.fullName')}</span>
                        <span className="font-semibold text-blue-950">{candidateInfo.fullName}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[11px]">{t('apply.gender')}</span>
                        <span className="font-semibold text-blue-950">{getGenderLabel(userGender)}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[11px]">{t('apply.phone')}</span>
                        <span className="text-zinc-900 font-medium">{candidateInfo.phone}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[11px]">{t('apply.location')}</span>
                        <span className="text-zinc-900 font-medium">{candidateInfo.location || '—'}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t rule text-zinc-700 text-xs">
                      <span className="font-semibold text-blue-950">{tr('CV / Resume:', 'CV yawe:')} </span>
                      {useProfileResume
                        ? tr('Saved profile CV', 'CV iri kuri konti yawe')
                        : resumeFile
                          ? resumeFile.name
                          : tr('None', 'Nta na imwe')}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#faf9f6] border rule cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="accent-blue-800 w-4 h-4 mt-0.5 rounded cursor-pointer"
                      required
                    />
                    <span className="text-xs text-zinc-800 leading-snug">{t('apply.termsAgreement')}</span>
                  </label>

                  <div className="pt-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 border rule rounded-full text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t('apply.prevStep')}</span>
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-blue-800 hover:bg-blue-900 text-white rounded-full text-sm font-semibold transition disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t('apply.submitting')}</span>
                        </>
                      ) : (
                        <span>{t('apply.submitApplication')}</span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
