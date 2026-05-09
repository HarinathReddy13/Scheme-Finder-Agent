import { GoogleGenAI } from "@google/genai";
import { getAllSchemes } from "./schemeRepository.js";
import { vectorStore } from "./vectorStore.js";

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "gemini-embedding-001";
const OUTPUT_DIMENSIONALITY = 768;

let aiClient;

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY in backend environment.");
  }

  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }

  return aiClient;
}

export async function createEmbedding(text, taskType = "RETRIEVAL_QUERY") {
  const client = getClient();
  const response = await client.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
    taskType,
    outputDimensionality: OUTPUT_DIMENSIONALITY,
  });

  return response.embedding?.values ?? response.embeddings?.[0]?.values ?? [];
}

export async function initializeSchemeIndex() {
  const schemes = getAllSchemes();
  const client = getClient();
  const descriptions = schemes.map(
    (scheme) => `${scheme.name}. ${scheme.description}`,
  );

  const response = await client.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: descriptions,
    taskType: "RETRIEVAL_DOCUMENT",
    outputDimensionality: OUTPUT_DIMENSIONALITY,
  });

  const embeddings = response.embeddings ?? [];

  const entries = schemes.map((scheme, index) => ({
    scheme,
    embeddingVector: embeddings[index]?.values ?? [],
  }));

  vectorStore.setEntries(entries);
  return entries;
}
