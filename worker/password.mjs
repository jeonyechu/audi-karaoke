import { randomBytes, pbkdf2Sync } from "node:crypto";
const input = [];
for await (const chunk of process.stdin) input.push(chunk);
// Accept the single line ending added by shell input.
const password = Buffer.concat(input).toString().replace(/\r?\n$/, "");
if (/\s/.test(password) || password.length < 20 || password.length > 256)
  throw Error("새 비밀번호는 20~256자 필요합니다.");
const salt = randomBytes(24).toString("hex");
console.log(
  salt + ":" + pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex"),
);
