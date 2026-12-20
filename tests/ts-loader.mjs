import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function resolveFile(target) {
  if (target.endsWith('.ts') || target.endsWith('.tsx')) return target;
  if (existsSync(`${target}.ts`)) return `${target}.ts`;
  if (existsSync(`${target}.tsx`)) return `${target}.tsx`;
  const index = path.join(target, 'index.ts');
  return existsSync(index) ? index : `${target}.ts`;
}

/** Resolves the project's `@/` alias and extensionless TS imports for `node --test`. */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const file = resolveFile(path.join(root, specifier.slice(2)));
    return nextResolve(pathToFileURL(file).href, context);
  }
  if (/^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$/i.test(specifier)) {
    const parent = context.parentURL ? path.dirname(fileURLToPath(context.parentURL)) : root;
    const file = resolveFile(path.resolve(parent, specifier));
    return nextResolve(pathToFileURL(file).href, context);
  }
  return nextResolve(specifier, context);
}
