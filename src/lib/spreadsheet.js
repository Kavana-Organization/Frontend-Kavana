/**
 * Dukungan berkas Excel (.xlsx/.xls) untuk impor mahasiswa.
 *
 * SheetJS dimuat secara dinamis supaya tidak menambah bundel halaman admin
 * saat dialog impor belum dibuka.
 *
 * Isi template dan aturan kolom tetap sama dengan versi CSV: kolom npm, nama,
 * email wajib; angkatan, jalur, dan no_wa opsional.
 */
import { MAHASISWA_HEADERS, parseCsv, parseMatrix } from './csv.js';
import { STUDENT_EMAIL_DOMAIN_LABEL } from './validators.js';

const LABEL_KOLOM = {
  npm: 'NPM',
  nama: 'Nama',
  email: 'Email',
  angkatan: 'Angkatan',
  jalur: 'Jalur',
  no_wa: 'No WA',
};

const LEBAR_KOLOM = { npm: 16, nama: 32, email: 34, angkatan: 12, jalur: 12, no_wa: 18 };

const CONTOH_BARIS = [
  { npm: '714240001', nama: 'Contoh Nama Mahasiswa', email: 'contoh1@std.ulbi.ac.id', angkatan: '2024', jalur: 'regular', no_wa: '081200000001' },
  { npm: '714240002', nama: 'Contoh Nama Lain', email: 'contoh2@msstudent.ulbi.ac.id', angkatan: '2024', jalur: 'rpl', no_wa: '' },
];

async function muatXlsx() {
  const modul = await import('xlsx');
  return modul.default ?? modul;
}

const PROPOSAL_STATUS = { pending: 'Menunggu validasi', approved: 'Disetujui', rejected: 'Ditolak' };
const PROPOSAL_TRACK = {
  proyek1: 'Proyek 1', proyek2: 'Proyek 2', proyek3: 'Proyek 3',
  internship1: 'Internship 1', internship2: 'Internship 2',
};
const ENROLLMENT_LABEL = { regular: 'Reguler', repeat: 'Mengulang', parallel_repeat: 'Mengulang paralel' };
const PROPOSAL_TIME = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta', dateStyle: 'short', timeStyle: 'short',
});

function waktuProposal(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : PROPOSAL_TIME.format(date);
}

function lembarLaporan(XLSX, headers, widths, rows) {
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  sheet['!cols'] = widths.map((wch) => ({ wch }));
  sheet['!autofilter'] = { ref: sheet['!ref'] };
  return sheet;
}

/** Export the coordinator's scoped proposal list with separate member rows. */
export async function downloadProposalXlsx(proposals, filter = 'all') {
  const XLSX = await muatXlsx();
  const proposalRows = [];
  const memberRows = [];

  proposals.forEach((item, index) => {
    const nomor = index + 1;
    const anggota = item.anggota?.length ? item.anggota : [item];
    const track = PROPOSAL_TRACK[item.track] || item.track;
    const status = PROPOSAL_STATUS[item.status_proposal || item.status] || 'Menunggu validasi';
    const ketua = anggota.find((member) => item.ketua_mahasiswa_id &&
      String(member.id) === String(item.ketua_mahasiswa_id));
    proposalRows.push([
      nomor, item.judul_proyek || item.judul, status, track, item.periode_nama,
      item.periode_mulai?.slice(0, 10), item.periode_selesai?.slice(0, 10), item.periode_status,
      item.kelompok_nama || (item.kelompok_id ? '' : 'Individual'),
      ketua?.nama, anggota.length, anggota.map((member) => member.nama).filter(Boolean).join(' / '),
      item.jalur_pengambilan?.toUpperCase(), ENROLLMENT_LABEL[item.enrollment_type] || item.enrollment_type,
      item.file_proposal || item.link, item.usulan_dosen_nama, String(item.usulan_dosen_nidn ?? ''),
      item.pembimbing_1_nama, String(item.pembimbing_1_nidn ?? ''),
      item.pembimbing_2_nama, String(item.pembimbing_2_nidn ?? ''),
      waktuProposal(item.created_at), waktuProposal(item.updated_at),
      String(item.kelompok_id ?? ''), String(item.jadwal_id ?? ''), String(item.enrollment_id ?? ''),
    ]);
    for (const member of anggota) {
      memberRows.push([
        nomor, item.kelompok_nama, track, item.periode_nama, member.nama,
        String(member.npm ?? ''), member.email, String(member.angkatan ?? ''),
        member === ketua ? 'Ketua' : item.kelompok_id ? 'Anggota' : 'Individual',
        (member.jalur_pengambilan || item.jalur_pengambilan)?.toUpperCase(),
        ENROLLMENT_LABEL[member.enrollment_type] || member.enrollment_type,
        String(member.id ?? ''), String(member.enrollment_id ?? ''),
      ]);
    }
  });

  const proposalsSheet = lembarLaporan(XLSX, [
    'No.', 'Judul proposal', 'Status validasi', 'Track', 'Periode',
    'Mulai periode', 'Selesai periode', 'Status periode',
    'Kelompok', 'Ketua', 'Jumlah anggota', 'Nama anggota',
    'Jalur', 'Jenis enrollment', 'Link proposal', 'Dosen usulan', 'NIDN usulan',
    'Pembimbing 1', 'NIDN pembimbing 1', 'Pembimbing 2', 'NIDN pembimbing 2',
    'Enrollment dibuat (WIB)', 'Enrollment diperbarui (WIB)', 'ID kelompok', 'ID periode', 'ID enrollment',
  ], [7, 70, 21, 18, 32, 16, 16, 18, 34, 30, 16, 48, 14, 20, 56, 32, 16, 32, 20, 32, 20, 26, 28, 20, 20, 22], proposalRows);
  proposalRows.forEach((row, index) => {
    const cell = proposalsSheet[XLSX.utils.encode_cell({ r: index + 1, c: 14 })];
    if (!cell) return;
    try {
      const url = new URL(row[14]);
      if (['https:', 'http:'].includes(url.protocol)) cell.l = { Target: url.href };
    } catch {
      // Keep relative or malformed legacy links as text.
    }
  });

  const membersSheet = lembarLaporan(XLSX, [
    'No. proposal', 'Kelompok', 'Track', 'Periode', 'Nama mahasiswa', 'NPM', 'Email', 'Angkatan',
    'Peran', 'Jalur', 'Jenis enrollment', 'ID mahasiswa', 'ID enrollment',
  ], [14, 34, 18, 32, 36, 17, 39, 12, 16, 14, 20, 20, 22], memberRows);

  const now = new Date();
  const summary = XLSX.utils.aoa_to_sheet([
    ['Export Validasi Proposal Kavana'],
    ['Dibuat (WIB)', waktuProposal(now)],
    ['Filter status', PROPOSAL_STATUS[filter] || 'Semua status'],
    ['Jumlah proposal', proposals.length],
    ['Jumlah baris anggota', memberRows.length],
    [],
    ['Proposal', 'Satu baris per proposal kelompok atau individu.'],
    ['Anggota', 'Gunakan No. proposal untuk mencocokkan anggota dengan lembar Proposal.'],
    ['Waktu enrollment', 'Waktu pembuatan dan pembaruan enrollment, bukan waktu pengajuan atau keputusan.'],
  ]);
  summary['!cols'] = [{ wch: 32 }, { wch: 93 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, summary, 'Ringkasan');
  XLSX.utils.book_append_sheet(workbook, proposalsSheet, 'Proposal');
  XLSX.utils.book_append_sheet(workbook, membersSheet, 'Anggota');
  XLSX.writeFile(workbook, `validasi-proposal-${waktuProposal(now).slice(0, 10)}.xlsx`, { compression: true });
}

/** Unduh template Excel yang siap diisi admin. */
export async function downloadTemplateXlsx(namaBerkas = 'template-impor-mahasiswa.xlsx') {
  const XLSX = await muatXlsx();

  const data = [
    MAHASISWA_HEADERS.map((kunci) => LABEL_KOLOM[kunci] || kunci),
    ...CONTOH_BARIS.map((baris) => MAHASISWA_HEADERS.map((kunci) => baris[kunci] ?? '')),
  ];

  const lembar = XLSX.utils.aoa_to_sheet(data);
  lembar['!cols'] = MAHASISWA_HEADERS.map((kunci) => ({ wch: LEBAR_KOLOM[kunci] || 16 }));
  lembar['!freeze'] = { xSplit: '0', ySplit: '1' };

  // Petunjuk pengisian pada lembar terpisah, bukan di lembar data.
  const petunjuk = XLSX.utils.aoa_to_sheet([
    ['Petunjuk impor mahasiswa'],
    [''],
    ['1. Isi lembar "mahasiswa". Jangan mengubah baris judul kolom.'],
    ['2. Kolom wajib: NPM, Nama, Email.'],
    ['3. Jalur diisi "regular" atau "rpl" (kosong dianggap regular).'],
    ['4. Angkatan berupa tahun, contoh 2024.'],
    [`5. Email wajib memakai domain kampus ${STUDENT_EMAIL_DOMAIN_LABEL}.`],
    ['6. Hapus baris contoh sebelum menyimpan, maksimal 500 baris per impor.'],
    ['7. Simpan sebagai .xlsx lalu unggah pada dialog Impor Mahasiswa.'],
  ]);
  petunjuk['!cols'] = [{ wch: 70 }];

  const buku = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(buku, lembar, 'mahasiswa');
  XLSX.utils.book_append_sheet(buku, petunjuk, 'petunjuk');
  XLSX.writeFile(buku, namaBerkas);
}

/**
 * Baca berkas impor: .xlsx/.xls dibaca sebagai matriks sel, .csv tetap
 * memakai pembaca CSV lama.
 * @returns {Promise<{ rows: object[], headerError: string|null, ignoredColumns: string[] }>}
 */
export async function readImportFile(file) {
  const nama = String(file?.name || '').toLowerCase();

  if (nama.endsWith('.csv') || nama.endsWith('.txt')) {
    const teks = await file.text();
    return parseCsv(teks);
  }

  const XLSX = await muatXlsx();
  const buffer = await file.arrayBuffer();
  const buku = XLSX.read(buffer, { type: 'array' });
  const namaLembar = buku.SheetNames[0];
  if (!namaLembar) {
    return { rows: [], headerError: 'Berkas tidak memiliki lembar kerja', ignoredColumns: [] };
  }
  const matriks = XLSX.utils.sheet_to_json(buku.Sheets[namaLembar], { header: 1, blankrows: false, raw: false });
  return parseMatrix(matriks);
}
