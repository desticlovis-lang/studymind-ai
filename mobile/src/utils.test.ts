import assert from "node:assert/strict";
import { frDate, greeting, initials, percent, tone } from "./utils";

assert.equal(initials("  marie  curie  "), "MC");
assert.equal(initials("Ali"), "A");
assert.equal(initials(""), "");
assert.equal(initials("a b c"), "AB");
assert.equal(percent(7, 10), 70);
assert.equal(percent(1, 3), 33);
assert.equal(percent(5, 0), 0);
assert.deepEqual([100, 70, 69, 40, 39, 0].map(tone), ["ok", "ok", "warn", "warn", "bad", "bad"]);
assert.equal(greeting(9), "Bonjour");
assert.equal(greeting(18), "Bonsoir");
assert.equal(greeting(3), "Bonsoir");
assert.equal(frDate("2026-11-27T10:00:00"), "27/11/2026");
console.log("utils: tous les tests passent ✔");
