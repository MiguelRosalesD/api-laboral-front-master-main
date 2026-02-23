import { useSession } from 'next-auth/react';

export const usePermissions = () => {
  const { data: session } = useSession();
  
  const isAdmin = session?.user?.role === 'admin';
  const isUser = session?.user?.role === 'user';
  
  return {
    canEdit: isAdmin,
    canDelete: isAdmin,
    canCreate: isAdmin,
    canView: true, // todos pueden ver
    isAdmin,
    isUser,
    role: session?.user?.role,
  };
};
