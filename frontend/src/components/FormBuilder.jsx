import React, { useState } from 'react';
import {
  GripVertical,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  X,
  Settings2,
} from 'lucide-react';
import { apiRequest } from '../api';
import CopyLinkButton, { getFormShareUrl } from './CopyLinkButton';

const PLACEHOLDER_TYPES = ['text', 'textarea', 'number', 'select', 'email', 'url'];
const OPTION_TYPES = ['select', 'radio', 'checkbox', 'rating', 'boolean'];

export default function FormBuilder({ availableComponents, existingForm, onSaved, onCancel }) {
  const [title, setTitle] = useState(existingForm?.title || '');
  const [description, setDescription] = useState(existingForm?.description || '');
  const [fields, setFields] = useState(existingForm?.schema || []);
  const [selectedFieldId, setSelectedFieldId] = useState(
    existingForm?.schema?.[0]?.id || null
  );
  const [draggedPaletteItem, setDraggedPaletteItem] = useState(null);
  const [draggedCanvasIndex, setDraggedCanvasIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addComponentToCanvas = (comp) => {
    const newField = {
      id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type_key: comp.type_key,
      label: `${comp.label} Question`,
      placeholder: comp.default_placeholder || '',
      required: false,
      options: Array.isArray(comp.default_options) ? [...comp.default_options] : [],
    };
    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(newField.id);
  };

  const handleCanvasDrop = (e) => {
    e.preventDefault();
    if (draggedPaletteItem) {
      addComponentToCanvas(draggedPaletteItem);
      setDraggedPaletteItem(null);
    }
  };

  const handleFieldReorderDrop = (targetIndex) => {
    if (draggedCanvasIndex === null || draggedCanvasIndex === targetIndex) return;
    const updated = [...fields];
    const [moved] = updated.splice(draggedCanvasIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setFields(updated);
    setDraggedCanvasIndex(null);
  };

  const moveField = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const updated = [...fields];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    setFields(updated);
  };

  const updateSelectedField = (patch) => {
    setFields((prev) =>
      prev.map((f) => (f.id === selectedFieldId ? { ...f, ...patch } : f))
    );
  };

  const removeField = (id) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    if (selectedFieldId === id) setSelectedFieldId(null);
  };

  const handleSave = async () => {
    setError('');
    if (!title.trim()) {
      setError('Please provide a form title.');
      return;
    }
    if (fields.length === 0) {
      setError('Drag at least one component onto the form canvas.');
      return;
    }

    setSaving(true);
    try {
      if (existingForm) {
        await apiRequest(`/employer/forms/${existingForm.id}`, {
          method: 'PUT',
          body: JSON.stringify({ title, description, schema: fields }),
        });
      } else {
        await apiRequest('/employer/forms', {
          method: 'POST',
          body: JSON.stringify({ title, description, schema: fields, is_active: true }),
        });
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const selectedField = fields.find((f) => f.id === selectedFieldId);

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Form Title (e.g., Employee Onboarding Survey)"
            className="px-3 py-2 border border-slate-300 rounded-lg font-medium text-slate-900"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief instructions for your employees..."
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {existingForm?.share_token && (
            <CopyLinkButton
              url={getFormShareUrl(existingForm.share_token)}
              formTitle={title || existingForm.title}
              className="py-2 px-3"
            />
          )}
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Form'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Palette: Superadmin-approved components */}
        <div className="lg:col-span-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-fit max-h-[680px] overflow-y-auto">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Component Palette ({availableComponents.length})
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Drag items into the center canvas or click + to add.
          </p>
          <div className="space-y-2">
            {availableComponents.map((comp) => (
              <div
                key={comp.id}
                draggable
                onDragStart={() => {
                  setDraggedPaletteItem(comp);
                  setDraggedCanvasIndex(null);
                }}
                onDragEnd={() => setDraggedPaletteItem(null)}
                className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-lg cursor-grab active:cursor-grabbing transition"
              >
                <div className="flex items-center gap-2">
                  <GripVertical className="w-4 h-4 text-slate-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-800">{comp.label}</div>
                    <div className="text-[11px] font-mono text-slate-400">{comp.type_key}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addComponentToCanvas(comp)}
                  className="p-1 text-indigo-600 hover:bg-indigo-100 rounded"
                  title="Add to form"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Center Drop Canvas */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleCanvasDrop}
          className="lg:col-span-6 bg-white p-6 rounded-xl border-2 border-dashed border-slate-300 min-h-[460px] flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Form Canvas ({fields.length} fields)
            </span>
          </div>

          {fields.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 py-16">
              <p className="font-medium text-slate-600">Drop form components here</p>
              <p className="text-xs mt-1">
                Build your custom internal form by dragging components from the left panel.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((field, idx) => {
                const isSelected = field.id === selectedFieldId;
                return (
                  <div
                    key={field.id}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      setDraggedCanvasIndex(idx);
                      setDraggedPaletteItem(null);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.stopPropagation();
                      handleFieldReorderDrop(idx);
                    }}
                    onClick={() => setSelectedFieldId(field.id)}
                    className={`p-4 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                        <div>
                          <span className="font-medium text-slate-900">{field.label}</span>
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                          <span className="ml-2 text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
                            {field.type_key}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, -1);
                          }}
                          disabled={idx === 0}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, 1);
                          }}
                          disabled={idx === fields.length - 1}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeField(field.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {field.type_key === 'slider' && (
                      <div className="mt-2 pl-6 text-xs text-slate-500">
                        Interactive 0% – 100% slider control
                      </div>
                    )}

                    {field.type_key === 'nps' && (
                      <div className="mt-2 pl-6 text-xs text-slate-500">
                        0 to 10 Net Promoter Score selector
                      </div>
                    )}

                    {field.type_key !== 'nps' && field.options?.length > 0 && (
                      <div className="mt-2 pl-6 flex flex-wrap gap-1.5">
                        {field.options.map((opt, i) => (
                          <span
                            key={i}
                            className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Field Properties Inspector */}
        <div className="lg:col-span-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-fit">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
            <Settings2 className="w-4 h-4" />
            Field Properties
          </h3>

          {!selectedField ? (
            <p className="text-xs text-slate-400">
              Select a field on the canvas to customize its label, validation, and options.
            </p>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Question Label</label>
                <input
                  type="text"
                  value={selectedField.label}
                  onChange={(e) => updateSelectedField({ label: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              {PLACEHOLDER_TYPES.includes(selectedField.type_key) && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Placeholder</label>
                  <input
                    type="text"
                    value={selectedField.placeholder || ''}
                    onChange={(e) => updateSelectedField({ placeholder: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedField.required}
                  onChange={(e) => updateSelectedField({ required: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Required field
              </label>

              {OPTION_TYPES.includes(selectedField.type_key) && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Options (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={(selectedField.options || []).join('\n')}
                    onChange={(e) =>
                      updateSelectedField({
                        options: e.target.value.split('\n'),
                      })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}