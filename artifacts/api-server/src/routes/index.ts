import { Router, type IRouter } from "express";
import healthRouter from "./health";
import olympusRouter from "./olympus";

const router: IRouter = Router();

router.use(healthRouter);
router.use(olympusRouter);

export default router;
