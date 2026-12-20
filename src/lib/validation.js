export const GOOGLE_DRIVE_LINK_PREFIX = 'https://drive.google.com/drive';

export function isValidGoogleDriveLink(value) {
  const input = String(value || '').trim();
  if (!input) return false;

  try {
    const url = new URL(input);
    return url.protocol === 'https:'
      && url.hostname === 'drive.google.com'
      && (/^\/drive(?:\/|$)/.test(url.pathname) || /^\/file\/d\/[\w-]+(?:\/|$)/.test(url.pathname));
  } catch {
    return false;
  }
}

export function getGoogleDriveLinkError(value, label = 'Link') {
  const demoApi = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true' && demoApi &&
      String(value || '').trim() === `${demoApi}/uploads/contoh-laporan.pdf`) return '';
  return isValidGoogleDriveLink(value)
    ? ''
    : `${label} harus berupa tautan file atau folder Google Drive.`;
}
