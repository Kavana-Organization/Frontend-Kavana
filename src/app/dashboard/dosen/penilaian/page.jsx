import { PanelSidang } from '@/components/shared/penilaian-sidang';
import { PageHeader } from '@/components/layout/page-header';

export default function PenilaianPage() {
  return <div className="space-y-5">
    <PageHeader title="Sidang & Penilaian" subtitle="Nilai setiap mahasiswa dan tentukan luaran yang perlu diperbaiki." />
    <PanelSidang mode="nilai" />
  </div>;
}
