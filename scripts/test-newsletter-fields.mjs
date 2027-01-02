// Self-check for the signup form's Kit fields: node scripts/test-newsletter-fields.mjs
import assert from "node:assert/strict";
import { cleanFields } from "../functions/api/newsletter-subscribe.js";

assert.deepEqual(
  cleanFields({ pittsburgh: "yes", utm_source: "instagram", utm_medium: "social", utm_campaign: "restart-2027", utm_content: "bio" }),
  { pittsburgh_area: "yes", utm_source: "instagram", utm_medium: "social", utm_campaign: "restart-2027", utm_content: "bio" }
);
assert.deepEqual(cleanFields({ pittsburgh: "no" }), { pittsburgh_area: "no" });
assert.deepEqual(cleanFields({}), {}, "blank answer and no tags send nothing");
assert.deepEqual(cleanFields({ pittsburgh: "maybe", utm_source: "<script>", utm_medium: "x".repeat(65) }), {}, "bad values dropped");
assert.deepEqual(cleanFields({ utm_source: " Instagram " }), { utm_source: "instagram" }, "trimmed and lower-cased");
assert.deepEqual(cleanFields({ utm_source: ["instagram"], email: "a@b.c" }), {}, "non-strings and other keys ignored");
console.log("newsletter fields: ok");
