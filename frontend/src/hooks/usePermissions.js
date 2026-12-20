import { useApp } from '../context/AppContext';

export function usePermissions(moduleKey) {
  const { can } = useApp();
  return {
    canView: can(moduleKey, 'view'),
    canCreate: can(moduleKey, 'create'),
    canEdit: can(moduleKey, 'edit'),
    canDelete: can(moduleKey, 'delete'),
    canExport: can(moduleKey, 'export'),
  };
}
