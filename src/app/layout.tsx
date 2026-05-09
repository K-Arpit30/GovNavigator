import type { Metadata } from 'next';
import { Hanken_Grotesk, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GovNavigator — AI-Powered Government Scheme Discovery',
  description:
    'Discover, match, and apply for government welfare schemes using our 7-step AI pipeline. Powered by Gemini AI.',
  keywords:
    'government schemes, welfare, AI, eligibility, Aadhaar, apply online, India',
  openGraph: {
    title: 'GovNavigator — AI-Powered Government Scheme Discovery',
    description:
      'Discover, match, and apply for government welfare schemes using our 7-step AI pipeline.',
    type: 'website',
  },
};

import AuthProvider from '@/components/AuthProvider';
import AuthModal from '@/components/AuthModal';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${hanken.variable} ${jetbrainsMono.variable}`}>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        <AuthProvider>
          {children}
          <AuthModal />
        </AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'rgba(15, 23, 42, 0.95)',
              color: '#f1f5f9',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              backdropFilter: 'blur(12px)',
              fontFamily: 'var(--font-inter)',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </body>
    </html>
  );
}
