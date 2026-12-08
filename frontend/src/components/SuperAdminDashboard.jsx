import React, { useState, useEffect } from 'react';
import { Building2, Puzzle, Plus, Trash2, ToggleLeft, ToggleRight, Edit3, Check, X } from 'lucide-react';
import { apiRequest } from '../api';

const BASE_TYPES = [
  { value: 'text', label: 'Short Text Input' },
  { value: 'textarea', label: 'Paragraph Textarea' },
  { value: 'number', label: 'Numeric Input' },
  { value: 'select', label: 'Dropdown Select' },
  { value: 'radio', label: 'Single Choice Radio' },
  { value: 'checkbox', label: 'Multi-Select Checkboxes' },
  { value: 'rating', label: '1-5 Star Rating' },
  { value: 'date', label: 'Date Picker' },
  { value: 'boolean', label: 'Yes / No Toggle' },
  { value: 'nps', label: 'NPS Score (0-10)' },
  { value: 'slider', label: 'Percentage Slider (0-100%)' },
  { value: 'email', label: 'Work Email Input' },
  { value: 'time', label: 'Time Picker' },
  { value: 'url', label: 'Document / URL Link' },
];

const OPTION_TYPES = ['select', 'radio', 'checkbox', 'rating', 'boolean'];

export default function SuperAdminDashboard() {
  const [activeTab, setActiveTab] = useState('companies');
  const [companies, setCompanies] = useState([]);
  const [components, setComponents] = useState([]);
  const [error, setError] = useState('');

  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    industry: '',
    employerName: '',
    employerEmail: '',
    employerPassword: '',
  });

  const [compForm, setCompForm] = useState({
    type_key: 'text',
    label: '',
    default_placeholder: '',
    optionsText: '',
  });

  const [editingCompId, setEditingCompId] = useState(null);
  const [editCompData, setEditCompData] = useState({});

  const loadData = async () => {
    try {
      const [compRes, cRes] = await Promise.all([
        apiRequest('/admin/companies'),
        apiRequest('/admin/components'),
      ]);
      setCompanies(compRes.companies);
      setComponents(cRes.components);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/companies', {
        method: 'POST',
        body: JSON.stringify(companyForm),
      });
      setCompanyForm({
        companyName: '',
        industry: '',
        employerName: '',
        employerEmail: '',
        employerPassword: '',
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCompany = async (id) => {
    if (!window.confirm('Delete this company and all its forms, employees, and responses?')) return;
    try {
      await apiRequest(`/admin/companies/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateComponent = async (e) => {
    e.preventDefault();
    setError('');
    const needsOptions = OPTION_TYPES.includes(compForm.type_key);
    let parsedOptions = needsOptions
      ? compForm.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    if (compForm.type_key === 'nps') {
      parsedOptions = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
    }

    try {
      await apiRequest('/admin/components', {
        method: 'POST',
        body: JSON.stringify({
          type_key: compForm.type_key,
          label: compForm.label,
          default_placeholder: compForm.default_placeholder,
          default_options: parsedOptions,
        }),
      });
      setCompForm({ type_key: 'text', label: '', default_placeholder: '', optionsText: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleComponentActive = async (comp) => {
    try {
      await apiRequest(`/admin/components/${comp.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !comp.is_active }),
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEditComponent = (comp) => {
    setEditingCompId(comp.id);
    setEditCompData({
      label: comp.label,
      default_placeholder: comp.default_placeholder || '',
      optionsText: Array.isArray(comp.default_options) ? comp.default_options.join(', ') : '',
    });
  };

  const saveEditComponent = async (comp) => {
    try {
      const needsOptions = OPTION_TYPES.includes(comp.type_key);
      const parsedOptions = needsOptions
        ? editCompData.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
        : comp.default_options || [];

      await apiRequest(`/admin/components/${comp.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          label: editCompData.label,
          default_placeholder: editCompData.default_placeholder,
          default_options: parsedOptions,
        }),
      });
      setEditingCompId(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteComponent = async (id) => {
    if (!window.confirm('Remove this component from the platform library?')) return;
    try {
      await apiRequest(`/admin/components/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Superadmin Control Center</h1>
          <p className="text-sm text-slate-500">
            Provision tenant companies and configure global form builder components.
          </p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <button
            onClick={() => setActiveTab('companies')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'companies'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Companies ({companies.length})
          </button>
          <button
            onClick={() => setActiveTab('components')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'components'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Puzzle className="w-4 h-4" />
            Form Components ({components.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {activeTab === 'companies' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            <h2 className="font-semibold text-lg text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-600" />
              Add New Company (Employer)
            </h2>
            <form onSubmit={handleCreateCompany} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  value={companyForm.companyName}
                  onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                  placeholder="e.g. Globex Corporation"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
                <input
                  type="text"
                  value={companyForm.industry}
                  onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                  placeholder="e.g. FinTech, Healthcare"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <hr className="my-2 border-slate-200" />
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employer Admin Name</label>
                <input
                  type="text"
                  required
                  value={companyForm.employerName}
                  onChange={(e) => setCompanyForm({ ...companyForm, employerName: e.target.value })}
                  placeholder="Jane Doe"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employer Login Email</label>
                <input
                  type="email"
                  required
                  value={companyForm.employerEmail}
                  onChange={(e) => setCompanyForm({ ...companyForm, employerEmail: e.target.value })}
                  placeholder="admin@globex.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={companyForm.employerPassword}
                  onChange={(e) => setCompanyForm({ ...companyForm, employerPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition"
              >
                Create Company & Employer ID
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-900">Registered Tenant Companies</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 font-medium">Company</th>
                    <th className="px-6 py-3 font-medium">Employees</th>
                    <th className="px-6 py-3 font-medium">Forms</th>
                    <th className="px-6 py-3 font-medium">Responses</th>
                    <th className="px-6 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {companies.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-xs text-slate-500">{c.industry || 'General'}</div>
                      </td>
                      <td className="px-6 py-4">{c.employee_count}</td>
                      <td className="px-6 py-4">{c.form_count}</td>
                      <td className="px-6 py-4">{c.response_count}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteCompany(c.id)}
                          className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition"
                          title="Delete Company"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {companies.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-slate-400">
                        No companies registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'components' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            <h2 className="font-semibold text-lg text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-600" />
              Add Form Component
            </h2>
            <form onSubmit={handleCreateComponent} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Base Input Type</label>
                <select
                  value={compForm.type_key}
                  onChange={(e) => setCompForm({ ...compForm, type_key: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {BASE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Palette Label</label>
                <input
                  type="text"
                  required
                  value={compForm.label}
                  onChange={(e) => setCompForm({ ...compForm, label: e.target.value })}
                  placeholder="e.g. Policy Agreement"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Default Placeholder</label>
                <input
                  type="text"
                  value={compForm.default_placeholder}
                  onChange={(e) => setCompForm({ ...compForm, default_placeholder: e.target.value })}
                  placeholder="Optional hint text"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              {OPTION_TYPES.includes(compForm.type_key) && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Default Options (comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={compForm.optionsText}
                    onChange={(e) => setCompForm({ ...compForm, optionsText: e.target.value })}
                    placeholder="Yes, No"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition"
              >
                Publish Component to Employers
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-900">Global Drag-and-Drop Component Library</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enable, disable, or customize the building blocks available in Employer form builders.
              </p>
            </div>
            <div className="divide-y divide-slate-200">
              {components.map((comp) => (
                <div key={comp.id} className="p-4 px-6 flex items-center justify-between gap-4">
                  {editingCompId === comp.id ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editCompData.label}
                        onChange={(e) => setEditCompData({ ...editCompData, label: e.target.value })}
                        className="px-2.5 py-1.5 border border-slate-300 rounded text-sm"
                      />
                      <input
                        type="text"
                        value={editCompData.default_placeholder}
                        onChange={(e) =>
                          setEditCompData({ ...editCompData, default_placeholder: e.target.value })
                        }
                        placeholder="Placeholder"
                        className="px-2.5 py-1.5 border border-slate-300 rounded text-sm"
                      />
                      {OPTION_TYPES.includes(comp.type_key) && (
                        <input
                          type="text"
                          value={editCompData.optionsText}
                          onChange={(e) =>
                            setEditCompData({ ...editCompData, optionsText: e.target.value })
                          }
                          placeholder="Comma options"
                          className="px-2.5 py-1.5 border border-slate-300 rounded text-sm"
                        />
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">{comp.label}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                          {comp.type_key}
                        </span>
                        {!comp.is_active && (
                          <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                            Disabled
                          </span>
                        )}
                      </div>
                      {comp.default_options?.length > 0 && (
                        <div className="text-xs text-slate-500 mt-1">
                          Default options: {comp.default_options.join(', ')}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {editingCompId === comp.id ? (
                      <>
                        <button
                          onClick={() => saveEditComponent(comp)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingCompId(null)}
                          className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => toggleComponentActive(comp)}
                          className={`p-1.5 rounded-lg transition ${
                            comp.is_active ? 'text-indigo-600 hover:bg-indigo-50' : 'text-slate-400 hover:bg-slate-100'
                          }`}
                          title={comp.is_active ? 'Disable component' : 'Enable component'}
                        >
                          {comp.is_active ? (
                            <ToggleRight className="w-5 h-5" />
                          ) : (
                            <ToggleLeft className="w-5 h-5" />
                          )}
                        </button>
                        <button
                          onClick={() => startEditComponent(comp)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                          title="Edit component"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteComponent(comp.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete component"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}