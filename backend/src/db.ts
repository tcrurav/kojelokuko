import { config } from "dotenv";
import { resolve } from "node:path";
import { Sequelize } from "sequelize";
config({ path: resolve(__dirname, "../../.env") });
export const db = new Sequelize(
  process.env.MYSQL_DATABASE || "pair_game",
  process.env.MYSQL_USER || "pair_game",
  process.env.MYSQL_PASSWORD || "",
  {
    dialect: "mysql",
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    logging: false,
  },
);
