import React from 'react';
import DashboardLayout from '@/app/components/Layout/DashboardLayout';

interface DashboardRootLayoutProps {
  children: React.ReactNode;
}

// Este layout se aplica a todas las rutas dentro de la carpeta (dashboard)
const DashboardRootLayout: React.FC<DashboardRootLayoutProps> = ({ children }) => {
  return (
    <DashboardLayout>
      {children}
    </DashboardLayout>
  );
};

export default DashboardRootLayout;