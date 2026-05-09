import { createEmbedding } from "./embeddingService.js";
import { extractUserAttributes, generateSchemeExplanations } from "./llmService.js";
import { filterEligibleSchemes } from "./schemeMatcher.js";
import { vectorStore } from "./vectorStore.js";

export async function runAgentPipeline(userInput) {
  const userAttributes = await extractUserAttributes(userInput);
  const queryText = userAttributes.searchQuery || userInput;

  const queryVector = await createEmbedding(queryText, "RETRIEVAL_QUERY");
  const retrievedSchemes = vectorStore.search(queryVector, 5);
  const eligibleSchemes = filterEligibleSchemes(userAttributes, retrievedSchemes);

  if (!eligibleSchemes.length) {
    return {
      schemes: [],
      meta: {
        userAttributes,
        retrieved: retrievedSchemes.map((entry) => ({
          name: entry.scheme.name,
          score: Number(entry.score.toFixed(4)),
        })),
      },
    };
  }

  let explanations = [];

  try {
    explanations = await generateSchemeExplanations({
      userInput,
      userAttributes,
      schemes: eligibleSchemes,
    });
  } catch (error) {
    console.error("generateSchemeExplanations failed");
    console.error(error.message);
  }

  console.log("\n=== EXPLANATIONS ARRAY ===\n", explanations);

  const explanationMap = new Map(
    explanations.map((item) => [item.name, item.reason]),
  );

  return {
    schemes: eligibleSchemes.map((entry) => ({
      name: entry.scheme.name,
      reason:
        explanationMap.get(entry.scheme.name) ||
        `Eligible because the user's profile matches ${entry.eligibilityMatched.join(", ")}.`,
      eligibilityMatched: entry.eligibilityMatched,
    })),
    meta: {
      userAttributes,
      explanationDebug: {
        eligibleSchemeCount: eligibleSchemes.length,
        explanationCount: explanations.length,
        explanationNames: explanations.map((item) => item.name),
      },
      retrieved: retrievedSchemes.map((entry) => ({
        name: entry.scheme.name,
        score: Number(entry.score.toFixed(4)),
      })),
    },
  };
}
