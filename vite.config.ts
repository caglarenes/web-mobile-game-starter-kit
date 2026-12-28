import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite-plus';

// SvelteKit 3: there is no svelte.config.js any more (the build fails if one exists).
// All SvelteKit + vite-plugin-svelte options are passed to the `sveltekit()` plugin here.
export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode ($state / $derived / $effect) for app code, not for libraries.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// One HTML file per page, see src/routes/+layout.ts. Unknown addresses get 404.html, which
			// also starts the app. Capacitor loads index.html.
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: '404.html',
				precompress: false,
				strict: true
			}),
			// Full paths, because the apps answer every address with index.html.
			paths: { relative: false }
		})
	],
	server: {
		host: true
	},
	build: {
		target: 'es2022',
		// Most licenses ask apps to pass on their text: this collects those of the bundled packages.
		license: { fileName: 'licenses.md' }
	},
	lint: {
		ignorePatterns: ['build/**', '.svelte-kit/**', 'android/**', 'ios/**']
	},
	fmt: {
		ignorePatterns: [
			'build/**',
			'.svelte-kit/**',
			'android/**',
			'ios/**',
			'pnpm-lock.yaml',
			'**/*.md'
		],
		useTabs: true,
		singleQuote: true,
		trailingComma: 'none',
		sortPackageJson: false
	},
	test: {
		include: ['src/**/*.test.ts']
	},
	run: {
		tasks: {
			// `pnpm ready`: everything that should pass before a commit. Vite+ remembers which files
			// each step has read and replays the steps whose files have not changed.
			verify: [
				'svelte-kit sync',
				'vp fmt --check',
				'vp lint',
				'svelte-check --tsconfig ./tsconfig.json',
				'vp test',
				'vp build'
			]
		}
	}
});
