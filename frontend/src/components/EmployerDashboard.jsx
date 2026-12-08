import React, { useState, useEffect } from 'react';
import {
  FileText,
  BarChart2,
  Users,
  Plus,
  Edit3,
  Trash2,
  UserPlus,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
} from 'lucide-react';
import { apiRequest } from '../api';
import FormBuilder from './FormBuilder';
import FormAnalytics from './FormAnalytics';
import CopyLinkButton, { getFormShareUrl } from './CopyLinkButton';

export default function EmployerDashboard({ user }) {
  const [activeTab, setActiveTab] = useState('forms');
  const [forms, setForms] = useState([]);
  const [components, setComponents] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [builderMode, setBuilderMode] = useState(false);
  const [editingForm, setEditingForm] = useState(null);
  const [analyticsFormId, setAnalyticsFormId] = useState(null);
  const [error, setError] = useState('');

  // New employee state
  const [empForm, setEmpForm] = useState({ full_name: '', email: '', password: '' });

  const loadAll = async () => {
    try {
      const [formsRes, compsRes, empsRes] = await Promise.all([
        apiRequest('/employer/forms'),
        apiRequest('/employer/components'),
        apiRequest('/employer/employees'),
      ]);
      setForms(formsRes.forms);
      setComponents(compsRes.components);
      setEmployees(empsRes.employees);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleFormActive = async (form) => {
    try {
      await apiRequest(`/employer/forms/${form.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !form.is_active }),
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteForm = async (id) => {
    if (!window.confirm('Delete this form and all of its collected responses?')) return;
    try {
      await apiRequest(`/employer/forms/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/employer/employees', {
        method: 'POST',
        body: JSON.stringify(empForm),
      });
      setEmpForm({ full_name: '', email: '', password: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{user.company_name} Workspace</h1>
          <p className="text-sm text-slate-500">
            Design company forms, manage employee access, and analyze submission charts.
          </p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <button
            onClick={() => {
              setActiveTab('forms');
              setBuilderMode(false);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'forms'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            Forms ({forms.length})
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Analytics
          </button>
          <button
            onClick={() => setActiveTab('employees')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'employees'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            Employees ({employees.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {activeTab === 'forms' && (
        <>
          {builderMode ? (
            <FormBuilder
              availableComponents={components}
              existingForm={editingForm}
              onSaved={() => {
                setBuilderMode(false);
                setEditingForm(null);
                loadAll();
              }}
              onCancel={() => {
                setBuilderMode(false);
                setEditingForm(null);
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setEditingForm(null);
                    setBuilderMode(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  Create New Form
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {forms.map((form) => (
                  <div
                    key={form.id}
                    className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-lg text-slate-900">{form.title}</h3>
                        <button
                          onClick={() => handleToggleFormActive(form)}
                          className={form.is_active ? 'text-emerald-600' : 'text-slate-400'}
                          title={form.is_active ? 'Active (click to pause)' : 'Paused (click to activate)'}
                        >
                          {form.is_active ? (
                            <ToggleRight className="w-6 h-6" />
                          ) : (
                            <ToggleLeft className="w-6 h-6" />
                          )}
                        </button>
                      </div>
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                        {form.description || 'No description'}
                      </p>
                      <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 font-medium text-slate-700">
                          {form.schema?.length || 0} fields
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-indigo-50 font-medium text-indigo-700">
                          {form.response_count} responses
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          setAnalyticsFormId(form.id);
                          setActiveTab('analytics');
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                        View Charts
                      </button>

                      <div className="flex items-center gap-1">
                        <CopyLinkButton
                          url={getFormShareUrl(form.share_token)}
                          formTitle={form.title}
                        />
                        {form.share_token && (
                          <a
                            href={getFormShareUrl(form.share_token)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                            title="Open shared form in new tab"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => {
                            setEditingForm(form);
                            setBuilderMode(true);
                          }}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                          title="Edit Form"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteForm(form.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete Form"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {forms.length === 0 && (
                  <div className="col-span-full bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
                    No forms created yet. Click &ldquo;Create New Form&rdquo; to launch the drag-and-drop builder.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'analytics' && (
        <FormAnalytics forms={forms} initialFormId={analyticsFormId} />
      )}

      {activeTab === 'employees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            <h2 className="font-semibold text-lg text-slate-900 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-600" />
              Add Company Employee
            </h2>
            <form onSubmit={handleCreateEmployee} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={empForm.full_name}
                  onChange={(e) => setEmpForm({ ...empForm, full_name: e.target.value })}
                  placeholder="Sam Rivera"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employee Email</label>
                <input
                  type="email"
                  required
                  value={empForm.email}
                  onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                  placeholder="sam@company.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={empForm.password}
                  onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition"
              >
                Create Employee Account
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-900">
                Authorized Employees ({user.company_name})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">{emp.full_name}</td>
                      <td className="px-6 py-3.5 text-slate-600">{emp.email}</td>
                      <td className="px-6 py-3.5 text-xs text-slate-400">
                        {new Date(emp.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr>
                      <td colSpan="3" className="px-6 py-8 text-center text-slate-400">
                        No employees added yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}