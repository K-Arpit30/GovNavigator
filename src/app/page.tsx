'use client';

import { useRef } from 'react';
import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import ButlerAgent from '@/components/ButlerAgent';
import ActiveDisputes from '@/components/ActiveDisputes';
import AnalyticsDashboard from '@/components/AnalyticsDashboard';
import SchemesList from '@/components/SchemesList';
import ApplyModal from '@/components/ApplyModal';
import ProfileModal from '@/components/ProfileModal';
import Footer from '@/components/Footer';

export default function Home() {
  return (
    <>
      {/* Navigation */}
      <Navbar />

      {/* Main Content */}
      <main style={{ position: 'relative', zIndex: 1 }}>
        {/* Hero Section */}
        <HeroSection />

        {/* Active Grievances / Disputes Tracker */}
        <ActiveDisputes />

        {/* Analytics Dashboard */}
        <AnalyticsDashboard />

        {/* Schemes Section */}
        <SchemesList />
      </main>

      {/* Footer */}
      <Footer />

      {/* Global Modals & Agents */}
      <ApplyModal />
      <ProfileModal />
      <ButlerAgent />

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
