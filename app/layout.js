import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Suspense } from 'react';
import Toaster from '@/components/Toaster';
import './globals.css';

export const metadata = {
  title: { default: 'Project Change Desk', template: '%s · Project Change Desk' },
  description: 'Track, review and approve changes to project briefs.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        {children}
        <Suspense><Toaster /></Suspense>
      </body>
    </html>
  );
}
