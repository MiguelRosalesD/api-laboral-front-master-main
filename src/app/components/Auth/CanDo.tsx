'use client';

import { usePermissions } from '@/app/hooks/usePermissions';

interface CanDoProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const CanEdit = ({ children, fallback = null }: CanDoProps) => {
  const { canEdit } = usePermissions();
  return canEdit ? <>{children}</> : <>{fallback}</>;
};

export const CanDelete = ({ children, fallback = null }: CanDoProps) => {
  const { canDelete } = usePermissions();
  return canDelete ? <>{children}</> : <>{fallback}</>;
};

export const CanCreate = ({ children, fallback = null }: CanDoProps) => {
  const { canCreate } = usePermissions();
  return canCreate ? <>{children}</> : <>{fallback}</>;
};

export const OnlyAdmin = ({ children, fallback = null }: CanDoProps) => {
  const { isAdmin } = usePermissions();
  return isAdmin ? <>{children}</> : <>{fallback}</>;
};
