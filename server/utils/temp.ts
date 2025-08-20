import os from "os";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export function createTempDir(prefix = "mern-agent-"): string {
  const tmproot = os.tmpdir();
  const dir = path.join(tmproot, `${prefix}${uuidv4()}`);
  fs.mkdirSync(dir);
  return dir;
}
