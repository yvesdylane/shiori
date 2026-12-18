module.exports = {
  testEnvironment: 'node',
  transform: { '^.+\\.tsx?$': ['ts-jest', { tsconfig: { jsx: 'react-jsx', esModuleInterop: true, module: 'commonjs', moduleResolution: 'node', types: ['jest'] }, diagnostics: false }] },
  testMatch: ['**/__tests__/**/*.test.ts'],
};
