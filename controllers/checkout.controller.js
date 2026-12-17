
import { orderModel } from "../models/order.model.js";

const create = async (req, res) => {
  try {
    const { items } = req.body;

    // 1. Validar que recibimos productos.
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: "The cart cannot be empty",
      });
    }

    // 2. Validar identificadores, tipos y cantidades.
    const validItems = items.every(
      (item) =>
        typeof item.id === "string" &&
        item.id.trim() !== "" &&
        ["pizza", "beverage"].includes(item.type) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        item.quantity <= 50
    );

    if (!validItems) {
      return res.status(400).json({
        error: "Invalid cart items",
      });
    }

    // 3. Evitar productos duplicados.
    const productKeys = items.map(
      (item) => `${item.type}:${item.id}`
    );

    if (new Set(productKeys).size !== productKeys.length) {
      return res.status(400).json({
        error: "Duplicate products are not allowed",
      });
    }

    // 4. Crear el pedido usando el usuario autenticado.
    const order = await orderModel.createOrder(
      req.user.id,
      items
    );

    return res.status(201).json({
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    console.error("Checkout error:", error);

    if (error.message === "INVALID_PRODUCT") {
      return res.status(400).json({
        error: "One or more products do not exist",
      });
    }

    return res.status(500).json({
      error: "Could not create order",
    });
  }
};

export const checkoutController = { create };
