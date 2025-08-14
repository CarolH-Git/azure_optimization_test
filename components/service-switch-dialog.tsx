"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, Link, RotateCcw, ArrowRight, Brain, TrendingUp } from "lucide-react"

interface ServiceSwitchDialogProps {
  isOpen: boolean
  currentService: string
  newService: string
  confidence?: number
  recommendation?: {
    keepHistory: boolean
    reason: string
    taskType: "chain" | "separate"
  }
  onConfirm: (keepHistory: boolean, isChainTask: boolean) => void
  onCancel: () => void
}

export function ServiceSwitchDialog({
  isOpen,
  currentService,
  newService,
  confidence = 0,
  recommendation,
  onConfirm,
  onCancel,
}: ServiceSwitchDialogProps) {
  const [taskType, setTaskType] = useState<"chain" | "separate">(recommendation?.taskType || "separate")
  const [keepHistory, setKeepHistory] = useState(recommendation?.keepHistory || false)

  useEffect(() => {
    if (recommendation) {
      setTaskType(recommendation.taskType)
      setKeepHistory(recommendation.keepHistory)
    }
  }, [recommendation])

  const handleConfirm = () => {
    onConfirm(keepHistory, taskType === "chain")
  }

  const formatServiceName = (service: string) => {
    return service.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const getConfidenceColor = (conf: number) => {
    if (conf > 0.6) return "bg-green-100 text-green-800 border-green-200"
    if (conf > 0.3) return "bg-yellow-100 text-yellow-800 border-yellow-200"
    return "bg-red-100 text-red-800 border-red-200"
  }

  const getConfidenceLabel = (conf: number) => {
    if (conf > 0.6) return "High Confidence"
    if (conf > 0.3) return "Medium Confidence"
    return "Low Confidence"
  }

  return (
    <Dialog open={isOpen} onOpenChange={onCancel}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-500" />
            Service Switch Detected
            {confidence > 0 && (
              <Badge className={getConfidenceColor(confidence)}>
                <Brain className="w-3 h-3 mr-1" />
                {getConfidenceLabel(confidence)}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Service Transition Visual */}
          <Card className="bg-gray-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-center gap-3">
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                    <MessageSquare className="w-6 h-6 text-blue-600" />
                  </div>
                  <p className="text-sm font-medium">{formatServiceName(currentService)}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-2">
                    <MessageSquare className="w-6 h-6 text-green-600" />
                  </div>
                  <p className="text-sm font-medium">{formatServiceName(newService)}</p>
                </div>
              </div>
              {confidence > 0 && (
                <div className="mt-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <TrendingUp className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">Relationship Score: {Math.round(confidence * 100)}%</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {recommendation && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Brain className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-900">AI Recommendation</p>
                    <p className="text-sm text-blue-700 mt-1">{recommendation.reason}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Task Type Selection */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Is this a related task?</Label>
            <RadioGroup value={taskType} onValueChange={(value) => setTaskType(value as "chain" | "separate")}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="chain" id="chain" />
                <Label htmlFor="chain" className="flex items-center gap-2 cursor-pointer">
                  <Link className="w-4 h-4 text-blue-500" />
                  <div>
                    <p className="font-medium">Chain Task</p>
                    <p className="text-sm text-gray-600">This task is related to my previous conversation</p>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="separate" id="separate" />
                <Label htmlFor="separate" className="flex items-center gap-2 cursor-pointer">
                  <RotateCcw className="w-4 h-4 text-orange-500" />
                  <div>
                    <p className="font-medium">Separate Task</p>
                    <p className="text-sm text-gray-600">This is a new, unrelated task</p>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* History Management */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Chat History</Label>
            <RadioGroup
              value={keepHistory ? "keep" : "clear"}
              onValueChange={(value) => setKeepHistory(value === "keep")}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="keep" id="keep" />
                <Label htmlFor="keep" className="cursor-pointer">
                  <p className="font-medium">Keep previous chat history</p>
                  <p className="text-sm text-gray-600">Maintain context from {formatServiceName(currentService)}</p>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="clear" id="clear" />
                <Label htmlFor="clear" className="cursor-pointer">
                  <p className="font-medium">Start fresh</p>
                  <p className="text-sm text-gray-600">Clear chat history for a clean start</p>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Dynamic Recommendation based on current selection */}
          {taskType === "chain" && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <strong>Recommendation:</strong> Keep chat history to maintain context for your chain task.
              </p>
            </div>
          )}

          {taskType === "separate" && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
              <p className="text-sm text-orange-800">
                <strong>Recommendation:</strong> Start fresh to avoid confusion between different tasks.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>Continue to {formatServiceName(newService)}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
