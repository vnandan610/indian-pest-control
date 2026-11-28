import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("Firestore rules deny direct public and admin enquiry mutations", () => {
  const rules = fs.readFileSync(
    new URL("../firestore.rules", import.meta.url),
    "utf8",
  );
  assert.match(rules, /allow create, update, delete: if false/);
  assert.match(rules, /allow read: if admin\(\)/);
  assert.match(rules, /request\.auth\.token\.admin == true/);
});

test("Quote records deny direct client writes", () => {
  const rules = fs.readFileSync(
    new URL("../firestore.rules", import.meta.url),
    "utf8",
  );
  assert.match(rules, /match \/quotes\/\{quoteId\}/);
  assert.match(rules, /allow create, update, delete: if false/);
});

test("Storage rules deny direct public enquiry photo writes", () => {
  const rules = fs.readFileSync(
    new URL("../storage.rules", import.meta.url),
    "utf8",
  );
  assert.match(rules, /allow write: if false/);
  assert.match(rules, /enquiry-photos/);
});
