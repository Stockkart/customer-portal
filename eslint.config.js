import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import eslintConfigPrettier from 'eslint-config-prettier';

// Guard rails carried over from inventory-platform's eslint.config.mjs.

const bannedNativeHtmlTags = [
  'div',
  'span',
  'p',
  'button',
  'input',
  'select',
  'textarea',
  'table',
  'form',
  'label',
  'a',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
];

const bannedNativeHtmlSyntaxRules = bannedNativeHtmlTags.map((tag) => ({
  selector: `JSXOpeningElement[name.name="${tag}"]`,
  message: `Use @inventory-platform/ui-kit primitives instead of native <${tag}>.`,
}));

/** No native dropdown anywhere, ui-kit included: use ui-kit `Select`. */
const nativeDropdownBan = ['select', 'datalist'].map((tag) => ({
  selector: `JSXOpeningElement[name.name="${tag}"]`,
  message: `No native <${tag}> dropdowns: use ui-kit Select.`,
}));

const cssModuleImportBan = {
  selector: 'ImportDeclaration[source.value=/\\.module\\.css$/]',
  message:
    'CSS modules are only allowed inside ui-kit. Use @inventory-platform/ui-kit patterns/props or inline styles.',
};

export default tseslint.config(
  {
    ignores: ['build/**', 'dist/**', 'coverage/**', '.react-router/**', 'node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  // Everything outside ui-kit: no native dropdowns, no CSS modules.
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    ignores: ['src/shared/ui-kit/**'],
    rules: {
      'no-restricted-syntax': ['error', ...nativeDropdownBan, cssModuleImportBan],
    },
  },
  // Feature code and the shell compose ui-kit primitives only (no native HTML tags).
  {
    files: ['src/guest/**/*.{ts,tsx}', 'src/shared/shell/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...bannedNativeHtmlSyntaxRules, cssModuleImportBan],
    },
  },
  {
    files: ['src/shared/ui-kit/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...nativeDropdownBan],
    },
  },
  eslintConfigPrettier,
);
