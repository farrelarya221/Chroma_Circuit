import ts from "typescript-eslint";
export default [
  ...ts.configs.recommended,
  {
    rules: {
      "prefer-const": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
];
