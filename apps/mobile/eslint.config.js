const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  { ignores: ['dist/*', '.expo/*'] },
  {
    files: ['src/ui/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['@/features/*', '@/lib/supabase'] }],
    },
  },
  {
    // Only api files may talk to the backend.
    files: ['app/**', 'src/features/**/components/**', 'src/features/**/screens/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['@/lib/supabase', '@supabase/*'] }] },
  },
];
