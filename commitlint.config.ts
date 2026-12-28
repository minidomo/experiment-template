export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [2, 'always', ['example', 'tool-log']],
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
  },
};
