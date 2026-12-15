/**
 * Utilitas CSV sederhana untuk impor mahasiswa.
 *
 * Ditulis sendiri tanpa dependensi karena formatnya hanya perlu mendukung
 * yang benar-benar dipakai: pemisah koma atau titik koma, tanda kutip untuk
 * nilai yang mengandung pemisah, dan BOM dari Excel.
 */

export const MAHASISWA_HEADERS = ['npm', 'nama', 'email', 'angkatan', 'jalur', 'no_wa'];

// Nama kolom yang diterima, termasuk sebutan lain yang sering dipakai.
const HEADER_ALIASES = {
  npm: 'npm',
  nim: 'npm',
  nama: 'nama',
  'nama lengkap': 'nama',
  email: 'email',
  'e-mail': 'email',
  angkatan: 'angkatan',
  tahun: 'angkatan',
  jalur: 'jalur',
  'jalur pengambilan': 'jalur',
  no_wa: 'no_wa',
  'no wa': 'no_wa',
  whatsapp: 'no_wa',
  'no whatsapp': 'no_wa',
};

function detectDelimiter(firstLine) {
  const commas = (firstLine.match(/,/g) || []).length;
  const semicolons = (firstLine.match(/;/g) || []).length;
  const tabs = (firstLine.match(/\t/g) || []).length;
  if (tabs > commas && tabs > semicolons) return '\t';
  return semicolons > commas ? ';' : ',';
}

/** Pecah teks CSV menjadi baris-baris sel, menghormati tanda kutip. */
function splitRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (char !== '\r') {
      cell += char;
    }
  }

  row.push(cell);
  rows.push(row);

  // Buang baris kosong di akhir file.
  return rows.filter((cells) => cells.some((value) => String(value).trim() !== ''));
}

/**
 * Petakan matriks sel (baris x kolom) menjadi objek per baris.
 * Dipakai bersama oleh pembaca CSV dan pembaca XLSX agar validasi kolom sama.
 * @returns {{ rows: object[], headerError: string|null, ignoredColumns: string[] }}
 */
export function parseMatrix(table) {
  if (!Array.isArray(table) || table.length === 0) {
    return { rows: [], headerError: 'File kosong', ignoredColumns: [] };
  }

  if (table.length < 2) {
    return { rows: [], headerError: 'File hanya berisi baris judul, belum ada data', ignoredColumns: [] };
  }

  const rawHeaders = (table[0] || []).map((value) => String(value ?? '').trim().toLowerCase());
  const mappedHeaders = rawHeaders.map((header) => HEADER_ALIASES[header] || null);
  const ignoredColumns = rawHeaders.filter((header, index) => !mappedHeaders[index] && header);
  const missing = ['npm', 'nama', 'email'].filter((header) => !mappedHeaders.includes(header));

  if (missing.length > 0) {
    return {
      rows: [],
      headerError: `Kolom wajib belum ada: ${missing.join(', ')}`,
      ignoredColumns,
    };
  }

  const rows = table.slice(1).map((cells, index) => {
    const record = { line: index + 2 };
    mappedHeaders.forEach((key, columnIndex) => {
      if (!key) return;
      record[key] = String(cells[columnIndex] ?? '').trim();
    });
    return record;
  });

  return { rows, headerError: null, ignoredColumns };
}

/**
 * Baca teks CSV menjadi objek per baris (pembungkus tipis di atas parseMatrix).
 * @returns {{ rows: object[], headerError: string|null, ignoredColumns: string[] }}
 */
export function parseCsv(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  if (!clean.trim()) {
    return { rows: [], headerError: 'File kosong', ignoredColumns: [] };
  }

  const firstLine = clean.split(/\r?\n/, 1)[0];
  const delimiter = detectDelimiter(firstLine);
  return parseMatrix(splitRows(clean, delimiter));
}

/** Susun teks CSV dengan urutan kolom tetap. */
export function toCsv(headers, rows) {
  const escape = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",;\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const lines = [headers.join(',')];
  rows.forEach((row) => {
    lines.push(headers.map((header) => escape(row[header])).join(','));
  });
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Isi template: contoh baris yang mudah diganti admin. */
export function buildMahasiswaTemplate() {
  return toCsv(MAHASISWA_HEADERS, [
    { npm: '714240001', nama: 'Contoh Nama Mahasiswa', email: 'contoh1@std.ulbi.ac.id', angkatan: '2024', jalur: 'regular', no_wa: '081200000001' },
    { npm: '714240002', nama: 'Contoh Nama Lain', email: 'contoh2@msstudent.ulbi.ac.id', angkatan: '2024', jalur: 'rpl', no_wa: '' },
  ]);
}

/** Unduh teks CSV sebagai berkas di browser. */
export function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
