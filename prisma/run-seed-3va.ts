import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';

type ResolveFilenameFn = (
  request: string,
  parent: { filename?: string } | null | undefined,
  isMain: boolean,
  options?: unknown,
) => string;

const moduleApi = Module as unknown as { _resolveFilename: ResolveFilenameFn };
const origResolve = moduleApi._resolveFilename;

moduleApi._resolveFilename = function (request, parent, isMain, options) {
  if (request.endsWith('.js') && parent?.filename) {
    const tsCandidate = path.resolve(path.dirname(parent.filename), `${request.slice(0, -3)}.ts`);
    if (fs.existsSync(tsCandidate)) {
      return tsCandidate;
    }
  }
  const fallback = origResolve.bind(this) as ResolveFilenameFn;
  return fallback(request, parent, isMain, options);
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
require('./seed-3va');
