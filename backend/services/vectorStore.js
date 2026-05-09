class InMemoryVectorStore {
  constructor() {
    this.entries = [];
  }

  setEntries(entries) {
    this.entries = entries;
  }

  getEntries() {
    return this.entries;
  }

  search(queryVector, k = 5) {
    return this.entries
      .map((entry) => ({
        ...entry,
        score: cosineSimilarity(queryVector, entry.embeddingVector),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
}

function cosineSimilarity(vectorA = [], vectorB = []) {
  if (!vectorA.length || !vectorB.length || vectorA.length !== vectorB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let index = 0; index < vectorA.length; index += 1) {
    dotProduct += vectorA[index] * vectorB[index];
    normA += vectorA[index] * vectorA[index];
    normB += vectorB[index] * vectorB[index];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export const vectorStore = new InMemoryVectorStore();
export { cosineSimilarity };
