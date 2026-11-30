import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchProjects } from "../src/data/microcms.ts";

const project = { id: "example", title: "Example", description: "Description", skills: ["Astro", "TypeScript"], image: { url: "https://images.microcms-assets.io/assets/example.png" } };

test("fetches all pages, authenticates and maps fields", async () => {
  const original = globalThis.fetch;
  const offsets: string[] = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    offsets.push(url.searchParams.get("offset")!);
    assert.equal(url.origin, "https://example.microcms.io");
    assert.equal(url.searchParams.get("orders"), "-createdAt");
    assert.equal(new Headers(init?.headers).get("X-MICROCMS-API-KEY"), "test-key");
    return Response.json({ contents: [{ ...project, id: offsets.length === 1 ? "one" : "two" }], totalCount: 2 });
  };
  try {
    const result = await fetchProjects("example", "test-key");
    assert.deepEqual(offsets, ["0", "1"]);
    assert.equal(result[0].slug, "one");
    assert.deepEqual(result[0].tags, ["Astro", "TypeScript"]);
    assert.equal(result[1].image?.url, project.image.url);
  } finally { globalThis.fetch = original; }
});

test("rejects invalid data and API failures", async () => {
  const original = globalThis.fetch;
  try {
    await assert.rejects(fetchProjects("bad.domain", "key"), /service domain/);
    globalThis.fetch = async () => new Response(null, { status: 401 });
    await assert.rejects(fetchProjects("example", "key"), /401/);
    for (const contents of [
      [{ ...project, url: "javascript:alert(1)" }],
      [{ ...project, id: "../bad" }],
      [{ ...project, image: { url: "https://evil.example/image.png" } }],
      [{ ...project, title: null }],
      [project, project],
    ]) {
      globalThis.fetch = async () => Response.json({ contents, totalCount: contents.length });
      await assert.rejects(fetchProjects("example", "key"));
    }
    globalThis.fetch = async () => Response.json({ contents: [], totalCount: 1 });
    await assert.rejects(fetchProjects("example", "key"), /incomplete/);
    globalThis.fetch = async () => Response.json({ contents: [], totalCount: 0 });
    assert.deepEqual(await fetchProjects("example", "key"), []);
  } finally { globalThis.fetch = original; }
});

test("maps multiple-select skills", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ contents: [{ ...project, skills: ["React", "TypeScript"] }], totalCount: 1 });
  try {
    const result = await fetchProjects("example", "key");
    assert.deepEqual(result[0].tags, ["React", "TypeScript"]);
    globalThis.fetch = async () => Response.json({ contents: [{ ...project, skills: [123] }], totalCount: 1 });
    await assert.rejects(fetchProjects("example", "key"), /invalid skills/);
  } finally { globalThis.fetch = original; }
});
