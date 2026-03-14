import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});



async function processFileWithGemini(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  try {
    const base64Data = buffer.toString("base64");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text: "Extract all readable text from this resume. Return only plain text.",
        },
      ],
    });

    if (!response.text) {
      throw new Error("Gemini returned empty text");
    }

    return response.text.trim();
  } catch (error) {
    console.error("Gemini file processing error:", error);
    throw error;
  }
}


export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Get file buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Extract text using Gemini's native file processing
    let resumeText = "";

    if (file.type === "application/pdf" || file.type.startsWith("image/")) {
      resumeText = await processFileWithGemini(buffer, file.type);
    } else {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload PDF or PNG/JPG" },
        { status: 400 }
      );
    }

    if (!resumeText || resumeText.length < 50) {
      return NextResponse.json(
        {
          error:
            "Could not extract enough text from the file. Please ensure the file contains readable text.",
        },
        { status: 400 }
      );
    }

    // Generate AI feedback using Gemini
    const prompt = `You are a professional resume reviewer and career consultant. Analyze the following resume text and provide *clear, well-formatted, and concise* feedback.


Resume Content:
${resumeText}

Please include:

---

**1. 📋 Overall Assessment (2–3 concise sentences)**  
- Provide a short summary of the candidate’s overall impression, focusing on their strengths and suitability.

**2. 💪 Key Strengths (3–5 bullet points)**  
- List clear, specific strengths using bullet points.  
- Focus on achievements, technical skills, and professional qualities.

**3. ⚙️ Areas for Improvement (3–5 bullet points)**  
- Mention practical, actionable suggestions for improving the resume content or presentation.  
- Be specific about what and how to improve (e.g., “Quantify achievements,” “Refine section titles,” etc.).

**4. 🧾 Formatting & Structure Recommendations (2–4 points)**  
- Focus on layout, alignment, headings, order, spacing, and presentation.

**5. 🎯 Content & Impact Suggestions (2–4 points)**  
- Focus on improving the clarity, action verbs, and impact of the content.  
- Suggest ways to make descriptions more result-oriented.

**6. ✅ Final Recommendation (2–3 sentences)**  
- Summarize overall impression and next steps to make the resume more professional and compelling.

---
Make sure your feedback is formatted with **clear section titles, line breaks, emojis (optional), and bullet points** so it’s easily skimmable and professional.`;

    const feedbackResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let feedback = feedbackResponse.text || "";

    // Clean up the response - remove markdown code blocks and extra formatting
    feedback = feedback
      .replace(/```markdown\n?/g, "") // Remove markdown code block opening
      .replace(/```\n?/g, "") // Remove code block closing
      .replace(/\*\*/g, "") // Remove bold markers
      .replace(/~~(.+?)~~/g, "$1") // Remove strikethrough
      .replace(/^#+\s/gm, "") // Remove markdown headers
      .trim();

    return NextResponse.json({ feedback });
  } catch (error: any) {
    console.error("Error reviewing resume:", error);
    return NextResponse.json(
      { error: "Failed to review resume", details: error.message },
      { status: 500 }
    );
  }
}

