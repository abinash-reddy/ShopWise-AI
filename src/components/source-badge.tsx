import { Badge } from "@/components/ui/badge";
import type { DataSourceType } from "@/types/shopwise";
import { CheckCircle2, FlaskConical, Link2, PenLine } from "lucide-react";

export function SourceBadge({
  sourceType,
  isDemo,
}: {
  sourceType?: DataSourceType;
  isDemo?: boolean;
}) {
  if (isDemo || sourceType === "demo") {
    return (
      <Badge variant="warning" title="Illustrative demo entry — not a live verified product listing">
        <FlaskConical className="h-3 w-3" />
        Demo Data
      </Badge>
    );
  }
  if (sourceType === "verified-feed") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        Verified Feed
      </Badge>
    );
  }
  if (sourceType === "user-url") {
    return (
      <Badge variant="default">
        <Link2 className="h-3 w-3" />
        URL Imported
      </Badge>
    );
  }
  return (
    <Badge variant="violet">
      <PenLine className="h-3 w-3" />
      User Added
    </Badge>
  );
}
