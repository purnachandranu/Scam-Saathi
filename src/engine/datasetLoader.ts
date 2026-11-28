import fs from 'node:fs';
import type { DatasetSample } from './types.ts';

let cachedDataset: DatasetSample[] | null = null;

export function loadScamDataset(): DatasetSample[] {
  if (cachedDataset) {
    return cachedDataset;
  }
  const datasetUrl = new URL('../../datasets/scam_dataset.json', import.meta.url);
  const raw = fs.readFileSync(datasetUrl, 'utf-8');
  cachedDataset = JSON.parse(raw) as DatasetSample[];
  return cachedDataset;
}
