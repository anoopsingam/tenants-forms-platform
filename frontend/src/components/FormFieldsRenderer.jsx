import React from 'react';
import { Star } from 'lucide-react';

export function getInitialFormAnswers(schema = []) {
  const initial = {};
  (schema || []).forEach((field) => {
    if (field.type_key === 'slider') {
      initial[field.id] = '50';
    }
  });
  return initial;
}

export function validateFormAnswers(schema = [], answers = {}) {
  for (const field of schema || []) {
    if (field.required) {
      const val = answers[field.id];
      const isEmpty =
        val === undefined ||
        val === null ||
        val === '' ||
        (Array.isArray(val) && val.length === 0);
      if (isEmpty) {
        return `Please complete the required field: "${field.label}"`;
      }
    }
  }
  return '';
}

export default function FormFieldsRenderer({ schema = [], answers, setAnswers }) {
  const handleCheckboxToggle = (fieldId, option) => {
    const current = Array.isArray(answers[fieldId]) ? answers[fieldId] : [];
    const updated = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setAnswers({ ...answers, [fieldId]: updated });
  };

  return (
    <>
      {(schema || []).map((field) => (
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
    </>
  );
}
