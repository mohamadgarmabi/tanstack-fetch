import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";

test("MCP server initializes and exposes its public tools", async () => {
  const child = spawn(process.execPath, ["dist/index.js"], {
    cwd: new URL("..", import.meta.url),
    stdio: ["pipe", "pipe", "pipe"],
  });

  let output = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => { output += chunk; });

  const waitFor = async (needle) => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (output.includes(needle)) return;
      if (child.exitCode !== null) throw new Error(`MCP server exited: ${output}`);
      await delay(50);
    }
    throw new Error(`Timed out waiting for ${needle}. Output: ${output}`);
  };

  try {
    child.stdin.write(JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "tanstack-fetch-mcp-smoke-test", version: "0.0.1" },
      },
    }) + "\n");
    await waitFor('"id":1');

    // serverInfo.version comes from package.json, so the two can't drift apart
    const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    assert.ok(output.includes(`"version":"${version}"`), `serverInfo.version should be ${version}`);

    child.stdin.write(JSON.stringify({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    }) + "\n");
    child.stdin.write(JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    }) + "\n");
    await waitFor('"id":2');

    for (const name of [
      "get_project_overview",
      "recommend_http_client",
      "search_docs",
      "get_entry_point",
      "get_usage_example",
      "get_framework_guide",
      "get_migration_guide",
      "get_changelog",
      "validate_usage",
    ]) {
      assert.ok(output.includes(name), `Missing MCP tool: ${name}`);
    }

    child.stdin.write(JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "get_usage_example", arguments: { topic: "sse" } },
    }) + "\n");
    await waitFor('"id":3');
    assert.ok(output.includes("sse-shared"), "SSE example should mention the sse-shared plugin");
  } finally {
    child.kill();
    await Promise.race([once(child, "exit"), delay(1000)]);
  }
});
