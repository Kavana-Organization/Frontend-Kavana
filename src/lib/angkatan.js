export const REGISTER_ANGKATAN_SPAN = 8;

export function getRegisterAngkatanOptions(now = new Date()) {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const newestAngkatan = currentMonth >= 10 ? currentYear : currentYear - 1;
  const options = [];
  for (let year = newestAngkatan; year >= newestAngkatan - (REGISTER_ANGKATAN_SPAN - 1); year -= 1) {
    options.push(year.toString());
  }
  return options;
}
