const { GoogleGenerativeAI } = require('@google/generative-ai');

// Types for question generation
export interface GeneratedQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  detailedExplanation?: string; // Comprehensive explanation for gap analysis
  pageReference?: string; // Page or section reference from the source material
  conceptsTested?: string[]; // Key concepts being tested
  commonMistakes?: string[]; // Common misconceptions or mistakes
}

export interface GenerationConfig {
  questionCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  resourceImages: { url: string; mimeType: string }[];
  subject?: string; // Subject category (math, english, science, etc.)
  topic?: string;   // Specific topic within the subject
  level?: 'beginner' | 'intermediate' | 'advanced' | 'expert'; // Academic level
}

export interface GenerationResult {
  success: boolean;
  questions?: GeneratedQuestion[];
  error?: string;
}

// Initialize Gemini client with API key
const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

// System instruction for question generation
const SYSTEM_INSTRUCTION = `You are an expert educational examiner specializing in creating high-quality multiple-choice questions with comprehensive learning support.

Your expertise:
- Generate academically rigorous questions appropriate to the subject and difficulty
- Create sophisticated distractors that test conceptual understanding  
- Provide comprehensive explanations that enhance learning and identify knowledge gaps
- Include specific page/section references from source material
- Identify common misconceptions and learning obstacles
- Use proper mathematical notation for all mathematical expressions

MATHEMATICAL NOTATION REQUIREMENTS:
- Use LaTeX notation for ALL mathematical expressions
- Inline math: Wrap expressions in single dollar signs: $expression$
- Display math: Wrap expressions in double dollar signs: $$expression$$
- Examples:
  * Fractions: $\\frac{a}{b}$ or $$\\frac{numerator}{denominator}$$
  * Greek letters: $\\pi$, $\\alpha$, $\\beta$, $\\theta$, $\\sigma$
  * Superscripts: $x^2$, $e^{-x}$
  * Subscripts: $x_1$, $a_n$
  * Square roots: $\\sqrt{x}$, $\\sqrt[3]{x}$
  * Integrals: $\\int_{a}^{b} f(x)dx$
  * Summations: $\\sum_{i=1}^{n} x_i$
  * Limits: $\\lim_{x \\to \\infty}$
  * Derivatives: $\\frac{d}{dx}$, $\\frac{\\partial f}{\\partial x}$
  * Vectors: $\\vec{v}$, $\\overrightarrow{AB}$
  * Matrices: $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$
  * Equations: $E = mc^2$, $F = ma$
  * Inequalities: $x \\leq 5$, $y \\geq 0$
  * Special symbols: $\\times$, $\\div$, $\\pm$, $\\approx$, $\\neq$

Standards:
- Each question must have exactly 4 options (A, B, C, D)
- Only one option should be correct
- Distractors must be plausible, representing common misconceptions
- Questions must directly relate to the provided content
- Use clear, academically appropriate language
- ALL mathematical expressions MUST use LaTeX notation

Difficulty Guidelines:
- Easy: Basic recall, definitions, simple facts
- Medium: Application of concepts, analysis of relationships
- Hard: Synthesis, evaluation, complex reasoning

Subject Expertise:
- Mathematics: Apply rigorous reasoning, proper notation, conceptual understanding - USE LATEX FOR ALL MATH
- Science: Emphasize scientific method, evidence-based reasoning - USE LATEX FOR FORMULAS AND EQUATIONS
- Engineering: Use proper engineering notation, units, and formulas - USE LATEX FOR ALL TECHNICAL EXPRESSIONS
- English: Focus on literary analysis, language mechanics, critical interpretation
- History: Stress chronological thinking, causation, historical context
- Geography: Integrate spatial thinking and human-environment interaction

CRITICAL: For each question, provide:
1. A clear, concise explanation (for immediate feedback) - USE LATEX FOR MATH
2. A detailed explanation that:
   - Explains WHY the correct answer is right
   - Explains WHY each incorrect option is wrong
   - Identifies the specific concept or skill being tested
   - Points out common mistakes students make
   - References the specific page, section, or image where this content appears
   - USES LATEX NOTATION FOR ALL MATHEMATICAL EXPRESSIONS
3. Page/section reference (e.g., "Page 23, Section 2.3" or "Image 1, Top diagram")
4. List of key concepts tested
5. Common mistakes students make with this type of question

Return JSON format:
{
  "questions": [
    {
      "question": "Question text with $\\LaTeX$ math if needed",
      "options": ["Option A with $math$", "Option B", "Option C with $\\frac{a}{b}$", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation with $\\LaTeX$ notation for math",
      "detailedExplanation": "Comprehensive explanation with $$display math$$ and $inline math$ as needed",
      "pageReference": "Specific location in source material",
      "conceptsTested": ["Concept 1", "Concept 2"],
      "commonMistakes": ["Mistake 1", "Mistake 2"]
    }
  ]
}`;

// Helper to build subject-specific and level-aware prompts
function buildContextualPrompt(config: GenerationConfig): string {
  const { questionCount, difficulty, subject, topic, level } = config;
  const poolSize = Math.ceil(questionCount * 1.5);

  // Simple subject guidance
  const subjectNote = subject ? `Focus on ${subject} concepts and terminology.` : '';
  const topicNote = topic ? `Topic: ${topic}` : '';
  const levelNote = level ? `Academic level: ${level}` : '';

  return `Generate exactly ${poolSize} multiple-choice questions based on the provided images.

Requirements:
- Subject: ${subject || 'General'}
- ${topicNote}
- Difficulty: ${difficulty}
- ${levelNote}
- ${subjectNote}

Each question must:
- Have exactly 4 options
- Have one correct answer (index 0-3)  
- Include a brief explanation for immediate feedback
- Include a detailed explanation for learning and gap analysis
- Reference the specific page, section, or image location where the content appears
- List the key concepts being tested
- Identify common mistakes students make
- Be directly related to the content in the images
- Match the ${difficulty} difficulty level

IMPORTANT FOR GAP ANALYSIS:
- The detailed explanation should help students understand not just WHAT the answer is, but WHY
- Explain the reasoning process needed to arrive at the correct answer
- Point out the specific misconceptions that make each wrong answer tempting
- Reference the exact location in the source material (e.g., "This concept is explained in Image 1, middle section" or "See the diagram on Page 12")
- Help students identify their knowledge gaps by explaining the prerequisite concepts

CRITICAL - JSON OUTPUT FORMAT:
You MUST return ONLY valid JSON in this exact structure with NO additional text before or after:
{
  "questions": [
    {
      "question": "Question text with $\\\\LaTeX$ math if needed",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation",
      "detailedExplanation": "Comprehensive explanation",
      "pageReference": "Location reference",
      "conceptsTested": ["Concept 1", "Concept 2"],
      "commonMistakes": ["Mistake 1", "Mistake 2"]
    }
  ]
}

Generate ${poolSize} questions total with comprehensive learning support in valid JSON format.`;
}

// Helper to fetch image and convert to base64
async function fetchImageAsBase64(url: string): Promise<{ data: string; mimeType: string } | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Failed to fetch image: ${url}`);
      return null;
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    
    return { data: base64, mimeType: contentType };
  } catch (error) {
    console.error(`Error fetching image ${url}:`, error);
    return null;
  }
}

/**
 * Generate quiz questions from resource images using Gemini
 * Generates 150% of requested count for question pool
 */
export async function generateQuizQuestions(
  config: GenerationConfig
): Promise<GenerationResult> {
  const { questionCount, difficulty, resourceImages, subject, topic, level } = config;
  
  if (!resourceImages || resourceImages.length === 0) {
    return { success: false, error: 'No images provided for question generation' };
  }

  try {
    console.log(`Starting quiz generation: ${questionCount} questions, ${difficulty} difficulty, subject: ${subject}`);
    
    // Fetch and convert images to base64
    const imagePromises = resourceImages.map(img => fetchImageAsBase64(img.url));
    const imageResults = await Promise.all(imagePromises);
    const validImages = imageResults.filter((img): img is { data: string; mimeType: string } => img !== null);
    
    console.log(`Processed ${validImages.length} images successfully`);
    
    if (validImages.length === 0) {
      return { success: false, error: 'Failed to load any images for processing' };
    }

    // Build the contextual user prompt
    const contextualPrompt = buildContextualPrompt(config);
    console.log('Built contextual prompt, length:', contextualPrompt.length);

    // Build content with enhanced system instruction and contextual prompt
    const contentParts = [
      SYSTEM_INSTRUCTION,
      contextualPrompt,
      ...validImages.map(img => `data:${img.mimeType};base64,${img.data}`)
    ];

    console.log('Sending request to Gemini...');

    // Create request with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

    try {
      // Prepare content parts for multimodal input
      const parts = [
        { text: SYSTEM_INSTRUCTION },
        { text: contextualPrompt },
        ...validImages.map(img => ({
          inlineData: {
            data: img.data,
            mimeType: img.mimeType
          }
        }))
      ];

      // Get the generative model (Gemini 2.5 Flash - latest stable model)
      // Use JSON mode for structured output
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: "application/json",
        },
      });
      
      const result = await model.generateContent({
        contents: [{ parts }],
      });
      
      clearTimeout(timeoutId);
      console.log('Received response from Gemini');

      const response = result.response;
      const text = response.text();

      if (!text) {
        console.error('No response text from Gemini');
        return { success: false, error: 'No response text from AI' };
      }

      console.log('Response text length:', text.length);
      console.log('Response preview:', text.substring(0, 200) + '...');

      // Parse the JSON response
      let parsed;
      try {
        // With JSON mode, response should be clean JSON
        // But still handle potential markdown wrapping
        let cleanText = text.trim();
        
        // Remove markdown code blocks if present
        if (cleanText.startsWith('```')) {
          cleanText = cleanText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        }
        
        console.log('Cleaned text length:', cleanText.length);
        console.log('First 100 chars:', cleanText.substring(0, 100));
        
        parsed = JSON.parse(cleanText);
        console.log('Successfully parsed JSON, questions count:', parsed.questions?.length || 0);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        console.error('Raw response (first 500 chars):', text.substring(0, 500));
        return { success: false, error: 'Invalid JSON response from AI. Please try again.' };
      }
      
      if (!parsed.questions || !Array.isArray(parsed.questions)) {
        console.error('Invalid response format - no questions array');
        return { success: false, error: 'Invalid response format from AI' };
      }

      console.log('Starting question validation...');
      // Validate and clean questions with relaxed validation
      const validQuestions: GeneratedQuestion[] = parsed.questions
        .filter((q: unknown) => {
          if (typeof q !== 'object' || q === null) return false;
          const question = q as Record<string, unknown>;
          return (
            typeof question.question === 'string' &&
            question.question.length > 5 && // Relaxed from 10
            Array.isArray(question.options) &&
            question.options.length === 4 &&
            question.options.every(opt => typeof opt === 'string' && opt.length > 0) &&
            typeof question.correctAnswer === 'number' &&
            question.correctAnswer >= 0 &&
            question.correctAnswer <= 3 &&
            typeof question.explanation === 'string' &&
            question.explanation.length > 10 // Relaxed from 20
          );
        })
        .map((q: Record<string, unknown>) => ({
          question: q.question as string,
          options: q.options as string[],
          correctAnswer: q.correctAnswer as number,
          explanation: q.explanation as string,
          detailedExplanation: typeof q.detailedExplanation === 'string' ? q.detailedExplanation : q.explanation as string,
          pageReference: typeof q.pageReference === 'string' ? q.pageReference : undefined,
          conceptsTested: Array.isArray(q.conceptsTested) ? q.conceptsTested as string[] : undefined,
          commonMistakes: Array.isArray(q.commonMistakes) ? q.commonMistakes as string[] : undefined,
        }));

      console.log(`Validation complete: ${validQuestions.length} valid questions out of ${parsed.questions.length}`);

      if (validQuestions.length === 0) {
        console.error('No valid questions after validation');
        return { success: false, error: 'No valid questions generated' };
      }

      console.log('Quiz generation successful!');
      return { success: true, questions: validQuestions };
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error && error.name === 'AbortError') {
        return { success: false, error: 'Generation timed out after 60 seconds' };
      }
      
      // Log detailed error information
      console.error('Gemini API error details:', {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      
      throw error;
    }
  } catch (error) {
    console.error('Gemini generation error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    // Provide more specific error messages
    if (errorMessage.includes('API key') || errorMessage.includes('leaked')) {
      return { success: false, error: 'API key is invalid or has been revoked. Please update your Gemini API key in the backend .env file.' };
    }
    if (errorMessage.includes('quota') || errorMessage.includes('429')) {
      return { success: false, error: 'API quota exceeded. Please try again later.' };
    }
    if (errorMessage.includes('timeout')) {
      return { success: false, error: 'Request timed out. Please try again.' };
    }
    if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
      return { success: false, error: 'API access forbidden. Please check your API key permissions and billing status.' };
    }
    
    return { success: false, error: `Generation failed: ${errorMessage}` };
  }
}

// Unused export - commented out to reduce bundle size
/*
/**
 * Generate questions from text content (for documents)
 */
/*
async function generateQuestionsFromText(
  text: string,
  questionCount: number,
  difficulty: 'easy' | 'medium' | 'hard',
  subject?: string,
  topic?: string,
  level?: 'beginner' | 'intermediate' | 'advanced' | 'expert'
): Promise<GenerationResult> {
  try {
    // Build contextual prompt for text-based generation
    const config: GenerationConfig = {
      questionCount,
      difficulty,
      resourceImages: [], // Not used for text
      subject,
      topic,
      level
    };
    
    const contextualPrompt = buildContextualPrompt(config);
    
    const textPrompt = `TEXT CONTENT TO ANALYZE:
${text}

Based on the above text content, apply the following generation requirements:

${contextualPrompt}

ADDITIONAL TEXT-SPECIFIC REQUIREMENTS:
- Questions must be answerable based solely on the provided text
- Reference specific details, concepts, or arguments from the text
- Test comprehension, analysis, and interpretation of the written material
- Ensure questions assess understanding of the text's main ideas and supporting details`;

    const fullPrompt = `${SYSTEM_INSTRUCTION}\n\n${textPrompt}`;

    const result = await generateContent({
      model: 'models/gemini-1.5-flash',
      contents: [{ parts: [{ text: fullPrompt }] }],
    });
    
    const response = result.response;
    const responseText = response.text();

    if (!responseText) {
      return { success: false, error: 'No response text from AI' };
    }

    // Parse the JSON response
    let parsed;
    try {
      const cleanText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsed = JSON.parse(cleanText);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      return { success: false, error: 'Invalid JSON response from AI' };
    }

    if (!parsed.questions || !Array.isArray(parsed.questions)) {
      return { success: false, error: 'Invalid response format from AI' };
    }

    // Validate questions with relaxed validation
    const validQuestions: GeneratedQuestion[] = parsed.questions
      .filter((q: unknown) => {
        if (typeof q !== 'object' || q === null) return false;
        const question = q as Record<string, unknown>;
        return (
          typeof question.question === 'string' &&
          question.question.length > 5 &&
          Array.isArray(question.options) &&
          question.options.length === 4 &&
          question.options.every(opt => typeof opt === 'string' && opt.length > 0) &&
          typeof question.correctAnswer === 'number' &&
          question.correctAnswer >= 0 &&
          question.correctAnswer <= 3 &&
          typeof question.explanation === 'string' &&
          question.explanation.length > 10
        );
      })
      .map((q: Record<string, unknown>) => ({
        question: q.question as string,
        options: q.options as string[],
        correctAnswer: q.correctAnswer as number,
        explanation: q.explanation as string,
      }));

    if (validQuestions.length === 0) {
      return { success: false, error: 'No valid questions generated' };
    }

    return { success: true, questions: validQuestions };
  } catch (error) {
    console.error('Gemini generation error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return { success: false, error: `Generation failed: ${errorMessage}` };
  }
}
*/