import { test } from "node:test";
import assert from "node:assert/strict";
import { biome, BIOME_NAMES } from "../biomes.mjs";

test("the six biomes each have every colour, from 0 to 1", () => {
  assert.deepEqual(BIOME_NAMES, ["beach", "desert", "jungle", "volcanic", "arctic", "martian"]);
  for (const name of BIOME_NAMES) {
    const b = biome(name);
    assert.deepEqual(Object.keys(b), ["grass", "leaf", "rock", "sand", "snow", "fog", "sky", "sea", "shallow"]);
    for (const c of Object.values(b)) { assert.equal(c.length, 3); assert.ok(c.every((x) => x >= 0 && x <= 1)); }
  }
});

test("each call gives its own copy, and a wrong name is refused by name", () => {
  biome("beach").sea[0] = 9;
  assert.notEqual(biome("beach").sea[0], 9);
  assert.throws(() => biome("moon"), /no biome called moon; there are beach/);
  assert.throws(() => biome("toString"));
});
