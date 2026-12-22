import { randomBytes, pbkdf2Sync } from "node:crypto";
const input = [];
for await (const chunk of process.stdin) input.push(chunk);
const password = Buffer.concat(input).toString().trimEnd();
if (password.length < 14) throw Error("새 비밀번호는 14자 이상 필요합니다.");
const salt = randomBytes(24).toString("hex");
console.log(
  salt + ":" + pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex"),
);
