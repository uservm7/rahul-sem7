import { useState } from "react";
import { Copy, Download, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import JSZip from "jszip";

interface CodeOutputProps {
  code: string;
  refinedPrompt: string;
}

interface CodeFile {
  filename: string;
  content: string;
  path: string;
}

// Parse code blocks and extract files from LLM output
// Primary method: Extract file names from markdown headings (### filename.ext) before code blocks
// Fallback: Extract from comments inside code blocks
const parseCodeBlocks = (code: string): CodeFile[] => {
  const files: CodeFile[] = [];
  
  // Split code into sections to find markdown headings before code blocks
  // Pattern: Look for markdown headings (###, ##, #) followed by code blocks
  // Format: ### filename.ext\n```language\ncode```
  
  // First, try to find all markdown headings with file names
  // Match: ### filename.ext or ## filename.ext or # filename.ext
  const headingRegex = /^#{1,3}\s+([^\n]+\.\w+)$/gim;
  
  // Find all code blocks with their positions
  const codeBlockRegex = /```(\w+)?\s*\n?([\s\S]*?)```/g;
  const codeBlocks: Array<{ language: string; content: string; startIndex: number; endIndex: number }> = [];
  
  let match;
  while ((match = codeBlockRegex.exec(code)) !== null) {
    codeBlocks.push({
      language: match[1] || 'text',
      content: match[2].trim(),
      startIndex: match.index,
      endIndex: match.index + match[0].length,
    });
  }
  
  // For each code block, try to find the preceding markdown heading
  codeBlocks.forEach((block, blockIndex) => {
    let filename = '';
    let content = block.content;
    
    // Method 1: Look for markdown heading before this code block
    // Search backwards from the code block start for the nearest heading with a file extension
    // Increase search window to 1000 characters to find headings
    const searchStart = Math.max(0, block.startIndex - 1000);
    const textBeforeBlock = code.substring(searchStart, block.startIndex);
    
    // Try to find heading patterns: ### filename.ext or ## filename.ext or # filename.ext
    // Look for the closest heading before the code block
    const lines = textBeforeBlock.split('\n');
    
    // Search from the end (closest to code block) backwards
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      // Match markdown heading with file extension (supports various formats)
      // Pattern: # filename.ext or ## filename.ext or ### filename.ext
      // Also handles cases like: ### index.html or ###src/main.py
      const headingMatch = line.match(/^#{1,6}\s+(.+\.\w+)\s*$/);
      if (headingMatch) {
        filename = headingMatch[1].trim();
        // Remove any leading/trailing special characters
        filename = filename.replace(/^[`'"]+|['"`]+$/g, '').trim();
        break; // Found the closest heading, stop searching
      }
    }
    
    // Also try a more flexible regex that matches headings anywhere in the text before block
    if (!filename) {
      // Match headings that might have file paths or special characters
      const headingMatches = Array.from(textBeforeBlock.matchAll(/^#{1,6}\s+([^\n#]+\.\w+)\s*$/gim));
      if (headingMatches.length > 0) {
        // Get the last (closest) heading before this code block
        const lastHeading = headingMatches[headingMatches.length - 1];
        filename = lastHeading[1].trim();
        filename = filename.replace(/^[`'"]+|['"`]+$/g, '').trim();
      }
    }
    
    // Method 2: If no heading found, look for file name in comments (first line of code)
    if (!filename) {
      // Check for HTML comments
      const htmlCommentMatch = content.match(/^<!--\s*([^\n<>]+\.\w+)\s*-->/im);
      if (htmlCommentMatch) {
        filename = htmlCommentMatch[1].trim();
        content = content.replace(/^<!--\s*[^\n]+\s*-->\s*\n?/im, '');
      }
    }
    
    if (!filename) {
      // Check for CSS/SCSS comments
      const cssCommentMatch = content.match(/^\/\*\s*([^\n*]+\.\w+)\s*\*\//im);
      if (cssCommentMatch) {
        filename = cssCommentMatch[1].trim();
        content = content.replace(/^\/\*\s*[^\n*]+\s*\*\/\s*\n?/im, '');
      }
    }
    
    if (!filename) {
      // Check for JS/TS/Python comments
      const commentMatch = content.match(/^(?:\/\/|\/\*|#)\s*([^\n]+\.\w+)\s*(?:\*\/)?/im);
      if (commentMatch) {
        filename = commentMatch[1].trim();
        content = content.replace(/^(?:\/\/|\/\*|#)\s*[^\n]+\s*(?:\*\/)?\s*\n?/im, '');
      }
    }
    
    if (!filename) {
      // Check for generic comment patterns in first 3 lines
      const firstLines = content.split('\n').slice(0, 3).join('\n');
      const genericMatch = firstLines.match(/(?:<!--|\/\/|\/\*|#)\s*([^\n/<>*]+\.\w+)\s*(?:-->|\*\/)?/i);
      if (genericMatch) {
        filename = genericMatch[1].trim();
        // Remove the comment line
        const lines = content.split('\n');
        const commentLineIndex = lines.findIndex(line => 
          /(?:<!--|\/\/|\/\*|#)\s*[^\n/<>*]+\.\w+\s*(?:-->|\*\/)?/i.test(line)
        );
        if (commentLineIndex !== -1) {
          lines.splice(commentLineIndex, 1);
          content = lines.join('\n').trim();
        }
      }
    }
    
    // Only add file if filename was found (no hardcoded defaults)
    if (filename) {
      // Clean up filename (remove any path separators and sanitize)
      filename = filename.split('/').pop()?.split('\\').pop() || filename;
      filename = filename.trim();
      
      // Remove leading/trailing whitespace and special characters that might be in heading
      filename = filename.replace(/^[#\s]+/, '').replace(/[\s#]+$/, '').trim();
      
      if (filename && filename.includes('.')) {
        files.push({
          filename,
          content: content.trim(),
          path: filename,
        });
      }
    }
  });
  
  return files;
};

const CodeOutput = ({ code, refinedPrompt }: CodeOutputProps) => {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Code copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      
      // Parse code blocks to extract files
      const files = parseCodeBlocks(code);
      
      if (files.length === 0) {
        // Log detailed error for debugging
        console.error("Failed to parse files from code. Code sample:", code.substring(0, 1000));
        console.error("Code blocks found:", code.match(/```/g)?.length || 0);
        console.error("Headings found:", code.match(/^#{1,6}\s+.+\.\w+\s*$/gim)?.length || 0);
        
        toast.error("No file names found. Ensure file names are in markdown headings (### filename.ext) before each code block.", {
          duration: 5000,
        });
        return;
      }
      
      console.log("Parsed files:", files.map(f => f.filename));
      
      // Create a new zip file
      const zip = new JSZip();
      
      // Add each file to the zip
      files.forEach((file) => {
        zip.file(file.path, file.content);
      });
      
      // Generate zip file
      const blob = await zip.generateAsync({ type: 'blob' });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Generate project name - use a descriptive name based on files
      let projectName = 'project';
      if (files.length === 1) {
        // Single file: use filename without extension
        projectName = files[0].filename.replace(/\.[^/.]+$/, '');
      } else if (files.length > 1) {
        // Multiple files: try to find index.html or main file, otherwise use first file
        const indexFile = files.find(f => 
          f.filename.toLowerCase().includes('index') || 
          f.filename.toLowerCase().includes('main')
        );
        if (indexFile) {
          projectName = indexFile.filename.replace(/\.[^/.]+$/, '');
        } else {
          projectName = files[0].filename.replace(/\.[^/.]+$/, '');
        }
      }
      
      // Sanitize project name
      projectName = projectName.replace(/[^a-z0-9]/gi, '-').toLowerCase();
      if (!projectName) projectName = 'project';
      
      a.download = `${projectName}.zip`;
      
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success(`Downloaded ${files.length} file(s) as ${projectName}.zip`);
    } catch (error) {
      console.error('Error creating zip file:', error);
      toast.error("Failed to create project zip file");
    } finally {
      setIsDownloading(false);
    }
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
              disabled={isDownloading}
            >
              <Download className="h-4 w-4" />
              <span className="ml-2 text-xs">
                {isDownloading ? 'Downloading...' : 'Download'}
              </span>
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
