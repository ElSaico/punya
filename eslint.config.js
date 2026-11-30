import prettier from 'eslint-config-prettier';
import js from '@eslint/js';
import storybook from 'eslint-plugin-storybook';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
	includeIgnoreFile(new URL('.gitignore', import.meta.url).pathname),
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
			'no-undef': 'off'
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
