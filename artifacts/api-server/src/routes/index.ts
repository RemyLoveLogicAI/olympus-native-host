import { Router, type IRouter } from "express";
import healthRouter from "./health";
import olympusRouter from "./olympus";
import pantheonRouter from "./pantheon";

const router: IRouter = Router();

router.use(healthRouter);
router.use(olympusRouter);
router.use(pantheonRouter);

export default router;
