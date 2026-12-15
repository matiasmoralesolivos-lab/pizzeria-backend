
import { pool } from "../config/db.js";
import { nanoid } from "nanoid";

const createOrder = async (userId, items) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Consultar los precios reales desde Neon.
    const pizzaIds = items.map((item) => item.id);

    const { rows: pizzas } = await client.query(
      `SELECT id, name, price
       FROM pizzas
       WHERE id = ANY($1::varchar[])`,
      [pizzaIds]
    );

    // 2. Comprobar que todas las pizzas existen.
    if (pizzas.length !== pizzaIds.length) {
      throw new Error("INVALID_PIZZA");
    }

    // 3. Calcular el total utilizando precios de Neon.
    const orderItems = items.map((item) => {
      const pizza = pizzas.find(
        (pizza) => pizza.id === item.id
      );

      return {
        id: pizza.id,
        name: pizza.name,
        price: pizza.price,
        quantity: item.quantity,
      };
    });

    const total = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // 4. Crear el pedido.
    const orderId = nanoid();

    await client.query(
      `INSERT INTO orders (id, user_id, total)
       VALUES ($1, $2, $3)`,
      [orderId, userId, total]
    );

    // 5. Guardar los productos del pedido.
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items
         (order_id, pizza_id, pizza_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          orderId,
          item.id,
          item.name,
          item.price,
          item.quantity,
        ]
      );
    }

    await client.query("COMMIT");

    return { id: orderId, total, items: orderItems };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const orderModel = { createOrder };
