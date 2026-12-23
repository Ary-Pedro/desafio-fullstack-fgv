import path from "node:path";
import { BANCO_E2E as BANCO, sqlcmd } from "./banco";

const SCHEMA = path.resolve(__dirname, "..", "..", "..", "api", "db", "schema.sql");

// Recria o banco dos testes antes de começar.
// A API já está no ar neste momento, mas só se conecta ao banco na primeira consulta.
export default async function globalSetup() {
  sqlcmd([
    "-Q",
    `IF DB_ID(N'${BANCO}') IS NOT NULL BEGIN ` +
      `ALTER DATABASE [${BANCO}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; ` +
      `DROP DATABASE [${BANCO}]; END; ` +
      `CREATE DATABASE [${BANCO}];`,
  ]);
  sqlcmd(["-d", BANCO, "-i", SCHEMA]);
}
