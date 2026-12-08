import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Names starting with _ are deliberately unused (e.g. fields dropped by destructuring).
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
    },
  },
  // .claude/ holds local copies of the project made by Claude sessions.
  globalIgnores([".next/**", "out/**", "build/**", ".claude/**", "next-env.d.ts"]),
]);
