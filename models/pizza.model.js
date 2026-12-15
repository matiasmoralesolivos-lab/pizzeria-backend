
import { pool } from "../config/db.js";

const getPizzas = async () => {
  const query = `
    SELECT
      id,
      name,
      description AS "desc",
      img,
      ingredients,
      price
    FROM pizzas
    ORDER BY id;
  `;

  const { rows } = await pool.query(query);

  return rows;
};

const getPizza = async (id) => {
  const query = `
    SELECT
      id,
      name,
      description AS "desc",
      img,
      ingredients,
      price
    FROM pizzas
    WHERE id = $1;
  `;

  const { rows } = await pool.query(query, [id]);

  return rows[0];
};

export const pizzaModel = {
  getPizzas,
  getPizza,
};
