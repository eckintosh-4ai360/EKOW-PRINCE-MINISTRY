// Database sequence values are stable and unique, including for archived records.
export function formatBeneficiaryId(id) {
  return `EPM-${String(id).padStart(4, '0')}`;
}

// Accept both the displayed ID and the underlying numeric ID when searching.
export function parseBeneficiaryId(value) {
  const match = String(value)
    .trim()
    .match(/^(?:epm-)?(\d+)$/i);
  if (!match) return null;
  return match[1].replace(/^0+/, '') || '0';
}
