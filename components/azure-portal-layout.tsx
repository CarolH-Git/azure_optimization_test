"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, Cloud, Database, Shield, Cpu, Globe } from "lucide-react"

interface AzurePortalLayoutProps {
  currentService: string
  onServiceSwitch: (service: string) => void
  onToggleCopilot: () => void
  showCopilot: boolean
  contextSwitcherComponent?: React.ReactNode
}

const services = [
  { id: "virtual-machines", name: "Virtual Machines", icon: Cpu, color: "bg-blue-500" },
  { id: "storage", name: "Storage Accounts", icon: Database, color: "bg-green-500" },
  { id: "networking", name: "Virtual Networks", icon: Globe, color: "bg-purple-500" },
  { id: "security", name: "Key Vault", icon: Shield, color: "bg-red-500" },
  { id: "app-services", name: "App Services", icon: Cloud, color: "bg-orange-500" },
  { id: "databases", name: "SQL Databases", icon: Database, color: "bg-indigo-500" },
]

export function AzurePortalLayout({
  currentService,
  onServiceSwitch,
  onToggleCopilot,
  showCopilot,
  contextSwitcherComponent,
}: AzurePortalLayoutProps) {
  const currentServiceData = services.find((s) => s.id === currentService)

  return (
    <div className="flex h-screen">
      {/* Sidebar Navigation */}
      <div className="w-64 bg-white border-r border-gray-200 p-4">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
            <Cloud className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-lg">Azure Portal</span>
        </div>

        <nav className="space-y-2">
          {services.map((service) => {
            const Icon = service.icon
            return (
              <button
                key={service.id}
                onClick={() => onServiceSwitch(service.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                  currentService === service.id ? "bg-blue-50 text-blue-700 border border-blue-200" : "hover:bg-gray-50"
                }`}
              >
                <div className={`w-8 h-8 ${service.color} rounded flex items-center justify-center`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <span className="font-medium">{service.name}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {currentServiceData && (
              <>
                <div className={`w-10 h-10 ${currentServiceData.color} rounded flex items-center justify-center`}>
                  <currentServiceData.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold">{currentServiceData.name}</h1>
                  <p className="text-sm text-gray-600">
                    Manage and monitor your {currentServiceData.name.toLowerCase()}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {contextSwitcherComponent}
            <Button
              onClick={onToggleCopilot}
              variant={showCopilot ? "default" : "outline"}
              className="flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              Copilot
            </Button>
          </div>
        </header>

        {/* Service Content */}
        <main className="flex-1 p-6 overflow-auto">
          <ServiceContent service={currentService} />
        </main>
      </div>
    </div>
  )
}

function ServiceContent({ service }: { service: string }) {
  const getServiceContent = () => {
    switch (service) {
      case "virtual-machines":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Virtual Machines</h2>
              <Button>Create VM</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    web-server-01
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Running
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">Standard_B2s • East US</p>
                  <p className="text-sm text-gray-600">Ubuntu 22.04 LTS</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    db-server-01
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                      Stopped
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">Standard_D2s_v3 • West US 2</p>
                  <p className="text-sm text-gray-600">Windows Server 2022</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )
      case "storage":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Storage Accounts</h2>
              <Button>Create Storage Account</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>mystorageaccount001</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">General Purpose v2 • East US</p>
                  <p className="text-sm text-gray-600">Hot Access Tier • 2.3 GB used</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )
      case "databases":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">SQL Databases</h2>
              <Button>Create SQL Database</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>sqldb-prod-01</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">Standard • East US</p>
                  <p className="text-sm text-gray-600">5 GB used • 20 DTUs</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>sqldb-dev-01</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">Basic • West US</p>
                  <p className="text-sm text-gray-600">1 GB used • 5 DTUs</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )
      default:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold capitalize">{service.replace("-", " ")}</h2>
            <Card>
              <CardContent className="p-6">
                <p className="text-gray-600">Service content for {service} would be displayed here.</p>
              </CardContent>
            </Card>
          </div>
        )
    }
  }

  return getServiceContent()
}
