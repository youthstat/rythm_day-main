import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'legacy-server/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
