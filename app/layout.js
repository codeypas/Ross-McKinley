import './globals.css';

export const metadata = {
  title: 'CareDesk | Appointment triage',
  description: 'Staff-first appointment request triage and scheduling.',
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
