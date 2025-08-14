"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Grid3X3,
  MessageSquare,
  Clock,
  Search,
  ArrowRight,
  Zap,
  TrendingUp,
  ChevronDown,
  Star,
  Activity,
} from "lucide-react"

interface ChatMessage {
  id: string
  message: string
  sender: "user" | "copilot"
  timestamp: Date
  service?: string
}

interface ChatSession {
  id: string
  service: string
  messages: ChatMessage[]
  startTime: Date
  lastActivity: Date
  messageCount: number
  isActive: boolean
}

interface ServiceContextSwitcherProps {
  currentService: string
  sessions: ChatSession[]
  onServiceSwitch: (service: string, sessionId?: string) => void
  onCreateNewSession: (service: string) => void
  serviceRelationships: Record<string, string[]>
  transitionHistory: Array<{
    from: string
    to: string
    timestamp: Date
    chatContext: string[]
  }>
}

const services = [
  { id: "virtual-machines", name: "Virtual Machines", icon: "💻", color: "bg-blue-500", category: "Compute" },
  { id: "storage", name: "Storage Accounts", icon: "💾", color: "bg-green-500", category: "Storage" },
  { id: "networking", name: "Virtual Networks", icon: "🌐", color: "bg-purple-500", category: "Networking" },
  { id: "security", name: "Key Vault", icon: "🔐", color: "bg-red-500", category: "Security" },
  { id: "app-services", name: "App Services", icon: "☁️", color: "bg-orange-500", category: "Compute" },
  { id: "databases", name: "SQL Databases", icon: "🗄️", color: "bg-indigo-500", category: "Data" },
  { id: "monitoring", name: "Monitor", icon: "📊", color: "bg-yellow-500", category: "Management" },
  { id: "ai-services", name: "AI Services", icon: "🤖", color: "bg-pink-500", category: "AI + ML" },
]

export function ServiceContextSwitcher({
  currentService,
  sessions,
  onServiceSwitch,
  onCreateNewSession,
  serviceRelationships,
  transitionHistory,
}: ServiceContextSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")

  const formatServiceName = (service: string) => {
    return service.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const getServiceData = (serviceId: string) => {
    return services.find((s) => s.id === serviceId) || services[0]
  }

  // Get active sessions grouped by service
  const sessionsByService = useMemo(() => {
    return sessions.reduce(
      (acc, session) => {
        if (!acc[session.service]) {
          acc[session.service] = []
        }
        acc[session.service].push(session)
        return acc
      },
      {} as Record<string, ChatSession[]>,
    )
  }, [sessions])

  // Get suggested services based on current context
  const suggestedServices = useMemo(() => {
    const related = serviceRelationships[currentService] || []
    const recentTransitions = transitionHistory
      .slice(-5)
      .map((t) => t.to)
      .filter((service) => service !== currentService)

    const suggestions = [...new Set([...related, ...recentTransitions])]
    return suggestions.slice(0, 4)
  }, [currentService, serviceRelationships, transitionHistory])

  // Filter services based on search and category
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch = service.name.toLowerCase().includes(searchQuery.toLowerCase()) || searchQuery === ""
      const matchesCategory = selectedCategory === "all" || service.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [searchQuery, selectedCategory])

  // Get categories
  const categories = useMemo(() => {
    const cats = [...new Set(services.map((s) => s.category))]
    return ["all", ...cats]
  }, [])

  // Get service activity stats
  const getServiceStats = (serviceId: string) => {
    const serviceSessions = sessionsByService[serviceId] || []
    const totalMessages = serviceSessions.reduce((sum, session) => sum + session.messageCount, 0)
    const lastActivity = serviceSessions.reduce(
      (latest, session) => (!latest || session.lastActivity > latest ? session.lastActivity : latest),
      null as Date | null,
    )

    return {
      sessionCount: serviceSessions.length,
      messageCount: totalMessages,
      lastActivity,
      isActive: serviceSessions.some((s) => s.isActive),
    }
  }

  const handleServiceSelect = (serviceId: string, sessionId?: string) => {
    onServiceSwitch(serviceId, sessionId)
    setIsOpen(false)
  }

  const handleNewSession = (serviceId: string) => {
    onCreateNewSession(serviceId)
    setIsOpen(false)
  }

  const getLastMessage = (session: ChatSession) => {
    const lastMessage = session.messages[session.messages.length - 1]
    if (!lastMessage) return "No messages"
    const preview = lastMessage.message.length > 50 ? lastMessage.message.substring(0, 50) + "..." : lastMessage.message
    return `${lastMessage.sender === "user" ? "You" : "Copilot"}: ${preview}`
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2 bg-transparent">
            <div className={`w-4 h-4 ${getServiceData(currentService).color} rounded`}></div>
            {formatServiceName(currentService)}
            <ChevronDown className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuLabel>Quick Switch</DropdownMenuLabel>
          {suggestedServices.map((serviceId) => {
            const serviceData = getServiceData(serviceId)
            const stats = getServiceStats(serviceId)
            return (
              <DropdownMenuItem key={serviceId} onClick={() => handleServiceSelect(serviceId)}>
                <div className="flex items-center gap-3 w-full">
                  <div className={`w-3 h-3 ${serviceData.color} rounded`}></div>
                  <div className="flex-1">
                    <div className="font-medium">{serviceData.name}</div>
                    {stats.sessionCount > 0 && (
                      <div className="text-xs text-gray-500">
                        {stats.sessionCount} session{stats.sessionCount !== 1 ? "s" : ""} • {stats.messageCount}{" "}
                        messages
                      </div>
                    )}
                  </div>
                  {stats.isActive && <div className="w-2 h-2 bg-green-500 rounded-full"></div>}
                </div>
              </DropdownMenuItem>
            )
          })}
          <DropdownMenuSeparator />
          <DialogTrigger asChild>
            <DropdownMenuItem>
              <Grid3X3 className="w-4 h-4 mr-2" />
              View All Services
            </DropdownMenuItem>
          </DialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogContent className="max-w-5xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" />
            Service Context Switcher
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search and Filter */}
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === "all" ? "All Categories" : category}
                </option>
              ))}
            </select>
          </div>

          <Tabs defaultValue="services" className="w-full">
            <TabsList>
              <TabsTrigger value="services">All Services</TabsTrigger>
              <TabsTrigger value="active">Active Sessions</TabsTrigger>
              <TabsTrigger value="suggested">Smart Suggestions</TabsTrigger>
            </TabsList>

            <TabsContent value="services" className="space-y-4">
              <ScrollArea className="h-96">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredServices.map((service) => {
                    const stats = getServiceStats(service.id)
                    const isCurrentService = service.id === currentService

                    return (
                      <Card
                        key={service.id}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          isCurrentService ? "ring-2 ring-blue-500 bg-blue-50" : ""
                        }`}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 ${service.color} rounded-lg flex items-center justify-center`}>
                                <span className="text-white text-lg">{service.icon}</span>
                              </div>
                              <div>
                                <CardTitle className="text-sm">{service.name}</CardTitle>
                                <Badge variant="outline" className="text-xs mt-1">
                                  {service.category}
                                </Badge>
                              </div>
                            </div>
                            {isCurrentService && <Badge className="bg-blue-500">Current</Badge>}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {stats.sessionCount > 0 ? (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">Sessions</span>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary">{stats.sessionCount}</Badge>
                                    {stats.isActive && <div className="w-2 h-2 bg-green-500 rounded-full"></div>}
                                  </div>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">Messages</span>
                                  <Badge variant="outline">{stats.messageCount}</Badge>
                                </div>
                                {stats.lastActivity && (
                                  <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <Clock className="w-3 h-3" />
                                    {stats.lastActivity.toLocaleDateString()}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="text-center text-gray-500 py-2">
                                <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                                <p className="text-xs">No active sessions</p>
                              </div>
                            )}

                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleServiceSelect(service.id)}
                                className="flex-1"
                                variant={isCurrentService ? "secondary" : "default"}
                              >
                                {isCurrentService ? "Current" : "Switch"}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => handleNewSession(service.id)}>
                                New
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="active" className="space-y-4">
              <ScrollArea className="h-96">
                {Object.keys(sessionsByService).length === 0 ? (
                  <div className="text-center text-gray-500 py-12">
                    <Activity className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No active sessions</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(sessionsByService).map(([serviceId, serviceSessions]) => {
                      const serviceData = getServiceData(serviceId)
                      return (
                        <Card key={serviceId}>
                          <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 ${serviceData.color} rounded-lg flex items-center justify-center`}
                              >
                                <span className="text-white">{serviceData.icon}</span>
                              </div>
                              {serviceData.name}
                              <Badge variant="secondary">{serviceSessions.length} sessions</Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              {serviceSessions.map((session) => (
                                <div
                                  key={session.id}
                                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                                  onClick={() => handleServiceSelect(serviceId, session.id)}
                                >
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-sm font-medium">
                                        Session {session.id.split("-").pop()?.substring(0, 6)}
                                      </span>
                                      {session.isActive && <Badge className="bg-green-500 text-xs">Active</Badge>}
                                    </div>
                                    <p className="text-xs text-gray-600">{getLastMessage(session)}</p>
                                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                                      <div className="flex items-center gap-1">
                                        <MessageSquare className="w-3 h-3" />
                                        {session.messageCount}
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {session.lastActivity.toLocaleTimeString([], {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                  <ArrowRight className="w-4 h-4 text-gray-400" />
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="suggested" className="space-y-4">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Zap className="w-5 h-5 text-yellow-500" />
                      Smart Suggestions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {suggestedServices.map((serviceId) => {
                        const serviceData = getServiceData(serviceId)
                        const stats = getServiceStats(serviceId)
                        const isRelated = serviceRelationships[currentService]?.includes(serviceId)
                        const isRecent = transitionHistory
                          .slice(-3)
                          .some((t) => t.to === serviceId && t.from === currentService)

                        return (
                          <div
                            key={serviceId}
                            className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                            onClick={() => handleServiceSelect(serviceId)}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-10 h-10 ${serviceData.color} rounded-lg flex items-center justify-center`}
                              >
                                <span className="text-white">{serviceData.icon}</span>
                              </div>
                              <div>
                                <div className="font-medium">{serviceData.name}</div>
                                <div className="flex items-center gap-2 mt-1">
                                  {isRelated && (
                                    <Badge variant="outline" className="text-xs">
                                      <Star className="w-3 h-3 mr-1" />
                                      Related
                                    </Badge>
                                  )}
                                  {isRecent && (
                                    <Badge variant="outline" className="text-xs">
                                      <TrendingUp className="w-3 h-3 mr-1" />
                                      Recent
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              {stats.sessionCount > 0 && (
                                <div className="text-sm text-gray-600">{stats.sessionCount} sessions</div>
                              )}
                              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-blue-500" />
                      Recent Transitions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {transitionHistory.slice(-5).map((transition, index) => (
                        <div key={index} className="flex items-center gap-3 text-sm">
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 ${getServiceData(transition.from).color} rounded`}></div>
                            <span>{formatServiceName(transition.from)}</span>
                          </div>
                          <ArrowRight className="w-3 h-3 text-gray-400" />
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 ${getServiceData(transition.to).color} rounded`}></div>
                            <span>{formatServiceName(transition.to)}</span>
                          </div>
                          <div className="text-xs text-gray-500 ml-auto">
                            {transition.timestamp.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  )
}
