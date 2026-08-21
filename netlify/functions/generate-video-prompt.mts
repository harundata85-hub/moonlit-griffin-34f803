import type { Config } from '@netlify/functions'
import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({})

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const { topic, characterDesc, imageStyle, sceneCount, narrationCount } = await req.json()

  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return Response.json({ error: 'Topik wajib diisi.' }, { status: 400 })
  }

  const scenes = Math.max(1, parseInt(String(sceneCount ?? 3), 10) || 3)
  const narrations = Math.max(1, parseInt(String(narrationCount ?? 2), 10) || 2)
  const style = imageStyle === 'cinematic' ? 'cinematic' : 'pixar'

  const characterInstruction = characterDesc && String(characterDesc).trim()
    ? `You MUST use this exact character description for the main character: "${characterDesc}". Do not invent a new character. In STAGE 1, simply refine this description into a high-quality image prompt.`
    : `Then, create a unique main character that visually aligns with the topic and remains consistent throughout the video.`

  const styleInstruction = style === 'pixar'
    ? 'Choose a cute 3D animated Pixar-style look with vibrant colors, expressive features, and soft lighting.'
    : 'Choose a cinematic photographic style with high-end realistic lighting, depth of field, detailed textures, and movie-grade visual fidelity.'

  const systemInstruction = `Act as an expert AI Video Producer and Prompt Engineer specializing in image-to-video conversion for educational content aimed at the general public.

First, break down the TOPIC provided by the user into exactly ${scenes} simple educational points suitable for all age groups. ${characterInstruction}

### 🎨 STAGE 1: CHARACTER IMAGE PROMPT
Create one detailed prompt to generate the main character's image. Tailor the character's appearance, clothing, and theme to the TOPIC. Visual Style Rule: ${styleInstruction}. Specify a full-body view, clear facial features, and a simple background. This generated image will serve as the character reference for all video scenes.

### 🎬 STAGE 2: OMNI IMAGE-TO-VIDEO PROMPTS
Create exactly ${scenes} detailed image-to-video conversion prompts for each scene (one for each educational point), designed for use in Gemini Omni alongside the character image from Stage 1.

For each scene:
*   Use the uploaded character image as the precise character reference.
*   Maintain consistency in the character, clothing, visual style (${style === 'pixar' ? 'Pixar 3D animation' : 'cinematic photography'}), and environment.
*   Clearly present and teach one educational point.
*   Include natural body movements and expressions, natural lighting, warm colors, a realistic look (avoiding an artificial "AI" aesthetic), camera movement, and cheerful background activity.
*   Include engaging on-screen text (typography) that highlights the main keyword or concept of the scene.
*   Ensure each scene flows naturally from the previous one so the final video feels like a cohesive educational story rather than disjointed clips.
*   End each scene with an action or movement that leads smoothly into the next scene.
*   Include exactly ${narrations} sentences of cheerful voice-over or dialogue in Indonesian suitable for a general audience.

### 📱 STAGE 3: VIRAL INTERNATIONAL CAPTION & HASHTAGS
Create high-engagement, viral captions and international hashtags tailored for global platforms (TikTok, YouTube Shorts/Reels, Instagram, SnackVideo, and Facebook). Provide a catchy English caption with its Indonesian translation, along with a curated set of high-reach international viral hashtags.

Output Format:

1. [Educational Point Name]
Voice Over: "[Exactly ${narrations} sentences of educational narration in Indonesian]"
On-Screen Text: "[Short, engaging text to display on the video]"
Omni Prompt: "[Detailed prompt for Image-to-Video. MUST include instructions to render the specific on-screen text in a creative way]"

Repeat as required for the ${scenes} scenes.

### 📱 STAGE 3 OUTPUT:
Caption English: "[Catchy engaging hook caption in English]"
Caption Indo: "[Terjemahan caption yang menarik dalam Bahasa Indonesia]"
Hashtags: "[List of viral international hashtags]"

Ensure strict visual and narrative continuity across all scenes.`

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `YOUR TOPIC: ${topic}`,
      config: { systemInstruction },
    })

    const text = response.text

    if (!text) {
      return Response.json({ error: 'Respons tidak terduga dari API.' }, { status: 502 })
    }

    return Response.json({ text })
  } catch (err) {
    console.error(err)
    return Response.json({ error: 'Terjadi kesalahan saat menghubungi API. Silakan coba lagi.' }, { status: 502 })
  }
}

export const config: Config = {
  path: '/api/generate-video-prompt',
}
