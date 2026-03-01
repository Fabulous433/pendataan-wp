// @ts-check
/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  env: { node: true, es2022: true },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: './tsconfig.json',
    tsconfigRootDir: __dirname,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint', 'import'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended-type-checked',
  ],
  rules: {
    // Domain boundary enforcement:
    // @http/ layer must NOT import from @domain/ directly — go via service injection
    'import/no-restricted-paths': [
      'error',
      {
        zones: [
          {
            target: './src/http',
            from: './src/domain',
            message:
              'HTTP layer must not import domain directly. Inject services via Fastify plugins.',
          },
          {
            target: './src/domain',
            from: './src/http',
            message: 'Domain layer must not import HTTP layer.',
          },
          {
            target: './src/domain',
            from: './src/infrastructure',
            message:
              'Domain layer must not depend on infrastructure directly. Use repository interfaces from @core/.',
          },
        ],
      },
    ],
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': 'off',
  },
  ignorePatterns: ['dist/', 'node_modules/', '*.cjs'],
}
