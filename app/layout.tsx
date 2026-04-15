import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'GridCrafter',
  description: 'Interactive power grid load flow simulator',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#050816] text-white antialiased">{children}</body>
    </html>
  );
}
