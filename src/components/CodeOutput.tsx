import { useState } from "react";
import { Copy, Download, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

interface CodeOutputProps {
  code: string;
  refinedPrompt: string;
}

const CodeOutput = ({ code, refinedPrompt }: CodeOutputProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Code copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'generated-code.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Code downloaded!");
  };

  return (
    <div className="space-y-4">
      {/* Refined Prompt */}
      <Card className="p-4 bg-card border-border">
        <h3 className="text-sm font-semibold mb-2 text-secondary flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
          Refined Prompt
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {refinedPrompt}
        </p>
      </Card>

      {/* Generated Code */}
      <Card className="overflow-hidden bg-card border-border">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
          <h3 className="text-sm font-semibold text-primary flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Generated Code
          </h3>
          <div className="flex gap-2">
            <Button
              onClick={handleCopy}
              variant="ghost"
              size="sm"
              className="h-8 px-3"
            >
              {copied ? (
                <CheckCheck className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span className="ml-2 text-xs">
                {copied ? 'Copied!' : 'Copy'}
              </span>
            </Button>
            <Button
              onClick={handleDownload}
              variant="ghost"
              size="sm"
              className="h-8 px-3"
            >
              <Download className="h-4 w-4" />
              <span className="ml-2 text-xs">Download</span>
            </Button>
          </div>
        </div>
        <div className="p-4 bg-background/50">
          <pre className="text-sm overflow-x-auto">
            <code className="text-foreground font-mono">
              {code}
            </code>
          </pre>
        </div>
      </Card>
    </div>
  );
};

export default CodeOutput;
