
import { pool } from "../config/db.js";
import { nanoid } from "nanoid";

const createOrder = async (userId, items) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Separar los identificadores por tipo de producto.
    const pizzaIds = items
      .filter((item) => item.type === "pizza")
      .map((item) => item.id);

    const beverageIds = items
      .filter((item) => item.type === "beverage")
      .map((item) => item.id);

    // 2. Consultar las pizzas en Neon.
    const { rows: pizzas } = await client.query(
      `SELECT id, name, price
       FROM pizzas
       WHERE id = ANY($1::varchar[])`,
      [pizzaIds]
    );

    // 3. Consultar las bebidas activas en Neon.
    const { rows: beverages } = await client.query(
      `SELECT id, name, price
       FROM beverages
       WHERE id = ANY($1::varchar[])
       AND active = TRUE`,
      [beverageIds]
    );

    // 4. Comprobar que todos los productos existen.
    if (
      pizzas.length !== pizzaIds.length ||
      beverages.length !== beverageIds.length
    ) {
      throw new Error("INVALID_PRODUCT");
    }

    // 5. Construir los productos con precios de Neon.
    const orderItems = items.map((item) => {
      const productList =
        item.type === "pizza" ? pizzas : beverages;

      const product = productList.find(
        (product) => product.id === item.id
      );

      return {
        id: product.id,
        type: item.type,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
      };
    });

    // 6. Calcular el total.
    const total = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // 7. Crear el pedido.
    const orderId = nanoid();

    await client.query(
      `INSERT INTO orders (id, user_id, total)
       VALUES ($1, $2, $3)`,
      [orderId, userId, total]
    );

    // 8. Guardar pizzas y bebidas.
    for (const item of orderItems) {
      const pizzaId =
        item.type === "pizza" ? item.id : null;

      const beverageId =
        item.type === "beverage" ? item.id : null;

      await client.query(
        `INSERT INTO order_items
         (order_id, pizza_id, beverage_id, pizza_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          orderId,
          pizzaId,
          beverageId,
          item.name,
          item.price,
          item.quantity,
        ]
      );
    }

    await client.query("COMMIT");

    return {
      id: orderId,
      total,
      items: orderItems,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const orderModel = { createOrder };
