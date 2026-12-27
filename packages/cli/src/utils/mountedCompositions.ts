import { readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import {
  collectSubCompositionSrcs,
  namesAnotherNetworkRoot,
  resolveCompositionSrc,
} from "@hyperframes/parsers/asset-resolution";

export function realFileInside(projectDir: string, path: string): string | null {
  if (namesAnotherNetworkRoot(projectDir, path)) return null;
  try {
    const real = realpathSync(path);
    const inside = relative(realpathSync(projectDir), real);
    if (inside === ".." || inside.startsWith(`..${sep}`) || isAbsolute(inside)) return null;
    return statSync(real).isFile() ? real : null;
  } catch {
    return null;
  }
}

/** The entry file plus every sub-composition file it mounts, nested ones included, as project-relative paths. */
export function projectCompositionFiles(projectDir: string, entry = "index.html"): string[] {
  const files = new Set<string>();
  const visit = (file: string): void => {
    if (files.has(file)) return;
    const path = realFileInside(projectDir, resolve(projectDir, file));
    if (!path) return;
    files.add(file);
    for (const src of collectSubCompositionSrcs(readFileSync(path, "utf8"))) {
      const mounted = resolveCompositionSrc(projectDir, src);
      if (mounted) visit(relative(projectDir, mounted).split(sep).join("/"));
    }
  };
  visit(entry);
  return [...files];
}
