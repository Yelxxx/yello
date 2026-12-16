const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'widgets/ios/*', 'supabase/functions/*', 'public/sw.js'],
  },
]);
