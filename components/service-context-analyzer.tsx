"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { TrendingUp, BarChart3, Clock } from "lucide-react"

interface ServiceContextAnalyzerProps {
  currentService: string
  previousService: string | null
  confidence: number
  isRelatedTransition: boolean
  transitionHistory: Array<{
    from: string
    to: string
    timestamp: Date
    chatContext: string[]
  }>
}

export function ServiceContextAnalyzer({
  currentService,
  previousService,
  confidence,
  isRelatedTransition,
  transitionHistory,
}: ServiceContextAnalyzerProps) {
  const formatServiceName = (service: string) => {
    return service.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const getConfidenceColor = (conf: number) => {
    if (conf > 0.7) return "text-green-600"
    if (conf > 0.4) return "text-yellow-600"
    return "text-red-600"
  }

  const getConfidenceLabel = (conf: number) => {
    if (conf > 0.7) return "High"
    if (conf > 0.4) return "Medium"
    return "Low"
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <BarChart3 className="w-4 h-4" />
          Service Context Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Transition */}
        {previousService && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Current Transition</span>
              <Badge variant={isRelatedTransition ? "default" : "secondary"}>
                {isRelatedTransition ? "Related" : "Separate"}
              </Badge>
            </div>
            <div className="text-sm text-gray-600">
              {formatServiceName(previousService)} → {formatServiceName(currentService)}
            </div>
          </div>
        )}

        {/* Confidence Score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Relationship Confidence</span>
            <span className={`text-sm font-medium ${getConfidenceColor(confidence)}`}>
              {getConfidenceLabel(confidence)} ({Math.round(confidence * 100)}%)
            </span>
          </div>
          <Progress value={confidence * 100} className="h-2" />
        </div>

        {/* Recent Activity */}
        {transitionHistory.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium">Recent Activity</span>
            </div>
            <div className="space-y-1">
              {transitionHistory
                .slice(-3)
                .reverse()
                .map((transition, index) => (
                  <div key={index} className="text-xs text-gray-600 flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    {formatServiceName(transition.from)} → {formatServiceName(transition.to)}
                    <span className="text-gray-400">
                      {transition.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Insights */}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-blue-500" />
            <span className="text-sm font-medium">AI Insights</span>
          </div>
          <p className="text-xs text-gray-600">
            {confidence > 0.6
              ? "Strong indicators suggest this is part of a workflow. Consider keeping chat history."
              : confidence > 0.3
                ? "Some relationship detected between services. Context may be helpful."
                : "Services appear unrelated. Fresh start recommended for clarity."}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
