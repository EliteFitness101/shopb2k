#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const files = [
  "GEMINI.md",
  "README.md",
  "package.json",
  "config/omni-credential-registry.json",
  "docs/ops/ECOSYSTEM_OPERATING_CONTRACT.md",
  "src/routes/api/internal/chatb2k/gemini-orchestrator.ts",
  "src/routes/api/internal/chatb2k/github-app.ts",
  "supabase/functions/chatb2k-mcp/index.ts",
];
const checked = [];
const sections = [];
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > 60000) continue;
  checked.push(file);
  sections.push(`===== ${file} =====\n${fs.readFileSync(file, "utf8")}`);
}
const prompt = [
  "Perform a READ-ONLY repository audit. Do not edit files, call external infrastructure, infer live deployment state, or claim provider permissions that are not evidenced in the checked-out files.",
  "Distinguish repository configuration from runtime verification. Flag missing evidence and stale/inconsistent integration contracts.",
  "Return a JSON object with checked_files, configuration_findings, missing_evidence, risks, next_actions. Each must be an array of strings.",
  sections.join("\n\n"),
].join("\n\n");

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  const blocked = {
    status: "blocked",
    provider: "openai-responses-api",
    reason: "OPENAI_API_KEY GitHub Actions secret is not configured; Gemini provider quota was exhausted.",
    checked_files: checked,
    configuration_findings: [],
    missing_evidence: ["A provider with available audit quota is required to complete the repository audit."],
    risks: ["No runtime infrastructure verification was performed by this repository-only fallback."],
    next_actions: ["Add OPENAI_API_KEY as a GitHub Actions secret or restore Gemini API quota, then rerun the audit."],
  };
  fs.writeFileSync("gemini-audit.json", JSON.stringify(blocked, null, 2));
  process.exit(0);
}

const model = process.env.OPENAI_MODEL || "gpt-6.2-astra";
const schema = {
  type: "object",
  properties: {
    checked_files: { type: "array", items: { type: "string" } },
    configuration_findings: { type: "array", items: { type: "string" } },
    missing_evidence: { type: "array", items: { type: "string" } },
    risks: { type: "array", items: { type: "string" } },
    next_actions: { type: "array", items: { type: "string" } },
  },
  required: ["checked_files", "configuration_findings", "missing_evidence", "risks", "next_actions"],
  additionalProperties: false,
};
const response = await fetch("https://api.openai.com/v1/responses", {
  method: "POST",
  headers: {
    authorization: `Bearer ${apiKey}`,
    "content-type": "application/json",
  },
  body: JSON.stringify({
    model,
    input: prompt,
    text: { format: { type: "json_schema", name: "chatb2k_ecosystem_audit", strict: true, schema } },
  }),
});
const raw = await response.text();
if (!response.ok) {
  const blocked = {
    status: "blocked",
    provider: "openai-responses-api",
    model,
    reason: `OpenAI Responses API returned HTTP ${response.status}.`,
    checked_files: checked,
    configuration_findings: [],
    missing_evidence: ["The fallback provider did not complete the audit."],
    risks: [raw.slice(0, 1000)],
    next_actions: ["Check OpenAI API project access, billing and model availability, then rerun."],
  };
  fs.writeFileSync("gemini-audit.json", JSON.stringify(blocked, null, 2));
  process.exit(0);
}
const envelope = JSON.parse(raw);
const text = envelope.output?.flatMap((item) => item.content ?? []).find((item) => item.type === "output_text")?.text;
if (!text) throw new Error("OpenAI Responses API returned no output_text.");
const audit = JSON.parse(text);
audit.status = "complete";
audit.provider = "openai-responses-api";
audit.model = model;
audit.checked_files = [...new Set([...(audit.checked_files ?? []), ...checked])];
fs.writeFileSync("gemini-audit.json", JSON.stringify(audit, null, 2));
