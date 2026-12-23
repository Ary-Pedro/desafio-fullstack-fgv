import { execFileSync } from "node:child_process";

// Único banco que os testes recriam e consultam. Nunca usar outro nome aqui.
export const BANCO_E2E = "VendasE2E";
const SERVIDOR = "(localdb)\\MSSQLLocalDB";

export function sqlcmd(args: string[]): string {
  return execFileSync("sqlcmd", ["-S", SERVIDOR, "-E", "-b", "-l", "60", ...args], { encoding: "utf8" });
}

export const sqlE2E = (comando: string) => sqlcmd(["-d", BANCO_E2E, "-Q", comando]);
