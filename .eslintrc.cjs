module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:jsx-a11y/recommended',
    'prettier',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaFeatures: {
      jsx: true,
    },
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['react', '@typescript-eslint', 'react-hooks', 'jsx-a11y'],
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
    'jsx-a11y/anchor-is-valid': 'warn',
    // `Input` es nuestra casilla: sin esto un <label> que la envuelve parece suelto.
    'jsx-a11y/label-has-associated-control': ['error', { controlComponents: ['Input'], depth: 3 }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
  },
  settings: {
    react: {
      version: 'detect',
    },
  },
  overrides: [
    {
      // Las pruebas arman dobles de Supabase a mano (objetos que imitan la
      // cadena .from().select().eq()...): tiparlos entero no protege de nada y
      // tapaba con ruido los avisos del código de verdad.
      files: ['src/**/__tests__/**', 'src/setupTests.ts'],
      rules: { '@typescript-eslint/no-explicit-any': 'off' },
    },
  ],
  // `supabase/functions` corre en Deno, no en el navegador: usa `Deno.serve` e
  // importa por URL, y no está en el tsconfig del frontend. Lintearlo acá solo
  // produce ruido sobre un archivo que este eslint no puede entender.
  ignorePatterns: [
    'dist', 'node_modules', '*.config.js', '*.config.ts', '_descartado',
    'supabase/functions',
  ],
}
