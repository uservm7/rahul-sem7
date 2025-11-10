import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// LangGraph-inspired agent orchestration
interface AgentState {
  userPrompt: string;
  refinedPrompt: string;
  generatedCode: string;
  currentAgent: 'planner' | 'developer' | 'complete';
  error?: string;
}

// Planner Agent - Refines the user prompt
async function plannerAgent(state: AgentState): Promise<AgentState> {
  console.log('🎯 Planner Agent: Refining prompt...');
  
  const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const systemPrompt = `You are an expert prompt engineer for code generation. 
Your task is to take a user's initial prompt and refine it into a detailed, specific prompt for code generation.

Guidelines:
- Add technical specifications and requirements
- Specify the programming language and framework
- Include best practices and design patterns
- Define clear success criteria
- Add error handling requirements
- Specify any dependencies or libraries needed

Transform the user's prompt into a comprehensive, actionable prompt for a code generator.`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: state.userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API error:', response.status, errorText);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const refinedPrompt = data.choices[0].message.content;
    
    console.log('✅ Planner Agent: Prompt refined');
    
    return {
      ...state,
      refinedPrompt,
      currentAgent: 'developer',
    };
  } catch (error) {
    console.error('Planner Agent error:', error);
    return {
      ...state,
      currentAgent: 'complete',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Developer Agent - Generates code from refined prompt
async function developerAgent(state: AgentState): Promise<AgentState> {
  console.log('💻 Developer Agent: Generating code...');
  
  const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const systemPrompt = `You are an expert software developer with deep knowledge of multiple programming languages and frameworks.
Your task is to generate complete, production-ready code based on the refined requirements.

Guidelines:
- Write clean, well-documented code
- Follow best practices and design patterns
- Include error handling and edge cases
- Make the code modular and maintainable
- Include any necessary imports or dependencies
- The complete code should be working on production 
- Ensure the code is complete and ready to run
- If the task need multiple files means the file connection should be good
- Always try to implement less files .make it more good looking projects.

IMPORTANT - File Naming Requirements:
- ALWAYS include the file name as a markdown heading BEFORE each code block
- Use the format: ### filename.ext (or ## filename.ext or # filename.ext) followed by the code block
- The file name MUST include the file extension (e.g., .html, .css, .js, .py, .ts, .jsx, .tsx, etc.)
- Support ALL file types and extensions - do not limit to specific file types
- If multiple files are needed, use a markdown heading before each code block
- Example format (PREFERRED):
  ### index.html
  \`\`\`html
  <!DOCTYPE html>
  <html>
  ...
  \`\`\`
  
  ### style.css
  \`\`\`css
  body {
    margin: 0;
  }
  \`\`\`
  
  ### script.js
  \`\`\`javascript
  console.log('Hello');
  \`\`\`
  
  ### main.py
  \`\`\`python
  print("Hello")
  \`\`\`

- Alternative format (if markdown headings are not possible, use comments as fallback):
  * For HTML: <!-- filename.html --> as first line
  * For CSS: /* filename.css */ as first line
  * For JS/TS: // filename.js as first line
  * For Python: # filename.py as first line

- Use clear, descriptive file names that match the project structure
- DO NOT use hardcoded or generic file names - use specific, meaningful names
- Support any file extension needed for the project (not limited to HTML, CSS, JS)

Generate only the code with proper file names in markdown headings, no additional explanations.`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: state.refinedPrompt }
        ],
        temperature: 0.3,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API error:', response.status, errorText);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedCode = data.choices[0].message.content;
    
    console.log('✅ Developer Agent: Code generated');
    
    return {
      ...state,
      generatedCode,
      currentAgent: 'complete',
    };
  } catch (error) {
    console.error('Developer Agent error:', error);
    return {
      ...state,
      currentAgent: 'complete',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// LangGraph-style workflow execution
async function executeWorkflow(userPrompt: string): Promise<AgentState> {
  let state: AgentState = {
    userPrompt,
    refinedPrompt: '',
    generatedCode: '',
    currentAgent: 'planner',
  };

  console.log('🚀 Starting LangGraph workflow...');
  
  // Execute planner agent
  if (state.currentAgent === 'planner') {
    state = await plannerAgent(state);
  }

  // Execute developer agent if planner succeeded
  if (state.currentAgent === 'developer' && !state.error) {
    state = await developerAgent(state);
  }

  console.log('🎉 Workflow complete');
  
  return state;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt } = await req.json();

    if (!prompt || typeof prompt !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Valid prompt is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('📝 Received prompt:', prompt);

    // Execute the LangGraph workflow
    const result = await executeWorkflow(prompt);

    if (result.error) {
      return new Response(
        JSON.stringify({ error: result.error }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        refinedPrompt: result.refinedPrompt,
        generatedCode: result.generatedCode,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in code-generator function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
