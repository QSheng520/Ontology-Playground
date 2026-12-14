import type { RdfQuad } from '../../types/rdfDocument';
import {
  parseRdfXmlDataset,
  serializeRdfXmlDataset,
} from './dataset';

interface WorkerSuccess<T> {
  id: number;
  ok: true;
  value: T;
}

interface WorkerFailure {
  id: number;
  ok: false;
  error: string;
}

type WorkerResult<T> = WorkerSuccess<T> | WorkerFailure;

let requestId = 0;

function supportsRdfWorker(): boolean {
  return typeof window !== 'undefined' && typeof Worker !== 'undefined';
}

async function createRdfWorker(): Promise<Worker> {
  // Import lazily so Node build scripts can load this module without handling
  // Vite's `?worker&inline` query; they never construct the worker.
  const { default: RdfWorker } = await import('./rdf.worker.ts?worker&inline');
  return new RdfWorker();
}

async function runWorker<T>(
  payload: Record<string, unknown>,
): Promise<T> {
  const worker = await createRdfWorker();
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    const cleanup = () => worker.terminate();
    worker.addEventListener(
      'message',
      (event: MessageEvent<WorkerResult<T>>) => {
        if (event.data.id !== id) return;
        cleanup();
        if (event.data.ok) resolve(event.data.value);
        else reject(new Error(event.data.error));
      },
    );
    worker.addEventListener('error', (event) => {
      cleanup();
      reject(new Error(event.message || 'RDF worker failed'));
    });
    worker.postMessage({ id, ...payload });
  });
}

export async function parseRdfDatasetOffMainThread(
  rdfXml: string,
  baseIri: string,
): Promise<RdfQuad[]> {
  if (!supportsRdfWorker()) {
    return parseRdfXmlDataset(rdfXml, baseIri);
  }
  return runWorker<RdfQuad[]>({
    action: 'parse',
    rdfXml,
    baseIri,
  });
}

export async function serializeRdfDatasetOffMainThread(
  quads: RdfQuad[],
): Promise<string> {
  if (!supportsRdfWorker()) {
    return serializeRdfXmlDataset(quads);
  }
  return runWorker<string>({
    action: 'serialize',
    quads,
  });
}
