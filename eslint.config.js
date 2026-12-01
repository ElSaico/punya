import prettier from 'eslint-config-prettier';
import js from '@eslint/js';
import storybook from 'eslint-plugin-storybook';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import { fileURLToPath } from 'node:url';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
	includeIgnoreFile(fileURLToPath(new URL('.gitignore', import.meta.url))),
	{ ignores: ['.scratch/', '**/worker-configuration.d.ts'] },
	js.configs.recommended,
	ts.configs.recommendedTypeChecked,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	storybook.configs['flat/recommended'],
	{
		languageOptions: {
			parserOptions: { projectService: true },
			globals: { ...globals.node }
		},
		rules: {
			// TypeScript already checks undefined identifiers.
			'no-undef': 'off',
			// Allows omitting a key by destructuring it out: `const { omitted, ...rest } = object`.
			'@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }]
		}
	},
	{
		files: ['packages/web/**'],
		languageOptions: { globals: { ...globals.browser } }
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		files: ['*.js', '*.config.{js,ts}', 'packages/*/*.config.{js,ts}', '**/.storybook/**'],
		...ts.configs.disableTypeChecked
	}
);
