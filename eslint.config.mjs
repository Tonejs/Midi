// @ts-check
import stylistic from "@stylistic/eslint-plugin";
import noOnlyTests from "eslint-plugin-no-only-tests";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unusedImports from "eslint-plugin-unused-imports";
import tseslint from "typescript-eslint";

/** @type {import("typescript-eslint").ConfigWithExtends} */
const customConfig = {
	files: ["**/*.js", "**/*.cjs", "**/*.mjs", "**/*.ts"],
	plugins: {
		"@stylistic": stylistic,
		"simple-import-sort": simpleImportSort,
		"unused-imports": unusedImports,
		"no-only-tests": noOnlyTests,
	},
	rules: {
		"@typescript-eslint/array-type": "off",
		"@typescript-eslint/ban-ts-comment": "off",
		"no-only-tests/no-only-tests": "error",
		curly: ["error", "all"],
		"@stylistic/dot-location": ["error", "property"],
		"dot-notation": ["error"],
		"@stylistic/eol-last": ["error", "always"],
		eqeqeq: ["error"],
		"@typescript-eslint/explicit-function-return-type": "off",
		"@typescript-eslint/explicit-member-accessibility": "off",
		"@stylistic/linebreak-style": ["error", "unix"],
		"no-cond-assign": ["error", "always"],
		"no-console": [
			"error",
			{
				allow: ["warn"],
			},
		],
		"@typescript-eslint/no-empty-function": "off",
		"@typescript-eslint/no-empty-object-type": [
			"error",
			{
				allowInterfaces: "always",
			},
		],
		"@typescript-eslint/no-explicit-any": "off",
		"no-lonely-if": ["error"],
		"no-shadow": "error",
		"no-throw-literal": ["error"],
		"no-unmodified-loop-condition": ["error"],
		"no-unneeded-ternary": ["error"],
		"@typescript-eslint/no-unused-vars": "off",
		"@typescript-eslint/no-use-before-define": "off",
		"no-useless-call": ["error"],
		"no-var": "error",
		"prefer-arrow-callback": "error",
		"prefer-rest-params": "off",
		"@stylistic/quote-props": ["error", "as-needed"],
		"@stylistic/quotes": [
			"error",
			"double",
			{
				avoidEscape: true,
			},
		],
		"sort-imports": "off",
		"simple-import-sort/imports": "error",
		"simple-import-sort/exports": "error",
		"@stylistic/spaced-comment": [
			"error",
			"always",
			{
				line: {
					exceptions: ["-"],
				},
				block: {
					balanced: true,
				},
			},
		],
		"unused-imports/no-unused-imports": "error",
		"unused-imports/no-unused-vars": [
			"warn",
			{
				vars: "all",
				varsIgnorePattern: "^_",
				args: "after-used",
				argsIgnorePattern: "^_",
			},
		],
	},
};

export default tseslint.config(
	tseslint.configs.recommended,
	customConfig,
	{
		files: ["./test/**/*.ts"],
		rules: {
			"@typescript-eslint/no-unused-expressions": "off",
			"unused-imports/no-unused-vars": "off",
		},
	},
	{
		name: "globally-ignored-files",
		ignores: [
			"**/node_modules",
			"build/**",
			"coverage/**",
			"dist/**",
			"docs/**",
		],
	}
);
