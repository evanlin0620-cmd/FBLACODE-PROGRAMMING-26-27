import { defineConfig } from 'eslint/config'
import tseslint from '@electron-toolkit/eslint-config-ts'
import eslintConfigPrettier from '@electron-toolkit/eslint-config-prettier'
import eslintPluginReact from 'eslint-plugin-react'
import eslintPluginReactHooks from 'eslint-plugin-react-hooks'
import eslintPluginReactRefresh from 'eslint-plugin-react-refresh'

export default defineConfig(
  { ignores: ['**/node_modules', '**/dist', '**/out'] },
  tseslint.configs.recommended,
  eslintPluginReact.configs.flat.recommended,
  eslintPluginReact.configs.flat['jsx-runtime'],
  {
    settings: {
      react: {
        version: 'detect'
      }
    }
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': eslintPluginReactHooks,
      'react-refresh': eslintPluginReactRefresh
    },
    rules: {
      ...eslintPluginReactHooks.configs.recommended.rules,
      ...eslintPluginReactRefresh.configs.vite.rules
    }
  },
  {
    // Vendored shadcn components and test helpers: their return types are obvious and adding them is churn.
    files: ['src/renderer/src/components/ui/**', 'tests/**'],
    rules: { '@typescript-eslint/explicit-function-return-type': 'off' }
  },
  {
    // These export a hook, a helper or a style variant beside their component. The cost is a full reload
    // instead of a hot one when that file changes; splitting them would only move code around.
    files: ['src/renderer/src/components/{form,ui/button,ui/tabs}.tsx', 'src/renderer/src/lib/session.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' }
  },
  eslintConfigPrettier,
  // Lint reports mistakes, not layout: thousands of formatting warnings hid the real ones.
  { rules: { 'prettier/prettier': 'off' } }
)
