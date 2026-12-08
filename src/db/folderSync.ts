export function sanitizeFilename(s: string): string {
  return (s || 'confroman').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function linkConfromanFolder(): Promise<any | null> {
  const picker = (window as any).showDirectoryPicker;
  if (typeof picker !== 'function') return null;
  const handle = await picker({ mode: 'readwrite' });
  await handle.getDirectoryHandle('Confroman', { create: true });
  return handle;
}

export async function saveToConfromanFolder(dirHandle: any, filename: string, blob: Blob): Promise<boolean> {
  if (!dirHandle) return false;
  try {
    const sub = await dirHandle.getDirectoryHandle('Confroman', { create: true });
    const fh = await sub.getFileHandle(filename, { create: true });
    const w = await fh.createWritable();
    await w.write(blob);
    await w.close();
    return true;
  } catch {
    return false;
  }
}
