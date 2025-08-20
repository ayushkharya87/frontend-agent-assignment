import express, { Request, Response, NextFunction } from "express";
import multer from "multer";
import { handleGenerate } from "../controllers/generateController";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/ping", (_req: Request, res: Response) => {
  res.json({ ok: true, msg: "Generate route is alive" });
});

router.post(
  "/",
  upload.single("figmaFile"),
  (req: Request, _res: Response, next: NextFunction) => {
    console.log("📥 POST /api/generate hit");
    console.log("📝 Instructions:", req.body.instructions);

    if (req.file) {
      console.log(`📂 Received Figma file: ${req.file.originalname} (${req.file.size} bytes)`);
      (req as any).figmaFileContent = req.file.buffer.toString("utf-8");
    }
    next();
  },
  handleGenerate
);

export default router;
