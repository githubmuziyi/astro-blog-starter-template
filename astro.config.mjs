// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import subsetFonts from "./scripts/subset-fonts.mjs";

import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
	site: "https://gogoda.top/",
	integrations: [mdx(), sitemap(), subsetFonts()],
	adapter: cloudflare({
		platformProxy: {
			enabled: true,
		},
	}),
});
