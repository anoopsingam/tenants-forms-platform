import React, { useState, useEffect } from 'react';
import {
  Layers,
  Send,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  ArrowLeft,
  RotateCcw,
} from 'lucide-react';
import { apiRequest } from '../api';
import FormFieldsRenderer, {
  getInitialFormAnswers,
  validateFormAnswers,
} from './FormFieldsRenderer';

export default function PublicFormView({ shareToken, currentUser, onBackToWorkspace }) {
  const [form, setForm] = useState(null);
  const [linkedEmployee, setLinkedEmployee] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setSubmitted(false);

    apiRequest(`/public/forms/${encodeURIComponent(shareToken)}`)
      .then((data) => {
        if (cancelled) return;
        setForm(data.form);
        setLinkedEmployee(data.linkedEmployee || null);
        setAnswers(getInitialFormAnswers(data.form?.schema));
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.message || 'Unable to load this form.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [shareToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const validationError = validateFormAnswers(form?.schema, answers);
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(`/public/forms/${encodeURIComponent(shareToken)}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForAnother = () => {
    setAnswers(getInitialFormAnswers(form?.schema));
    setSubmitError('');
    setSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900">FormFlow</span>
              {form?.company_name && (
                <span className="ml-2 text-sm text-slate-500 border-l border-slate-300 pl-2">
                  {form.company_name}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {linkedEmployee && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <UserCheck className="w-3.5 h-3.5" />
                {linkedEmployee.full_name}
              </span>
            )}
            {currentUser && onBackToWorkspace && (
              <button
                type="button"
                onClick={onBackToWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Workspace
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-500">
            Loading form...
          </div>
        ) : loadError ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Form Unavailable</h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto">{loadError}</p>
            {onBackToWorkspace && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onBackToWorkspace}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition"
                >
                  Go to FormFlow Sign In
                </button>
              </div>
            )}
          </div>
        ) : submitted ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Response Recorded</h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Thank you! Your response to <strong className="text-slate-700">{form.title}</strong>{' '}
              has been submitted.
            </p>
            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleResetForAnother}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition"
              >
                <RotateCcw className="w-4 h-4" />
                Submit Another Response
              </button>
              {currentUser && onBackToWorkspace && (
                <button
                  type="button"
                  onClick={onBackToWorkspace}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition"
                >
                  Back to Workspace
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="border-b border-slate-100 pb-5">
              <h1 className="text-2xl font-bold text-slate-900">{form.title}</h1>
              {form.description && (
                <p className="text-sm text-slate-500 mt-1.5">{form.description}</p>
              )}
            </div>

            {submitError && (
              <div className="mt-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <FormFieldsRenderer
                schema={form.schema}
                answers={answers}
                setAnswers={setAnswers}
              />

              <div className="pt-4 border-t border-slate-200 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Submit Response'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
