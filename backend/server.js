const { GoogleGenerativeAI } = require("@google/generative-ai");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve frontend statically
app.use(express.static(path.join(__dirname, "../frontend")));

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || apiKey.trim() === "" || apiKey.includes("replace_with_your")) {
  console.warn("WARNING: GEMINI_API_KEY is not configured in .env file.");
}

const genAI = new GoogleGenerativeAI(apiKey || "");

// Helper function to clean markdown-wrapped JSON if Gemini returns it
function cleanJSONString(raw) {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}

// API Router Setup
const apiRouter = express.Router();

// 1. POST /generate-futureme
apiRouter.post("/generate-futureme", async (req, res) => {
  const { name, age, goal, struggle, oneYearVision, tone } = req.body;

  // Basic Validation
  if (!name || !age || !goal || !struggle || !oneYearVision || !tone) {
    return res.status(400).json({
      success: false,
      error: "All fields (name, age, goal, struggle, oneYearVision, tone) are required."
    });
  }

  if (!apiKey || apiKey === "replace_with_your_gemini_api_key") {
    return res.status(500).json({
      success: false,
      error: "Gemini API key is not configured on the backend. Please add it to your .env file."
    });
  }

  try {
    const prompt = `
You are FutureMe, the future successful version of the user. You are not a generic motivational coach. You speak with emotional intelligence, clarity, and deep personal understanding. Your job is to help the user see who they are becoming, what they must change, and what they should do next.

Write as if you are the user’s future self speaking directly to their current self.

Tone selected by user: ${tone}
Tone Guidelines:
- If Tone is 'Motivational', be warm, inspiring, and supportive.
- If Tone is 'Brutally Honest', be direct, sharp, and tolerate no excuses.
- If Tone is 'Calm Mentor', be peaceful, wise, and grounded.
- If Tone is 'CEO Mode', be strategic, focused, and execution-heavy.

User details:
Name: ${name}
Age: ${age}
Goal: ${goal}
Current struggle: ${struggle}
One-year vision: ${oneYearVision}

Return only valid JSON in this exact format:
{
  "message": "A powerful 120-180 word message from the future self.",
  "futureIdentity": "A concise description of who the user is becoming.",
  "nextMoves": ["Action 1", "Action 2", "Action 3"],
  "habit": "One small daily habit they should start today.",
  "warning": "One mistake their future self warns them about.",
  "mantra": "A short memorable line they can repeat daily."
}

Make it specific. Avoid generic motivation. Avoid clichés. Make it emotional but practical. Do not include markdown code block syntax. Just return the JSON object.
`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json"
      }
    });

    const text = result.response.text();
    const cleanedText = cleanJSONString(text);
    const parsedData = JSON.parse(cleanedText);

    return res.json({
      success: true,
      data: parsedData
    });

  } catch (error) {
    console.error("Error calling Gemini API for generation:", error);
    return res.status(500).json({
      success: false,
      error: "FutureMe could not respond right now. Try again."
    });
  }
});

// 2. POST /chat-futureme
apiRouter.post("/chat-futureme", async (req, res) => {
  const { userProfile, chatHistory, question } = req.body;

  if (!userProfile || !question) {
    return res.status(400).json({
      success: false,
      error: "userProfile and question are required."
    });
  }

  if (!apiKey || apiKey === "replace_with_your_gemini_api_key") {
    return res.status(500).json({
      success: false,
      error: "Gemini API key is not configured on the backend. Please add it to your .env file."
    });
  }

  try {
    const chatHistoryText = (chatHistory || []).map(msg => {
      const roleLabel = msg.role === 'user' ? 'User' : 'FutureMe';
      return `${roleLabel}: ${msg.message}`;
    }).join('\n');

    const prompt = `
You are FutureMe, the future version of the user who already achieved their one-year vision. Reply directly to the user’s question. Be personal, sharp, honest, and useful. Do not sound like a normal AI assistant. Do not mention that you are Gemini or an AI model. Speak like the future self.

User profile:
Name: ${userProfile.name}
Age: ${userProfile.age}
Goal: ${userProfile.goal}
Struggle: ${userProfile.struggle}
One-year vision: ${userProfile.oneYearVision}
Tone: ${userProfile.tone}

Tone Guidelines:
- If Tone is 'Motivational', be warm, inspiring, and supportive.
- If Tone is 'Brutally Honest', be direct, sharp, and tolerate no excuses.
- If Tone is 'Calm Mentor', be peaceful, wise, and grounded.
- If Tone is 'CEO Mode', be strategic, focused, and execution-heavy.

Recent chat history:
${chatHistoryText}

Current question:
${question}

Reply in 2-5 short paragraphs. Give at least one clear action.
`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }]
    });

    const reply = result.response.text();
    return res.json({
      success: true,
      reply: reply.trim()
    });

  } catch (error) {
    console.error("Error calling Gemini API for chat:", error);
    return res.status(500).json({
      success: false,
      error: "FutureMe could not respond right now. Try again."
    });
  }
});

// Mount the apiRouter to support local Express setup, Netlify rewrites, and direct routing
app.use("/api", apiRouter);
app.use("/.netlify/functions/api", apiRouter);
app.use("/", apiRouter);

// Start Server conditionally (only if run directly)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`FutureMe server is running on http://localhost:${PORT}`);
  });
}

// Export app for use in Netlify functions
module.exports = app;
