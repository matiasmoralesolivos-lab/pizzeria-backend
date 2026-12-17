
import { Router } from "express";
import { beverageController } from "../controllers/beverage.controller.js";

const router = Router();

router.get("/", beverageController.readBeverages);
router.get("/:id", beverageController.readBeverage);

export default router;
