import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Resolves the project's `@/` alias and extensionless TS imports for `node --test`. */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const target = path.join(root, specifier.slice(2));
    const file = target.endsWith('.ts') || target.endsWith('.tsx') ? target : `${target}.ts`;
    return nextResolve(pathToFileURL(file).href, context);
  }
  if (/^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$/i.test(specifier)) {
    const parent = context.parentURL ? path.dirname(fileURLToPath(context.parentURL)) : root;
    return nextResolve(pathToFileURL(path.resolve(parent, `${specifier}.ts`)).href, context);
  }
  return nextResolve(specifier, context);
}
