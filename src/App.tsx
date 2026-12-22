import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { FrameBorder } from '@/components/FrameBorder';
import { Layout } from '@/components/Layout';
import { OverviewPage } from '@/pages/OverviewPage';
import { MenuPage } from '@/pages/MenuPage';
import { LoginPage } from '@/pages/LoginPage';
import { AdminPage } from '@/pages/AdminPage';

export function App() {
  return (
    <AppProvider>
      <FrameBorder
        colors={['#ff9600', '#ffb600']}
        lineWidth={0.5}
        glow={2}
        glowWidth={260}
        noise={0.5}
        flowSpeed={1.75}
        pulseSpeed={0.7}
        intensity={1.3}
        backgroundColor="#ffdd00"
        idleSpeed={3}
        idleStrength={2}
      />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route
            path="/*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<OverviewPage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/login" element={<LoginPage />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
