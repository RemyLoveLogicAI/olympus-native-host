import { Router, type IRouter } from "express";
import healthRouter from "./health";
import olympusRouter from "./olympus";
import spatialRouter from "./spatial";

const router: IRouter = Router();

router.use(healthRouter);
router.use(olympusRouter);
router.use(spatialRouter);

export default router;
