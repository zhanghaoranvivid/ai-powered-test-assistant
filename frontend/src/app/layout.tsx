import type { ReactNode } from 'react';
import './globals.css';

export const metadata = {
  title: 'AI-Powered Test Assistant',
  description: 'AI assisted test case and API test scenario generation',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
