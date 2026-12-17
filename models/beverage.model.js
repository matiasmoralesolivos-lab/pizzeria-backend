
import { pool } from "../config/db.js";

const getBeverages = async () => {
  const query = `
    SELECT
      id,
      name,
      description AS "desc",
      category,
      img,
      price
    FROM beverages
    WHERE active = TRUE
    ORDER BY id;
  `;

  const { rows } = await pool.query(query);

  return rows;
};

const getBeverage = async (id) => {
  const query = `
    SELECT
      id,
      name,
      description AS "desc",
      category,
      img,
      price
    FROM beverages
    WHERE id = $1 AND active = TRUE;
  `;

  const { rows } = await pool.query(query, [id]);

  return rows[0];
};

export const beverageModel = {
  getBeverages,
  getBeverage,
};
