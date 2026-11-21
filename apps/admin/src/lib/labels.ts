export function docLabel(code: string): string {
  const text = code.toLowerCase().replace(/_/g, ' ').replace(/\bid\b/g, 'ID');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function statusLabel(status: string): string {
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return 'Waiting for review';
}

export function docCount(n: number): string {
  if (n === 0) return 'No documents';
  return `${n} ${n === 1 ? 'document' : 'documents'}`;
}
