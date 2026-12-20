import React, { useState, useEffect } from 'react';
import { Upload, X, Sun, Moon, RotateCcw, Check, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { THEME_PRESETS } from '../../utils/theme';
import { ConfirmDialog } from '../ui/Primitives';
import { MODULE_KEYS } from '../../utils/inventory';

export function AppearanceTab({ canEdit }) {
  const { state, updateSettings, resetDemoData, notify } = useApp();
  const s = state.settings;

  const [appName, setAppName] = useState(s.appName || '');
  const [appSubtitle, setAppSubtitle] = useState(s.appSubtitle || '');
  const [currencySymbol, setCurrencySymbol] = useState(s.currencySymbol || '₹');
  const [labels, setLabels] = useState({ ...s.labels });
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setAppName(s.appName || '');
    setAppSubtitle(s.appSubtitle || '');
    setCurrencySymbol(s.currencySymbol || '₹');
    setLabels({ ...s.labels });
  }, [s.appName, s.appSubtitle, s.currencySymbol, s.labels]);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('Logo image must be under 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateSettings({ logoUrl: reader.result }, 'Uploaded new application logo');
      notify('Application logo updated');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveText = (e) => {
    e.preventDefault();
    updateSettings(
      { appName: appName.trim() || 'UniformVault', appSubtitle: appSubtitle.trim(), currencySymbol, labels },
      `Updated branding & labels (${appName.trim() || 'UniformVault'})`
    );
    notify('Appearance settings saved');
  };

  return (
    <div className="space-y-6">
      {/* Theme Presets & Colors */}
      <div className="surface-card p-6 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Theme & Color Palette</h3>
          <p className="text-xs text-slate-500">All changes reflect immediately across every page and export.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {THEME_PRESETS.map((preset) => {
            const active = s.themePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!canEdit}
                onClick={() => {
                  updateSettings(
                    {
                      themePreset: preset.id,
                      primaryColor: preset.primary,
                      secondaryColor: preset.secondary,
                    },
                    `Applied theme preset "${preset.name}"`
                  );
                  notify(`Theme switched to ${preset.name}`);
                }}
                className={`p-3.5 rounded-xl border text-left transition ${
                  active
                    ? 'border-brand-600 ring-2 ring-brand-500/20 bg-brand-50/40 dark:bg-brand-900/20'
                    : 'border-slate-200 dark:border-[#2e2948] hover:border-brand-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full" style={{ backgroundColor: preset.primary }} />
                    <span className="w-4 h-4 rounded-full -ml-2 border-2 border-white dark:border-[#171426]" style={{ backgroundColor: preset.secondary }} />
                  </div>
                  {active && <Check className="w-4 h-4 text-brand-700 dark:text-brand-300" />}
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{preset.name}</p>
                <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{preset.description}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Primary Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={!canEdit}
                value={s.primaryColor}
                onChange={(e) =>
                  updateSettings(
                    { primaryColor: e.target.value, themePreset: 'custom' },
                    `Changed primary color to ${e.target.value}`
                  )
                }
                className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                readOnly
                value={s.primaryColor}
                className="input-base !py-1.5 !text-xs font-mono uppercase"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Secondary Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={!canEdit}
                value={s.secondaryColor}
                onChange={(e) =>
                  updateSettings(
                    { secondaryColor: e.target.value, themePreset: 'custom' },
                    `Changed secondary color to ${e.target.value}`
                  )
                }
                className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                readOnly
                value={s.secondaryColor}
                className="input-base !py-1.5 !text-xs font-mono uppercase"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Color Mode</label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#1e1a30]">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => updateSettings({ darkMode: false }, 'Switched to Light Mode')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  !s.darkMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => updateSettings({ darkMode: true }, 'Switched to Dark Mode')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  s.darkMode ? 'bg-[#2c2647] text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Sidebar Configuration</label>
            <div className="space-y-1.5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={Boolean(s.sidebarCollapsed)}
                  onChange={(e) => updateSettings({ sidebarCollapsed: e.target.checked })}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Collapsed by default</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={Boolean(s.sidebarCompact)}
                  onChange={(e) => updateSettings({ sidebarCompact: e.target.checked })}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Compact menu density</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Branding & Labels */}
      <form onSubmit={handleSaveText} className="surface-card p-6 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Branding, Logo & Navigation Labels</h3>
          <p className="text-xs text-slate-500">Customize application identity and sidebar text.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-4 space-y-2">
            <label className="block text-xs font-semibold">Application Logo</label>
            <div className="flex items-center gap-3">
              {s.logoUrl ? (
                <div className="relative">
                  <img src={s.logoUrl} alt="Uploaded logo" className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-white p-1" />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => updateSettings({ logoUrl: null }, 'Removed custom logo')}
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 dark:border-[#3c355c] flex items-center justify-center text-[10px] text-slate-400">
                  No Logo
                </div>
              )}
              {canEdit && (
                <label className="btn-secondary !py-1.5 !px-3 !text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Logo
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              )}
            </div>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Application Name</label>
              <input
                type="text"
                disabled={!canEdit}
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="input-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subtitle / Tagline</label>
              <input
                type="text"
                disabled={!canEdit}
                value={appSubtitle}
                onChange={(e) => setAppSubtitle(e.target.value)}
                className="input-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Currency Symbol</label>
              <input
                type="text"
                maxLength={4}
                disabled={!canEdit}
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="input-base"
              />
            </div>
          </div>
        </div>

        <div className="pt-2">
          <p className="text-xs font-semibold mb-2.5 text-slate-700 dark:text-slate-300">
            Customizable Navigation Labels
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {MODULE_KEYS.map((m) => (
              <div key={m.id}>
                <label className="block text-[10px] font-medium text-slate-400 uppercase mb-1">
                  {m.label}
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={labels[m.id] || ''}
                  onChange={(e) => setLabels((prev) => ({ ...prev, [m.id]: e.target.value }))}
                  className="input-base !py-1.5 !text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#26213c]">
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="btn-secondary !text-xs !text-rose-600 dark:!text-rose-400"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
            </button>
            <button type="submit" className="btn-primary !text-xs">
              <Save className="w-3.5 h-3.5" /> Save Branding Settings
            </button>
          </div>
        )}
      </form>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
        }}
        title="Reset All Demo Data?"
        message="This will clear all localStorage modifications and restore the initial realistic Uniform Store demo dataset, theme, and configurations."
        confirmLabel="Reset Everything"
      />
    </div>
  );
}
