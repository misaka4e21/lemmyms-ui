import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";

const root = process.cwd();
const publicRoot = join(root, "public-vue");
const assetsRoot = join(publicRoot, "assets");
const themeRoot = join(assetsRoot, "css", "themes");
const codeThemeRoot = join(assetsRoot, "css", "code-themes");
const iconsRoot = join(assetsRoot, "icons");
const themeListRoot = join(publicRoot, "css");
const wellKnownRoot = join(publicRoot, ".well-known");
const builtInThemes = [
  "darkly",
  "darkly-red",
  "darkly-compact",
  "darkly-pureblack",
  "litely",
  "litely-red",
  "litely-compact",
  "vaporwave-dark",
  "vaporwave-light",
  "i386-dark",
  "RBlind-Dark",
  "RBlind-Light",
];

mkdirSync(themeRoot, { recursive: true });
mkdirSync(codeThemeRoot, { recursive: true });
mkdirSync(iconsRoot, { recursive: true });
mkdirSync(themeListRoot, { recursive: true });
mkdirSync(wellKnownRoot, { recursive: true });

const sourceThemes = join(root, "src", "assets", "css", "themes");
for (const name of builtInThemes) {
  const source = join(sourceThemes, `${name}.css`);
  if (existsSync(source)) cpSync(source, join(themeRoot, basename(source)));
}

const extraThemesFolder = process.env.LEMMY_UI_EXTRA_THEMES_FOLDER;
if (extraThemesFolder && existsSync(extraThemesFolder)) {
  for (const name of readdirSync(extraThemesFolder)) {
    if (!name.endsWith(".css")) continue;
    cpSync(join(extraThemesFolder, name), join(themeRoot, name));
  }
}

const sourceCodeThemes = join(root, "src", "assets", "css", "code-themes");
cpSync(sourceCodeThemes, codeThemeRoot, { recursive: true });
cpSync(join(root, "src", "assets", "icons"), iconsRoot, {
  recursive: true,
});
const siteIconFolder = process.env.LEMMY_SITE_ICON_DIR;
if (siteIconFolder && existsSync(siteIconFolder)) {
  cpSync(siteIconFolder, iconsRoot, { recursive: true, force: true });
}
cpSync(
  join(root, "src", "assets", "symbols.svg"),
  join(assetsRoot, "symbols.svg"),
);

const availableThemes = [...builtInThemes];
if (extraThemesFolder && existsSync(extraThemesFolder)) {
  availableThemes.push(
    ...readdirSync(extraThemesFolder)
      .filter(name => name.endsWith(".css"))
      .map(name => name.slice(0, -4)),
  );
}
writeFileSync(
  join(publicRoot, "css", "themelist"),
  JSON.stringify([...new Set(availableThemes)]),
);

writeFileSync(
  join(publicRoot, "manifest.webmanifest"),
  JSON.stringify({
    name: process.env.LEMMY_SITE_NAME || "Lemmy",
    short_name:
      process.env.LEMMY_SITE_SHORT_NAME ||
      process.env.LEMMY_SITE_NAME ||
      "Lemmy",
    description:
      process.env.LEMMY_SITE_DESCRIPTION ||
      "A link aggregator and discussion platform",
    start_url: "/",
    scope: "/",
    display: "standalone",
    id: "/",
    background_color: process.env.LEMMY_SITE_BACKGROUND_COLOR || "#222222",
    theme_color: process.env.LEMMY_SITE_THEME_COLOR || "#222222",
    icons: [72, 96, 128, 144, 152, 192, 384, 512].map(size => ({
      src: `/assets/icons/icon-${size}x${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose: "any maskable",
    })),
    shortcuts: [
      { name: "Search", short_name: "Search", url: "/search" },
      { name: "Communities", short_name: "Communities", url: "/communities" },
      { name: "Create post", short_name: "Create post", url: "/create_post" },
    ],
  }),
);

writeFileSync(
  join(publicRoot, "robots.txt"),
  `User-Agent: *\nDisallow: /login\nDisallow: /login_reset\nDisallow: /signup\nDisallow: /settings\nDisallow: /create_community\nDisallow: /create_post\nDisallow: /create_private_message\nDisallow: /notifications\nDisallow: /setup\nDisallow: /admin\nDisallow: /installation\nDisallow: /password_change\nDisallow: /search\nDisallow: /modlog\nDisallow: /api\nCrawl-delay: 60\n`,
);

const securityExpires = new Date();
securityExpires.setFullYear(securityExpires.getFullYear() + 1);
writeFileSync(
  join(wellKnownRoot, "security.txt"),
  `Contact: https://github.com/misaka4e21/lemmyms-ui/security/advisories/new\nExpires: ${securityExpires.toISOString()}\n`,
);

if (!existsSync(resolve(publicRoot, "assets", "icons", "favicon.svg"))) {
  throw new Error("Vue public assets were not staged correctly.");
}
