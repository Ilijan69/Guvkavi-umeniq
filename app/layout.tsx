import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Weekly Schedule Manager',
  description: 'Desktop weekly scheduler with drag and drop task management.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
