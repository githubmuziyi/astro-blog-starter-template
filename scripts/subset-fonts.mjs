import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import subsetFont from "subset-font";

const fontName = "TsangerJinKai04-W03";
const sourceFont = new URL(`../public/fonts/${fontName}.ttf`, import.meta.url);
const ignoredTags = new Set(["head", "script", "style", "svg", "template"]);
// Keep this character set in sync with the smaller face in BaseHead.astro.
const baseCharacters = new Set([
	...Array.from({ length: 0x100 }, (_, codePoint) => String.fromCodePoint(codePoint)),
	..."，城主大人",
]);

function collectCharacters(node, characters) {
	if (ignoredTags.has(node.nodeName)) return;
	if (node.nodeName === "#text") {
		for (const character of node.value) characters.add(character);
	}
	for (const child of node.childNodes ?? []) collectCharacters(child, characters);
}

/** @returns {import('astro').AstroIntegration} */
export default function subsetFonts() {
	return {
		name: "site-fonts",
		hooks: {
			"astro:build:done": async ({ dir, logger }) => {
				const outDir = fileURLToPath(dir);
				const contentCharacters = new Set();
				const files = await readdir(outDir, { recursive: true });
				for (const file of files) {
					if (!file.endsWith(".html")) continue;
					const page = await readFile(join(outDir, file), "utf8");
					collectCharacters(parse(page), contentCharacters);
				}
				for (const character of baseCharacters) contentCharacters.delete(character);

				const font = await readFile(sourceFont);
				const fontDir = join(outDir, "fonts");
				await mkdir(fontDir, { recursive: true });
				for (const [name, characters] of [["base", baseCharacters], ["content", contentCharacters]]) {
					const text = [...characters].sort().join("");
					const result = await subsetFont(font, text, {
						targetFormat: "woff2",
						preserveNameIds: [0, 7, 8, 9, 11, 13, 14],
					});
					await writeFile(join(fontDir, `${fontName}-${name}.woff2`), result);
					logger.info(`${fontName}-${name}.woff2 (${result.length} bytes)`);
				}
			},
		},
	};
}
