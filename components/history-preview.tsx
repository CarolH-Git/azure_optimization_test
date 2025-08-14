"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { MessageSquare, Bot, User, Clock, ArrowRight } from "lucide-react"

interface ChatMessage {
  id: string
  message: string
  sender: "user" | "copilot"
  timestamp: Date
  service?: string
}

interface HistoryPreviewProps {
  messages: ChatMessage[]
  title?: string
  onRestore?: () => void
  showRestoreButton?: boolean
  maxHeight?: string
}

export function HistoryPreview({
  messages,
  title = "Chat History Preview",
  onRestore,
  showRestoreButton = false,
  maxHeight = "h-64",
}: HistoryPreviewProps) {
  const getMessagePreview = (message: string, maxLength = 80) => {
    return message.length > maxLength ? message.substring(0, maxLength) + "..." : message
  }

  const getServiceBadgeColor = (service?: string) => {
    const colors = {
      "virtual-machines": "bg-blue-100 text-blue-800",
      storage: "bg-green-100 text-green-800",
      networking: "bg-purple-100 text-purple-800",
      security: "bg-red-100 text-red-800",
      "app-services": "bg-orange-100 text-orange-800",
    }
    return colors[service as keyof typeof colors] || "bg-gray-100 text-gray-800"
  }

  const formatServiceName = (service?: string) => {
    if (!service) return "Unknown"
    return service.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  if (messages.length === 0) {
    return (
      <Card className="w-full">
        <CardContent className="p-6 text-center">
          <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">No chat history to preview</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            {title}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {messages.length} messages
            </Badge>
            {showRestoreButton && onRestore && (
              <Button variant="outline" size="sm" onClick={onRestore}>
                <ArrowRight className="w-4 h-4 mr-1" />
                Restore
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className={maxHeight}>
          <div className="space-y-3">
            {messages.map((message, index) => (
              <div key={message.id} className="flex gap-3 group">
                <div className="flex-shrink-0 mt-1">
                  {message.sender === "user" ? (
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <User className="w-3 h-3 text-white" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <Bot className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium capitalize">{message.sender}</span>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      {message.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                    {message.service && (
                      <Badge className={`text-xs ${getServiceBadgeColor(message.service)}`}>
                        {formatServiceName(message.service)}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">{getMessagePreview(message.message)}</p>
                  {index < messages.length - 1 && <div className="mt-3 border-b border-gray-100"></div>}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
