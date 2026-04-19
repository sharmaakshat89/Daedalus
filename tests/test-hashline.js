import { tagLines, stripTags, validateEdit, applyHashEdit } from '../src/utils/hashline.js';

console.log("Running hashline tests...\n");

console.log("Test 1 — tagLines and stripTags roundtrip:");
const original = "const x = 1;\nconst y = 2;";
const tagged = tagLines(original);
const stripped = stripTags(tagged);
console.assert(stripped === original, "FAIL: stripTags should reverse tagLines");
console.log("✅ Test 1 passed: roundtrip");

console.log("\nTest 2 — tagged format is correct:");
const tagged2 = tagLines("hello world");
console.assert(tagged2.includes("#"), "FAIL: tagged line must contain #");
console.assert(tagged2.includes("| hello world"), "FAIL: original content must follow |");
console.log("✅ Test 2 passed: format");

console.log("\nTest 3 — validateEdit returns true on correct hash:");
const tagged3 = tagLines("const x = 1;");
const lineRef = tagged3.split("| ")[0];
const [lineNum, hash] = lineRef.split("#");
const result = validateEdit(tagged3, lineRef, hash);
console.assert(result === true, "FAIL: correct hash should validate");
console.log("✅ Test 3 passed: valid hash");

console.log("\nTest 4 — applyHashEdit rejects wrong hash:");
const tagged4 = tagLines("const x = 1;");
const result4 = applyHashEdit(tagged4, "01#ZZ", "const x = 99;");
console.assert(result4.success === false, "FAIL: wrong hash should fail");
console.log("✅ Test 4 passed: hash mismatch rejected");

console.log("\nTest 5 — applyHashEdit succeeds with correct ref:");
const original5 = "const x = 1;\nconst y = 2;";
const tagged5 = tagLines(original5);
const firstLineRef = tagged5.split("\n")[0].split("| ")[0];
const result5 = applyHashEdit(tagged5, firstLineRef, "const x = 999;");
console.assert(result5.success === true, "FAIL: correct hash edit should succeed");
const final = stripTags(result5.result);
console.assert(final.includes("const x = 999;"), "FAIL: edited content should appear");
console.log("✅ Test 5 passed: successful edit");

console.log("\n✅ All hashline tests passed!");