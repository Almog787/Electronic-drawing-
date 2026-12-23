import type { Metadata } from 'next';
import { Heebo, IBM_Plex_Sans_Hebrew, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const heebo = Heebo({
  subsets: ['hebrew', 'latin'],
  weight: ['500', '600', '700'],
  variable: '--font-heebo',
  display: 'swap',
});

const ibmPlexSansHebrew = IBM_Plex_Sans_Hebrew({
  subsets: ['hebrew', 'latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-sans-hebrew',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'שרטוט ואבחון — Crouzet SQ75',
  description:
    'מערכת תצוגה לשרטוטים חשמליים ואבחון תקלות לכרטיסי מנוע, כולל מיפוי מלא ל-Crouzet DCmind Brushless SQ75 / SMi22 CANopen (80350001).',
  openGraph: {
    title: 'שרטוט ואבחון — Crouzet SQ75',
    description:
      'מערכת תצוגה לשרטוטים חשמליים ואבחון תקלות לכרטיסי מנוע, כולל מיפוי מלא ל-Crouzet DCmind Brushless SQ75 / SMi22 CANopen (80350001).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'שרטוט ואבחון — Crouzet SQ75',
    description:
      'מערכת תצוגה לשרטוטים חשמליים ואבחון תקלות לכרטיסי מנוע, כולל מיפוי מלא ל-Crouzet DCmind Brushless SQ75 / SMi22 CANopen (80350001).',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="he"
      dir="rtl"
      suppressHydrationWarning
      className={`${heebo.variable} ${ibmPlexSansHebrew.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100 antialiased"
      >
        {children}
      </body>
    </html>
  );
}
