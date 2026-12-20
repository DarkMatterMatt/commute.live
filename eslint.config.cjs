const { fixupConfigRules, fixupPluginRules } = require("@eslint/compat");
const { FlatCompat } = require("@eslint/eslintrc");
const js = require("@eslint/js");
const stylistic = require("@stylistic/eslint-plugin");
const typescriptEslint = require("@typescript-eslint/eslint-plugin");
const tsParser = require("@typescript-eslint/parser");
const _import = require("eslint-plugin-import");

const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all,
});

module.exports = [{
    ignores: [".eslintrc.*"],
}, ...fixupConfigRules(compat.extends(
    "eslint:recommended",
    "plugin:@typescript-eslint/eslint-recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:import/typescript",
)).map(config => ({
    ...config,
    languageOptions: {
        globals: {},
        parser: tsParser,
        parserOptions: {
            project: "tsconfig.json",
        },
    },
    plugins: {
        "@stylistic": stylistic,
        "@typescript-eslint": fixupPluginRules(typescriptEslint),
        "import": fixupPluginRules(_import),
    },
    settings: {
        "import/parsers": {
            "@typescript-eslint/parser": [".ts", ".tsx"],
        },
        "import/resolver": {
            typescript: {
                project: ["tsconfig.json", "package/tsconfig.json"],
            },
            node: {
                project: ["tsconfig.json", "package/tsconfig.json"],
            },
        },
    },
    rules: {
        "array-bracket-spacing": ["warn", "never"],
        "arrow-parens": ["warn", "as-needed"],
        "arrow-spacing": "warn",
        "@typescript-eslint/await-thenable": "error",
        "brace-style": "off",
        "@stylistic/brace-style": ["warn", "stroustrup"],
        "comma-dangle": "off",
        "@stylistic/comma-dangle": ["warn", "always-multiline"],
        "comma-spacing": "off",
        "@stylistic/comma-spacing": "warn",
        "@typescript-eslint/consistent-type-exports": ["warn"],
        "@typescript-eslint/consistent-type-imports": ["warn"],
        "eqeqeq": ["error", "smart"],
        "@stylistic/indent": ["warn", 4, {
            SwitchCase: 1,
        }],
        "key-spacing": "warn",
        "keyword-spacing": "warn",
        "max-len": ["warn", {
            code: 120,
            comments: 100,
            ignorePattern: "^\\s*import.*from.*;$", // ignore long imports
        }],
        "no-duplicate-imports": "warn",
        "@typescript-eslint/no-explicit-any": "off",
        "@typescript-eslint/no-inferrable-types": ["warn", {
            ignoreParameters: true,
        }],
        "no-mixed-operators": "error",
        "no-trailing-spaces": "warn",
        "@typescript-eslint/no-unused-vars": ["warn", {
            argsIgnorePattern: "^_+",
            caughtErrors: "none",
            varsIgnorePattern: "^_+",
        }],
        "object-curly-newline": ["warn", {
            consistent: true,
        }],
        "object-curly-spacing": ["warn", "always"],
        "operator-linebreak": ["warn", "before"],
        "import/order": ["warn", {
            alphabetize: {
                order: "asc",
                caseInsensitive: true,
            },
            groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
            pathGroups: [{
                pattern: "@commutelive/**",
                group: "internal",
                position: "before",
            }, {
                pattern: "~/**",
                group: "internal",
            }],
        }],
        "prefer-destructuring": "warn",
        "prefer-template": "warn",
        "quotes": "off",
        "@stylistic/quotes": ["warn", "double", {
            avoidEscape: true,
        }],
        "quote-props": ["warn", "consistent-as-needed"],
        "semi": ["warn", "always"],
        "sort-imports": ["warn", {
            ignoreCase: true,
            ignoreDeclarationSort: true,
        }],
    },
}))];
