import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle2, Send, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api';
import FormFieldsRenderer, {
  getInitialFormAnswers,
  validateFormAnswers,
} from './FormFieldsRenderer';

export default function EmployeeDashboard({ user }) {
  const [forms, setForms] = useState([]);
  const [activeForm, setActiveForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const loadForms = async () => {
    try {
      const data = await apiRequest('/employee/forms');
      setForms(data.forms);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadForms();
  }, []);

  const openForm = (form) => {
    setActiveForm(form);
    setAnswers(getInitialFormAnswers(form.schema));
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateFormAnswers(activeForm.schema, answers);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(`/employee/forms/${activeForm.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setSuccessMsg('Your response has been recorded securely.');
      setActiveForm(null);
      loadForms();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{user.company_name} Forms Portal</h1>
        <p className="text-sm text-slate-500">
          Complete active internal forms assigned by your organization.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {!activeForm ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {forms.map((form) => (
            <div
              key={form.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                    <FileText className="w-5 h-5" />
                  </div>
                  {form.has_submitted && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Submitted
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-lg text-slate-900 mt-4">{form.title}</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {form.description || 'Internal company form'}
                </p>
              </div>

              <button
                onClick={() => openForm(form)}
                className="mt-6 w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition"
              >
                {form.has_submitted ? 'Submit Another Response' : 'Fill Out Form'}
              </button>
            </div>
          ))}

          {forms.length === 0 && (
            <div className="col-span-full bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
              No active forms are currently published for your company.
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <button
            type="button"
            onClick={() => setActiveForm(null)}
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Forms
          </button>

          <h2 className="text-xl font-bold text-slate-900">{activeForm.title}</h2>
          {activeForm.description && (
            <p className="text-sm text-slate-500 mt-1">{activeForm.description}</p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <FormFieldsRenderer
              schema={activeForm.schema}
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
    </div>
  );
}