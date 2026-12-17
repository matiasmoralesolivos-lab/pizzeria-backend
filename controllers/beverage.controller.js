
import { beverageModel } from "../models/beverage.model.js";

const readBeverages = async (req, res) => {
  const beverages = await beverageModel.getBeverages();
  res.json(beverages);
};

const readBeverage = async (req, res) => {
  const { id } = req.params;
  const beverage = await beverageModel.getBeverage(id.toLowerCase());

  if (!beverage) {
    return res.status(404).json({ message: "Beverage not found" });
  }

  res.json(beverage);
};

export const beverageController = {
  readBeverages,
  readBeverage,
};
