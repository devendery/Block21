import next from "eslint-config-next";
import coreWebVitals from "eslint-config-next/core-web-vitals";
import boundaries from "eslint-plugin-boundaries";
import importPlugin from "eslint-plugin-import";

export default [
  ...next,
  ...coreWebVitals,
  {
    plugins: {
      boundaries,
      import: importPlugin
    },
    settings: {
      "boundaries/dependency-nodes": ["import"],
      "boundaries/include": [
        "game-client/**/*",
        "components/game/**/*",
        "lib/game/**/*",
        "lib/ecs/**/*",
        "server/src/**/*",
        "shared/**/*"
      ],
      "boundaries/elements": [
        { type: "schema", mode: "full", pattern: "shared/schemas/**/*" },
        { type: "shared-types", mode: "full", pattern: "shared/types/**/*" },
        { type: "shared-utils", mode: "full", pattern: "shared/utils/**/*" },
        { type: "shared", mode: "full", pattern: "shared/**/*" },

        { type: "server", mode: "full", pattern: "server/src/**/*" },

        { type: "core", mode: "full", pattern: "lib/game/core/**/*" },

        { type: "ecs-orchestrator", mode: "full", pattern: "lib/ecs/ECSOrchestrator.ts" },
        { type: "ecs-system", mode: "full", pattern: "lib/ecs/systems/**/*" },
        { type: "ecs-infra", mode: "full", pattern: "lib/ecs/*.ts" },
        { type: "ecs", mode: "full", pattern: "lib/ecs/**/*" },

        {
          type: "client",
          mode: "full",
          pattern: [
            "app/play/**/*",
            "components/game/**/*",
            "lib/game/client/**/*",
            "game-client/**/*"
          ]
        }
      ]
    },
    rules: {
      "boundaries/no-private": "off",
      "boundaries/no-unknown": "error",
      "boundaries/no-unknown-files": "error",
      "boundaries/element-types": [
        "error",
        {
          default: "disallow",
          message: "${file.type} cannot import ${dependency.type}",
          rules: [
            { from: "schema", allow: ["schema", "shared-types"] },
            { from: "shared-types", allow: ["shared-types"] },
            { from: "shared-utils", allow: ["shared-types", "shared-utils"] },
            { from: "shared", allow: ["shared", "shared-types", "shared-utils", "schema"] },

            { from: "core", allow: ["core", "shared", "shared-types", "shared-utils", "schema"] },

            { from: "ecs-orchestrator", allow: ["ecs-orchestrator", "ecs-infra", "ecs-system", "core", "shared", "shared-types", "shared-utils", "schema"] },
            { from: "ecs-infra", allow: ["ecs-infra", "core", "shared", "shared-types", "shared-utils", "schema"] },
            { from: "ecs-system", allow: ["ecs-infra", "core", "shared", "shared-types", "shared-utils", "schema"] },
            { from: "ecs", allow: ["ecs", "ecs-infra", "ecs-orchestrator", "core", "shared", "shared-types", "shared-utils", "schema"] },

            { from: "server", allow: ["server", "ecs", "ecs-infra", "ecs-orchestrator", "core", "shared", "shared-types", "shared-utils", "schema"] },

            { from: "client", allow: ["client", "core", "shared", "shared-types", "shared-utils", "schema"] }
          ]
        }
      ],
      "import/no-cycle": "error",
      "import/no-duplicates": "error"
    }
  },
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "react/jsx-no-comment-textnodes": "off",
      "react-hooks/exhaustive-deps": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/unsupported-syntax": "off",
      "@next/next/no-img-element": "off",
      "import/no-anonymous-default-export": "off"
    }
  }
];
