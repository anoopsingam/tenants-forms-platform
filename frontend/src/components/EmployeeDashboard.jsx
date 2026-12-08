import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle2, Send, ArrowLeft, Star } from 'lucide-react';
import { apiRequest } from '../api';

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
    const initial = {};
    (form.schema || []).forEach((field) => {
      if (field.type_key === 'slider') {
        initial[field.id] = '50';
      }
    });
    setAnswers(initial);
    setError('');
    setSuccessMsg('');
  };

  const handleCheckboxToggle = (fieldId, option) => {
    const current = Array.isArray(answers[fieldId]) ? answers[fieldId] : [];
    const updated = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setAnswers({ ...answers, [fieldId]: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    for (const field of activeForm.schema || []) {
      if (field.required) {
        const val = answers[field.id];
        const isEmpty =
          val === undefined ||
          val === null ||
          val === '' ||
          (Array.isArray(val) && val.length === 0);
        if (isEmpty) {
          setError(`Please complete the required field: "${field.label}"`);
          return;
        }
      }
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
            {(activeForm.schema || []).map((field) => (
              <div key={field.id} className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-800">
                  {field.label}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </label>

                {field.type_key === 'text' && (
                  <input
                    type="text"
                    required={field.required}
                    placeholder={field.placeholder}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'email' && (
                  <input
                    type="email"
                    required={field.required}
                    placeholder={field.placeholder || 'name@company.com'}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'url' && (
                  <input
                    type="url"
                    required={field.required}
                    placeholder={field.placeholder || 'https://...'}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'textarea' && (
                  <textarea
                    rows={4}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'number' && (
                  <input
                    type="number"
                    required={field.required}
                    placeholder={field.placeholder}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'date' && (
                  <input
                    type="date"
                    required={field.required}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'time' && (
                  <input
                    type="time"
                    required={field.required}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                {field.type_key === 'slider' && (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={answers[field.id] ?? '50'}
                        onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                      <span className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold text-sm min-w-[60px] text-center">
                        {answers[field.id] ?? '50'}%
                      </span>
                    </div>
                  </div>
                )}

                {field.type_key === 'boolean' && (
                  <div className="flex items-center gap-3 pt-1">
                    {(field.options?.length ? field.options : ['Yes', 'No'])
                      .filter(Boolean)
                      .map((opt) => {
                        const selected = answers[field.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers({ ...answers, [field.id]: opt })}
                            className={`px-5 py-2 rounded-lg border text-sm font-medium transition ${
                              selected
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                  </div>
                )}

                {field.type_key === 'nps' && (
                  <div className="pt-1 space-y-1.5">
                    <div className="grid grid-cols-11 gap-1.5">
                      {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((num) => {
                        const selected = answers[field.id] === num;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setAnswers({ ...answers, [field.id]: num })}
                            className={`py-2 rounded-lg border text-sm font-semibold transition ${
                              selected
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>0 — Not at all likely</span>
                      <span>10 — Extremely likely</span>
                    </div>
                  </div>
                )}

                {field.type_key === 'select' && (
                  <select
                    required={field.required}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">{field.placeholder || 'Select an option...'}</option>
                    {(field.options || []).filter(Boolean).map((opt, idx) => (
                      <option key={idx} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {field.type_key === 'radio' && (
                  <div className="space-y-2 pt-1">
                    {(field.options || []).filter(Boolean).map((opt, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="radio"
                          name={field.id}
                          required={field.required}
                          checked={answers[field.id] === opt}
                          onChange={() => setAnswers({ ...answers, [field.id]: opt })}
                          className="text-indigo-600"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                )}

                {field.type_key === 'checkbox' && (
                  <div className="space-y-2 pt-1">
                    {(field.options || []).filter(Boolean).map((opt, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={(answers[field.id] || []).includes(opt)}
                          onChange={() => handleCheckboxToggle(field.id, opt)}
                          className="rounded text-indigo-600"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                )}

                {field.type_key === 'rating' && (
                  <div className="flex items-center gap-2 pt-1">
                    {(field.options?.length ? field.options : ['1', '2', '3', '4', '5'])
                      .filter(Boolean)
                      .map((opt) => {
                        const selected = answers[field.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers({ ...answers, [field.id]: opt })}
                            className={`px-3.5 py-2 rounded-lg border text-sm font-medium flex items-center gap-1 transition ${
                              selected
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${selected ? 'fill-current' : ''}`} />
                            {opt}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            ))}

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