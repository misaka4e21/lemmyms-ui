import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Guards the contract that page/component styles take color, radius, and shadow
// values from the shared MD2 token layer instead of restating literals. The
// styles/ directory owns the tokens and intentional first-paint fallbacks, so it
// is out of scope for these scans.
const srcRoot = join(process.cwd(), "vue-app/src");
const scannedDirs = [join(srcRoot, "views"), join(srcRoot, "components")];

function styleSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return styleSources(path);
    if (/\.test\.[cm]?tsx?$/.test(entry.name)) return [];
    return /\.(vue|css)$/.test(entry.name) ? [path] : [];
  });
}

// Circles (percent radii such as 50%), flat zero, and token references are
// intentional. Only a non-zero absolute/relative length literal counts as magic.
const radiusValue = /border-radius:\s*([^;}]+)/g;
const lengthUnit = /(\d*\.?\d+)\s*(px|rem|em)/g;
const anyHex = /#[0-9a-fA-F]{3,8}\b/g;

function relPath(path: string) {
  return relative(srcRoot, path).split(sep).join("/");
}

describe("shared style layer owns repeated visual patterns", () => {
  const files = scannedDirs.flatMap(styleSources);

  it("scans a non-trivial set of component and view styles", () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it("has no hex color literals in page and component styles", () => {
    const offenders: string[] = [];
    for (const path of files) {
      const matches = readFileSync(path, "utf8").match(anyHex);
      if (matches) offenders.push(`${relPath(path)}: ${matches.join(" ")}`);
    }
    expect(offenders).toEqual([]);
  });

  it("has no magic border-radius literals outside circles and flat zero", () => {
    const offenders: string[] = [];
    for (const path of files) {
      const lines = readFileSync(path, "utf8").split("\n");
      lines.forEach((line, index) => {
        radiusValue.lastIndex = 0;
        const match = radiusValue.exec(line);
        if (!match) return;
        // Ignore var(...) token references; their px fallbacks are not magic.
        const value = match[1].replace(/var\([^)]*\)/g, "");
        lengthUnit.lastIndex = 0;
        const unit = lengthUnit.exec(value);
        // A percent (circle) radius has no length unit; zero is flat.
        if (unit && parseFloat(unit[1]) !== 0) {
          offenders.push(`${relPath(path)}:${index + 1}: ${line.trim()}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("does not redeclare semantic aliases owned by the token layer", () => {
    const aliases = [
      "--surface-page",
      "--surface-card",
      "--surface-panel",
      "--text-primary",
      "--divider",
    ];
    const offenders: string[] = [];
    for (const path of files) {
      const source = readFileSync(path, "utf8");
      for (const alias of aliases) {
        if (new RegExp(`\s${alias}:\s`).test(source)) {
          offenders.push(`${relPath(path)}: redeclares ${alias}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
