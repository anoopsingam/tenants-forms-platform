import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { BarChart3, FileSpreadsheet } from 'lucide-react';
import { apiRequest } from '../api';
import CopyLinkButton, { getFormShareUrl } from './CopyLinkButton';

const CHART_COLORS = [
  '#4f46e5',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
  '#f97316',
  '#14b8a6',
  '#6366f1',
  '#84cc16',
  '#e11d48',
];

const CATEGORICAL_TYPES = ['select', 'radio', 'checkbox', 'rating', 'boolean', 'nps'];
const NUMERIC_TYPES = ['number', 'slider'];

export default function FormAnalytics({ forms, initialFormId }) {
  const [selectedFormId, setSelectedFormId] = useState(initialFormId || forms[0]?.id || '');
  const [formDetail, setFormDetail] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialFormId) setSelectedFormId(initialFormId);
  }, [initialFormId]);

  useEffect(() => {
    if (!selectedFormId) return;
    setLoading(true);
    apiRequest(`/employer/forms/${selectedFormId}/responses`)
      .then((data) => {
        setFormDetail(data.form);
        setResponses(data.responses);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedFormId]);

  const timelineData = useMemo(() => {
    const countsByDay = {};
    responses.forEach((r) => {
      const day = new Date(r.submitted_at).toLocaleDateString();
      countsByDay[day] = (countsByDay[day] || 0) + 1;
    });
    return Object.entries(countsByDay)
      .map(([date, count]) => ({ date, submissions: count }))
      .reverse();
  }, [responses]);

  const questionAnalytics = useMemo(() => {
    if (!formDetail?.schema) return [];

    return formDetail.schema.map((field) => {
      const values = responses
        .map((r) => r.answers?.[field.id])
        .filter((v) => v !== undefined && v !== null && v !== '');

      if (CATEGORICAL_TYPES.includes(field.type_key)) {
        const freq = {};
        const baseOptions =
          field.type_key === 'nps'
            ? ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
            : field.options || [];

        baseOptions.forEach((opt) => {
          if (opt.trim()) freq[opt] = 0;
        });

        values.forEach((v) => {
          if (Array.isArray(v)) {
            v.forEach((item) => {
              freq[item] = (freq[item] || 0) + 1;
            });
          } else {
            freq[v] = (freq[v] || 0) + 1;
          }
        });

        const chartData = Object.entries(freq).map(([name, value]) => ({ name, value }));
        return { field, kind: 'categorical', chartData, totalAnswered: values.length };
      }

      if (NUMERIC_TYPES.includes(field.type_key)) {
        const nums = values.map(Number).filter((n) => !Number.isNaN(n));
        const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2) : 0;
        const min = nums.length ? Math.min(...nums) : 0;
        const max = nums.length ? Math.max(...nums) : 0;
        const chartData = responses.map((r, i) => ({
          name: r.employee_name || `Respondent ${i + 1}`,
          value: Number(r.answers?.[field.id]) || 0,
        }));
        return { field, kind: 'numeric', stats: { avg, min, max }, chartData };
      }

      return {
        field,
        kind: 'text',
        entries: responses
          .filter((r) => r.answers?.[field.id])
          .map((r) => ({
            employee: r.employee_name || 'Anonymous Respondent',
            text: String(r.answers[field.id]),
            date: new Date(r.submitted_at).toLocaleString(),
          })),
      };
    });
  }, [formDetail, responses]);

  if (forms.length === 0) {
    return (
      <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
        Create a form first to view response analytics and charts.
      </div>
    );
  }

  const selectedForm =
    forms.find((f) => String(f.id) === String(selectedFormId)) || formDetail;

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          <span className="font-semibold text-slate-900">Response Analytics</span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {selectedForm?.share_token && (
            <CopyLinkButton
              url={getFormShareUrl(selectedForm.share_token)}
              formTitle={selectedForm.title}
              className="py-2 px-3"
            />
          )}
          <select
            value={selectedFormId}
            onChange={(e) => setSelectedFormId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white min-w-[260px]"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title} ({f.response_count} responses)
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading response visualizations...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-medium uppercase text-slate-500">Total Submissions</div>
              <div className="text-3xl font-bold text-slate-900 mt-1">{responses.length}</div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-medium uppercase text-slate-500">Form Questions</div>
              <div className="text-3xl font-bold text-indigo-600 mt-1">
                {formDetail?.schema?.length || 0}
              </div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-medium uppercase text-slate-500">Latest Response</div>
              <div className="text-sm font-semibold text-slate-800 mt-2">
                {responses[0] ? new Date(responses[0].submitted_at).toLocaleString() : 'No submissions yet'}
              </div>
            </div>
          </div>

          {timelineData.length > 0 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="font-semibold text-slate-900 mb-4">Submission Trend Over Time</h3>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="submissions"
                    stroke="#4f46e5"
                    fill="#c7d2fe"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="space-y-6">
            {questionAnalytics.map((item) => {
              const unit = item.field.type_key === 'slider' ? '%' : '';
              return (
                <div
                  key={item.field.id}
                  className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
                >
                  <div className="mb-4">
                    <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {item.field.type_key}
                    </span>
                    <h3 className="font-semibold text-lg text-slate-900 mt-1">{item.field.label}</h3>
                  </div>

                  {responses.length === 0 ? (
                    <p className="text-sm text-slate-400">Awaiting employee responses.</p>
                  ) : item.kind === 'categorical' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-2 text-center">
                          Distribution Breakdown (Pie Chart)
                        </p>
                        <ResponsiveContainer width="100%" height={260}>
                          <PieChart>
                            <Pie
                              data={item.chartData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              outerRadius={85}
                              label={({ name, percent }) =>
                                percent > 0 ? `${name} (${(percent * 100).toFixed(0)}%)` : ''
                              }
                            >
                              {item.chartData.map((_, idx) => (
                                <Cell
                                  key={idx}
                                  fill={CHART_COLORS[idx % CHART_COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-2 text-center">
                          Response Counts (Bar Graph)
                        </p>
                        <ResponsiveContainer width="100%" height={260}>
                          <BarChart data={item.chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Bar dataKey="value" name="Responses" radius={[6, 6, 0, 0]}>
                              {item.chartData.map((_, idx) => (
                                <Cell
                                  key={idx}
                                  fill={CHART_COLORS[idx % CHART_COLORS.length]}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : item.kind === 'numeric' ? (
                    <div className="space-y-4">
                      <div className="flex gap-6 text-sm">
                        <div className="px-4 py-2 bg-indigo-50 rounded-lg">
                          <span className="text-slate-500">Average:</span>{' '}
                          <strong className="text-indigo-700">
                            {item.stats.avg}
                            {unit}
                          </strong>
                        </div>
                        <div className="px-4 py-2 bg-slate-50 rounded-lg">
                          <span className="text-slate-500">Min:</span>{' '}
                          <strong>
                            {item.stats.min}
                            {unit}
                          </strong>
                        </div>
                        <div className="px-4 py-2 bg-slate-50 rounded-lg">
                          <span className="text-slate-500">Max:</span>{' '}
                          <strong>
                            {item.stats.max}
                            {unit}
                          </strong>
                        </div>
                      </div>
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={item.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="value" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {item.entries.map((entry, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                        >
                          <div className="flex justify-between text-xs text-slate-500 mb-1">
                            <span className="font-medium text-slate-700">{entry.employee}</span>
                            <span>{entry.date}</span>
                          </div>
                          <p className="text-slate-800">{entry.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {responses.length > 0 && formDetail?.schema && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                <h3 className="font-semibold text-slate-900">Individual Submissions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-medium">Respondent</th>
                      <th className="px-4 py-3 font-medium">Submitted At</th>
                      {formDetail.schema.map((f) => (
                        <th key={f.id} className="px-4 py-3 font-medium">
                          {f.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {responses.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {r.employee_name || 'Anonymous Respondent'}
                          </div>
                          <div className="text-xs text-slate-400">
                            {r.employee_email || 'Via shared link'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(r.submitted_at).toLocaleString()}
                        </td>
                        {formDetail.schema.map((f) => {
                          const val = r.answers?.[f.id];
                          const suffix = f.type_key === 'slider' && val !== undefined ? '%' : '';
                          return (
                            <td key={f.id} className="px-4 py-3 text-slate-700">
                              {Array.isArray(val) ? val.join(', ') : val !== undefined ? `${val}${suffix}` : '—'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}