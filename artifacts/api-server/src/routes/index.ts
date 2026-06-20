import { Router, type IRouter } from "express";
import healthRouter from "./health";
import olympusRouter from "./olympus";
import spatialRouter from "./spatial";
import controlRouter from "./control";
import pantheonRouter from "./pantheon";

const router: IRouter = Router();

router.use(healthRouter);
router.use(olympusRouter);
router.use(pantheonRouter);
router.use(spatialRouter);
router.use(controlRouter);

export default router;
