import { useState } from "react";
import { Sparkles, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import AgentWorkflow from "@/components/AgentWorkflow";
import CodeOutput from "@/components/CodeOutput";

const Index = () => {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [plannerActive, setPlannerActive] = useState(false);
  const [plannerComplete, setPlannerComplete] = useState(false);
  const [developerActive, setDeveloperActive] = useState(false);
  const [developerComplete, setDeveloperComplete] = useState(false);
  const [result, setResult] = useState<{
    refinedPrompt: string;
    generatedCode: string;
  } | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsGenerating(true);
    setPlannerActive(true);
    setPlannerComplete(false);
    setDeveloperActive(false);
    setDeveloperComplete(false);
    setResult(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/code-generator`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ prompt }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate code");
      }

      const data = await response.json();

      // Simulate agent transitions for better UX
      setTimeout(() => {
        setPlannerActive(false);
        setPlannerComplete(true);
        setDeveloperActive(true);
      }, 1000);

      setTimeout(() => {
        setDeveloperActive(false);
        setDeveloperComplete(true);
        setResult(data);
        toast.success("Code generated successfully!");
      }, 2000);
    } catch (error) {
      console.error("Error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate code");
      setPlannerActive(false);
      setDeveloperActive(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.ctrlKey) {
      handleGenerate();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="border-b border-border bg-gradient-to-b from-card/50 to-background">
        <div className="container max-w-5xl mx-auto px-4 py-12">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                LangGraph Multi-Agent System
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary via-secondary to-primary bg-[length:200%_auto] animate-[gradient_3s_linear_infinite]">
              AI Code Generator
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Powered by Groq's lightning-fast models and intelligent agent orchestration
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container max-w-5xl mx-auto px-4 py-8">
        {/* Input Section */}
        <Card className="p-6 bg-card border-border mb-8">
          <label className="text-sm font-semibold mb-3 block">
            What would you like to build?
          </label>
          <Textarea
            placeholder="E.g., Create a React component for a user authentication form with email and password validation..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyPress={handleKeyPress}
            className="min-h-32 mb-4 resize-none bg-background border-input"
            disabled={isGenerating}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Press Ctrl + Enter to generate
            </span>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="bg-primary hover:bg-primary/90 text-primary-foreground glow"
            >
              {isGenerating ? (
                <>
                  <Sparkles className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Generate Code
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Agent Workflow */}
        {(isGenerating || result) && (
          <div className="mb-8">
            <AgentWorkflow
              plannerActive={plannerActive}
              plannerComplete={plannerComplete}
              developerActive={developerActive}
              developerComplete={developerComplete}
            />
          </div>
        )}

        {/* Output Section */}
        {result && (
          <CodeOutput
            code={result.generatedCode}
            refinedPrompt={result.refinedPrompt}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
