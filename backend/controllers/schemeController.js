import { runAgentPipeline } from "../services/agentService.js";

export async function getSchemes(req, res) {
  const { userInput } = req.body ?? {};

  if (!userInput || typeof userInput !== "string") {
    return res.status(400).json({
      error: "userInput is required and must be a string.",
    });
  }

  try {
    const result = await runAgentPipeline(userInput);
    return res.json(result);
  } catch (error) {
    console.error("Pipeline error:", error);
    return res.status(500).json({
      error: error.message || "Unable to fetch schemes.",
    });
  }
}
