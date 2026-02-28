import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(process.cwd(), 'data/mock-s3/invoices');

export async function putPdfObject(key: string, content: Buffer): Promise<{ key: string; url: string }> {
  await mkdir(ROOT, { recursive: true });
  const filePath = path.join(ROOT, key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content);
  return { key, url: `/api/storage/${encodeURIComponent(key)}` };
}

export async function getPdfObject(key: string): Promise<Buffer | null> {
  try {
    const filePath = path.join(ROOT, key);
    return await readFile(filePath);
  } catch {
    return null;
  }
}
