import { CheckCircle2, Loader2, Sparkles, Code } from "lucide-react";
import { Card } from "@/components/ui/card";

interface AgentWorkflowProps {
  plannerActive: boolean;
  plannerComplete: boolean;
  developerActive: boolean;
  developerComplete: boolean;
}

const AgentWorkflow = ({
  plannerActive,
  plannerComplete,
  developerActive,
  developerComplete,
}: AgentWorkflowProps) => {
  return (
    <div className="flex items-center justify-center gap-4 py-8">
      {/* Planner Agent */}
      <Card className="relative overflow-hidden p-6 bg-card border-border transition-smooth">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-lg transition-smooth ${
            plannerActive ? 'bg-secondary/20 gradient-secondary glow' : 
            plannerComplete ? 'bg-success/20' : 'bg-muted'
          }`}>
            {plannerActive ? (
              <Loader2 className="h-6 w-6 text-secondary animate-spin" />
            ) : plannerComplete ? (
              <CheckCircle2 className="h-6 w-6 text-success" />
            ) : (
              <Sparkles className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-sm">Planner Agent</h3>
            <p className="text-xs text-muted-foreground">
              {plannerActive ? 'Refining prompt...' : 
               plannerComplete ? 'Prompt refined' : 'Ready'}
            </p>
          </div>
        </div>
        {plannerActive && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-secondary/10 to-transparent animate-pulse" />
        )}
      </Card>

      {/* Arrow */}
      <div className="flex items-center">
        <div className={`h-0.5 w-12 transition-smooth ${
          plannerComplete ? 'bg-primary glow' : 'bg-border'
        }`} />
        <div className={`w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent transition-smooth ${
          plannerComplete ? 'border-l-8 border-l-primary' : 'border-l-8 border-l-border'
        }`} />
      </div>

      {/* Developer Agent */}
      <Card className="relative overflow-hidden p-6 bg-card border-border transition-smooth">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-lg transition-smooth ${
            developerActive ? 'bg-primary/20 gradient-primary glow' : 
            developerComplete ? 'bg-success/20' : 'bg-muted'
          }`}>
            {developerActive ? (
              <Loader2 className="h-6 w-6 text-primary animate-spin" />
            ) : developerComplete ? (
              <CheckCircle2 className="h-6 w-6 text-success" />
            ) : (
              <Code className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-sm">Developer Agent</h3>
            <p className="text-xs text-muted-foreground">
              {developerActive ? 'Generating code...' : 
               developerComplete ? 'Code generated' : 'Waiting'}
            </p>
          </div>
        </div>
        {developerActive && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent animate-pulse" />
        )}
      </Card>
    </div>
  );
};

export default AgentWorkflow;
