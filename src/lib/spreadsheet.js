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
  { npm: '714240002', nama: 'Contoh Nama Lain', email: 'contoh2@std.ulbi.ac.id', angkatan: '2024', jalur: 'rpl', no_wa: '' },
];

async function muatXlsx() {
  const modul = await import('xlsx');
  return modul.default ?? modul;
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
    ['5. Email wajib memakai domain kampus (@std.ulbi.ac.id).'],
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
