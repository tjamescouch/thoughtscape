// Verifies Thoughtscape documentation & branding house rules across the repository:
//   1. Every fenced ```sel code block in Markdown has a matching ```math TeX equation block directly above it.
//   2. Studio/engine name Thoughtscape has zero misheard spelling variants.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

function walkMarkdown(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") continue;
    const full = join(dir, entry), st = statSync(full);
    if (st.isDirectory()) walkMarkdown(full, out);
    else if (entry.endsWith(".md")) out.push(full);
  }
  return out;
}

test("every ```sel code block in Markdown has a ```math TeX equation block directly above it", () => {
  const mdFiles = walkMarkdown(ROOT);
  const fenceRe = /```([^\n`]*)\n([\s\S]*?)```/g;
  const pairsByFile = new Map();

  for (const file of mdFiles) {
    const rel = relative(ROOT, file);
    const text = readFileSync(file, "utf8");
    const blocks = [];
    let m;
    while ((m = fenceRe.exec(text)) !== null) {
      blocks.push({
        lang: m[1].trim().toLowerCase(),
        body: m[2].trim(),
        start: m.index,
        end: m.index + m[0].length,
      });
    }
    let count = 0;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].lang !== "sel") continue;
      count++;
      const prev = blocks[i - 1];
      assert.ok(prev && prev.lang === "math", `${rel}: \`\`\`sel block #${count} must have a \`\`\`math TeX block directly above it`);
      const between = text.slice(prev.end, blocks[i].start);
      assert.equal(between.trim(), "", `${rel}: \`\`\`math block must be directly above \`\`\`sel block with no intervening prose`);
      assert.ok(prev.body.length > 5, `${rel}: \`\`\`math block above \`\`\`sel must be non-empty TeX`);
    }
    if (count > 0) pairsByFile.set(rel, count);
  }

  for (const required of [
    "README.md",
    "examples/README.md",
    "examples/island/product.md",
    "owl/components/island-world.md",
  ]) {
    assert.ok((pairsByFile.get(required) ?? 0) >= 1, `expected ${required} to include at least one TeX-above-SEL pair`);
  }
});

test("no misheard transcription variants of Thoughtscape appear in docs or source", () => {
  const badVariants = /\b(thought-scape|thoughtskate|thotscape|thoughtscope|thought-skate)\b/i;
  for (const file of walkMarkdown(ROOT)) {
    const rel = relative(ROOT, file);
    const text = readFileSync(file, "utf8");
    assert.equal(badVariants.test(text), false, `${rel} contains a misheard variant of Thoughtscape`);
  }
});
