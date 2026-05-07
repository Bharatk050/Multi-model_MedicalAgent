import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let chunks = [];

function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
}

function score(query, text) {
  const q = new Set(tokenize(query));
  return tokenize(text).reduce((total, token) => total + (q.has(token) ? 1 : 0), 0);
}

export async function buildRagIndex(dataDir = path.resolve(__dirname, "../../data")) {
  const files = await fs.readdir(dataDir).catch(() => []);
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 900, chunkOverlap: 150 });
  const nextChunks = [];

  for (const file of files.filter((name) => /\.(md|txt)$/i.test(name))) {
    const fullPath = path.join(dataDir, file);
    const text = await fs.readFile(fullPath, "utf8");
    const docs = await splitter.createDocuments([text], [{ source: file, trusted: true }]);
    nextChunks.push(...docs.map((doc, index) => ({
      id: `${file}-${index}`,
      text: doc.pageContent,
      source: file,
      url: file.startsWith("http") ? file : null
    })));
  }

  chunks = nextChunks;
  return chunks.length;
}

export async function retrieveMedicalContext(query, limit = 5) {
  if (!chunks.length) await buildRagIndex();
  return chunks
    .map((chunk) => ({ ...chunk, score: score(query, chunk.text) }))
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((chunk) => ({
      id: chunk.id,
      source: chunk.source,
      title: chunk.source.replace(/\.[^.]+$/, ""),
      excerpt: chunk.text.slice(0, 420),
      url: chunk.url
    }));
}

export async function ingestTrustedText({ title, sourceUrl, text }) {
  const safeName = `${Date.now()}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}.md`;
  const dataDir = path.resolve(__dirname, "../../data");
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, safeName), `# ${title}\n\nSource: ${sourceUrl || "manual"}\n\n${text}`, "utf8");
  await buildRagIndex(dataDir);
  return { file: safeName };
}
