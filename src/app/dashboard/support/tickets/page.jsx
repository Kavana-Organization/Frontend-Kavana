import { Suspense } from 'react';
import SupportTickets from './support-tickets';

export const metadata = { title: 'Laporan Bantuan' };

export default function SupportTicketsPage() {
  return (
    <Suspense fallback={<p role="status">Memuat laporan bantuan…</p>}>
      <SupportTickets />
    </Suspense>
  );
}
