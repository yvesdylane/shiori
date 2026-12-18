import * as DocumentPicker from 'expo-document-picker';
import * as FS from 'expo-file-system/legacy';

const dir = () => (FS.documentDirectory ?? '') + 'docs/';

async function ensureDir() {
  const info = await FS.getInfoAsync(dir());
  if (!info.exists) await FS.makeDirectoryAsync(dir(), { intermediates: true });
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Lets the user pick a PDF from the phone and keeps a private copy. */
export async function pickPdf(): Promise<{ id: string; uri: string; title: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  await ensureDir();
  const id = 'file:' + newId();
  const dest = dir() + id.replace(':', '_') + '.pdf';
  await FS.copyAsync({ from: a.uri, to: dest });
  return { id, uri: dest, title: a.name.replace(/\.pdf$/i, '') };
}

/** Downloads an open-access PDF into the app's storage. */
export async function downloadPdf(id: string, url: string): Promise<string> {
  await ensureDir();
  const dest = dir() + id.replace(/[^a-zA-Z0-9_.-]/g, '_') + '.pdf';
  const res = await FS.downloadAsync(url, dest, { headers: { Accept: 'application/pdf' } });
  if (res.status >= 400) throw new Error(`Download failed (${res.status})`);
  const head = await FS.readAsStringAsync(dest, { encoding: FS.EncodingType.Base64, length: 8, position: 0 });
  // "%PDF" in base64 starts with JVBER
  if (!head.startsWith('JVBER')) {
    await FS.deleteAsync(dest, { idempotent: true });
    throw new Error('That link is a web page, not a PDF. Open it as an article instead.');
  }
  return dest;
}

export async function readBase64(uri: string): Promise<string> {
  return FS.readAsStringAsync(uri, { encoding: FS.EncodingType.Base64 });
}

const textPath = (id: string) => dir() + id.replace(/[^a-zA-Z0-9_.-]/g, '_') + '.text.json';

export async function saveText(id: string, pages: string[]) {
  await ensureDir();
  await FS.writeAsStringAsync(textPath(id), JSON.stringify(pages));
}

export async function loadText(id: string): Promise<string[] | null> {
  const p = textPath(id);
  const info = await FS.getInfoAsync(p);
  if (!info.exists) return null;
  return JSON.parse(await FS.readAsStringAsync(p));
}

export async function deleteDocFiles(id: string, uri: string) {
  if (uri.startsWith('file:')) await FS.deleteAsync(uri, { idempotent: true });
  await FS.deleteAsync(textPath(id), { idempotent: true });
}
