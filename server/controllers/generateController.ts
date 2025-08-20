import { Request, Response } from "express";
import { callGemini } from "../services/geminiService";
import { fetchFigmaFile } from "../services/figmaService";
import Project from "../models/Project";
import { generateReactSystemPrompt } from "../prompts/generateReactPrompt";

// Augment Express Request to include multer file
interface MulterRequest extends Request {
  file?: Express.Multer.File;
  figmaFileContent?: string;
}

function extractJsonFromText(text: string): Record<string, string> | null {
  if (!text) return null;
  text = text.trim();
  text = text.replace(/```(json)?/gi, "").trim();

  try {
    return JSON.parse(text);
  } catch {
    const first = text.indexOf("{");
    const last = text.lastIndexOf("}");
    if (first !== -1 && last !== -1 && last > first) {
      const candidate = text.substring(first, last + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function handleGenerate(req: MulterRequest, res: Response) {
  try {
    const { title, instructions, figmaFileKey, figmaToken } = req.body;
    const figmaUpload = req.file;

    if (!instructions && !figmaUpload && !figmaFileKey) {
      return res.status(400).json({ error: "Provide `instructions` or `figmaFile`/`figmaFileKey`" });
    }

    // Build figma payload
    let figmaPayload = "";
    if (figmaUpload?.buffer) {
      figmaPayload = figmaUpload.buffer.toString("utf-8");
    } else if (figmaFileKey) {
      const token = figmaToken || process.env.FIGMA_TOKEN;
      if (!token) return res.status(400).json({ error: "Figma token needed to fetch by fileKey" });
      const fetched = await fetchFigmaFile(figmaFileKey, token);
      figmaPayload = JSON.stringify(fetched);
    }

    let userContent = "User instructions:\n";
    if (title) userContent += `Title: ${title}\n`;
    if (instructions) userContent += `Instructions: ${instructions}\n`;
    if (figmaPayload) {
      userContent += "\nFigma JSON (truncated):\n" + figmaPayload.substring(0, 60000) + "\n";
    }

    const messages = [
      { role: "system", content: generateReactSystemPrompt },
      { role: "user", content: userContent },
    ];

    const aiResp = await callGemini(messages, "gemini-1.5-flash", 3000);

    const raw =
      aiResp?.choices?.[0]?.message?.content || aiResp?.choices?.[0]?.text || "";

    console.log("\n=== Gemini RAW OUTPUT START ===\n");
    console.log(raw);
    console.log("\n=== Gemini RAW OUTPUT END ===\n");

    if (!raw) {
      return res.status(500).json({ error: "Empty response from LLM" });
    }

    const filesMap = extractJsonFromText(raw);
    if (!filesMap) {
      return res.status(500).json({
        error: "Failed to parse LLM JSON response",
        llmRaw: raw,
      });
    }

    if (process.env.MONGO_URI) {
      try {
        const project = new Project({
          title: title || "untitled",
          instructions,
          files: filesMap,
        });
        await project.save();
      } catch (dbErr) {
        console.warn("DB save failed", dbErr);
      }
    }
    return res.json({ ok: true, files: filesMap });
  } catch (err: any) {
    console.error("generate error", err);
    return res.status(500).json({
      error: "Server error",
      detail: err.message || String(err),
    });
  }
}
