import React, { useState } from 'react';
import {
  Palette,
  Users,
  Shield,
  Layers,
  Package,
  Shirt,
  Ruler,
  Link2,
  Activity,
} from 'lucide-react';
import { usePermissions } from '../hooks/usePermissions';
import { AccessDenied } from '../components/ui/Feedback';
import { AppearanceTab } from '../components/admin/AppearanceTab';
import { UsersTab, RolesTab } from '../components/admin/UsersRolesTab';
import {
  CategoriesTab,
  CommonItemsTab,
  UniformsTab,
  SizesTab,
  MappingTab,
} from '../components/admin/CatalogConfigTab';
import { ActivityLogsTab } from '../components/admin/ActivityLogsTab';

const ADMIN_TABS = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'roles', label: 'Roles & Permissions', icon: Shield },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'commonItems', label: 'Common Items', icon: Package },
  { id: 'uniforms', label: 'Uniform Types', icon: Shirt },
  { id: 'sizes', label: 'Sizes', icon: Ruler },
  { id: 'mapping', label: 'Category Assignment', icon: Link2 },
  { id: 'logs', label: 'Activity Logs', icon: Activity },
];

export function AdminPanelPage() {
  const { canView, canCreate, canEdit, canDelete } = usePermissions('admin');
  const [tab, setTab] = useState('appearance');

  if (!canView) return <AccessDenied moduleName="Admin Panel" />;

  return (
    <div className="space-y-5">
      <div className="surface-card p-1.5 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {ADMIN_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-[#231e38]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'appearance' && <AppearanceTab canEdit={canEdit} />}
      {tab === 'users' && <UsersTab canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />}
      {tab === 'roles' && <RolesTab canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />}
      {tab === 'categories' && <CategoriesTab canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />}
      {tab === 'commonItems' && <CommonItemsTab canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />}
      {tab === 'uniforms' && <UniformsTab canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />}
      {tab === 'sizes' && <SizesTab canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />}
      {tab === 'mapping' && <MappingTab canEdit={canEdit} />}
      {tab === 'logs' && <ActivityLogsTab />}
    </div>
  );
}
