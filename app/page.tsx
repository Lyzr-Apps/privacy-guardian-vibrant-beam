'use client'

/**
 * Privacy Guardian - PII Scanner Application
 *
 * Scans text for Personally Identifiable Information (PII) using AI agent
 * Agent ID: 6985827149f279d47448a5a4
 */

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  FaShieldAlt,
  FaCopy,
  FaCheck,
  FaExclamationTriangle,
  FaCheckCircle,
  FaHistory,
  FaScan,
  FaTrash,
  FaDownload,
  FaSpinner
} from 'react-icons/fa'

// Agent Configuration
const PII_SCANNER_AGENT_ID = '6985827149f279d47448a5a4'

// TypeScript Interfaces based on actual agent response
interface PIIFinding {
  type: string
  value?: string
  location?: string
  confidence?: string
  count?: number
}

interface PIIScanResult {
  has_pii: boolean
  redacted_text: string
  findings: PIIFinding[]
  confidence: 'high' | 'medium' | 'low'
  summary: string
}

interface ScanHistoryItem {
  id: string
  timestamp: string
  originalText: string
  result: PIIScanResult
  textPreview: string
}

type TabType = 'scanner' | 'history'

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>('scanner')
  const [inputText, setInputText] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState<PIIScanResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([])
  const [filterType, setFilterType] = useState<string>('all')

  // Load history from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('pii_scan_history')
    if (stored) {
      try {
        setScanHistory(JSON.parse(stored))
      } catch (e) {
        console.error('Failed to load history:', e)
      }
    }
  }, [])

  // Save history to localStorage whenever it changes
  useEffect(() => {
    if (scanHistory.length > 0) {
      localStorage.setItem('pii_scan_history', JSON.stringify(scanHistory))
    }
  }, [scanHistory])

  const handleScan = async () => {
    if (!inputText.trim()) return

    setScanning(true)
    setError(null)
    setScanResult(null)

    try {
      const result = await callAIAgent(inputText, PII_SCANNER_AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const scanData = result.response.result as PIIScanResult

        setScanResult(scanData)

        // Add to history
        const historyItem: ScanHistoryItem = {
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          originalText: inputText,
          result: scanData,
          textPreview: inputText.substring(0, 100) + (inputText.length > 100 ? '...' : '')
        }

        setScanHistory(prev => [historyItem, ...prev.slice(0, 49)]) // Keep last 50
      } else {
        setError(result.response.message || 'Failed to scan text')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setScanning(false)
    }
  }

  const handleCopy = async () => {
    if (!scanResult?.redacted_text) return

    try {
      await navigator.clipboard.writeText(scanResult.redacted_text)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch {
      // Fallback for clipboard
      const textArea = document.createElement('textarea')
      textArea.value = scanResult.redacted_text
      textArea.style.position = 'fixed'
      textArea.style.opacity = '0'
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    }
  }

  const handleNewScan = () => {
    setInputText('')
    setScanResult(null)
    setError(null)
    setCopySuccess(false)
  }

  const handleClearHistory = () => {
    if (confirm('Are you sure you want to clear all scan history?')) {
      setScanHistory([])
      localStorage.removeItem('pii_scan_history')
    }
  }

  const exportHistoryToCSV = () => {
    const headers = ['Timestamp', 'Text Preview', 'PII Found', 'Confidence', 'Summary']
    const rows = filteredHistory.map(item => [
      new Date(item.timestamp).toLocaleString(),
      `"${item.textPreview.replace(/"/g, '""')}"`,
      item.result.findings.map(f => f.type).join('; ') || 'None',
      item.result.confidence,
      `"${item.result.summary.replace(/"/g, '""')}"`
    ])

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pii-scan-history-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Group findings by type and count them
  const groupedFindings = scanResult?.findings.reduce((acc, finding) => {
    const type = finding.type
    if (!acc[type]) {
      acc[type] = 0
    }
    acc[type]++
    return acc
  }, {} as Record<string, number>) || {}

  // Get unique PII types from history for filter
  const allPiiTypes = Array.from(
    new Set(
      scanHistory.flatMap(item =>
        item.result.findings.map(f => f.type)
      )
    )
  )

  // Filter history
  const filteredHistory = scanHistory.filter(item => {
    if (filterType === 'all') return true
    return item.result.findings.some(f => f.type === filterType)
  })

  return (
    <div className="min-h-screen bg-[#1a1a2e] text-white">
      {/* Header */}
      <header className="border-b border-gray-700 bg-[#16162a]">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <FaShieldAlt className="text-4xl text-green-400" />
            <h1 className="text-3xl font-bold">Privacy Guardian</h1>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('scanner')}
              className={`px-6 py-2 rounded-t-lg font-medium transition-colors flex items-center gap-2 ${
                activeTab === 'scanner'
                  ? 'bg-[#1a1a2e] text-white'
                  : 'bg-transparent text-gray-400 hover:text-white'
              }`}
            >
              <FaScan />
              Scanner
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-6 py-2 rounded-t-lg font-medium transition-colors flex items-center gap-2 ${
                activeTab === 'history'
                  ? 'bg-[#1a1a2e] text-white'
                  : 'bg-transparent text-gray-400 hover:text-white'
              }`}
            >
              <FaHistory />
              History
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Scanner Tab */}
        {activeTab === 'scanner' && (
          <div className="space-y-6">
            {/* Input Card */}
            <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
              <div className="p-6 pb-4">
                <h2 className="text-xl font-semibold text-white">Scan Text for PII</h2>
              </div>
              <div className="p-6 pt-0 space-y-4">
                <div className="relative">
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Paste text to scan for PII..."
                    className="w-full min-h-[200px] p-4 bg-[#1a1a2e] border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent resize-y font-mono text-sm"
                    disabled={scanning}
                  />
                  <div className="absolute bottom-2 right-2 text-sm text-gray-400">
                    {inputText.length} characters
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={handleScan}
                    disabled={!inputText.trim() || scanning}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-green-500 hover:bg-green-600 text-white transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {scanning ? (
                      <>
                        <FaSpinner className="animate-spin w-4 h-4" />
                        Analyzing text for sensitive data...
                      </>
                    ) : (
                      <>
                        <FaScan className="w-4 h-4" />
                        Scan for PII
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleNewScan}
                    disabled={scanning}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <FaTrash className="w-4 h-4" />
                    Clear
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-900/20 border-2 border-red-500 rounded-lg shadow-sm">
                <div className="p-4">
                  <div className="flex items-center gap-2 text-red-400">
                    <FaExclamationTriangle className="w-5 h-5" />
                    <span>{error}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Results Section */}
            {scanResult && (
              <div className="space-y-6">
                {/* Status Banner */}
                <div className={`border-2 rounded-lg shadow-sm ${
                  scanResult.has_pii
                    ? scanResult.findings.length > 3
                      ? 'bg-red-900/20 border-red-500'
                      : 'bg-amber-900/20 border-amber-500'
                    : 'bg-green-900/20 border-green-500'
                }`}>
                  <div className="p-4">
                    <div className="flex items-center gap-3">
                      {scanResult.has_pii ? (
                        <FaExclamationTriangle className={`text-2xl ${
                          scanResult.findings.length > 3 ? 'text-red-400' : 'text-amber-400'
                        }`} />
                      ) : (
                        <FaCheckCircle className="text-2xl text-green-400" />
                      )}
                      <div>
                        <h3 className={`font-bold text-lg ${
                          scanResult.has_pii
                            ? scanResult.findings.length > 3
                              ? 'text-red-400'
                              : 'text-amber-400'
                            : 'text-green-400'
                        }`}>
                          {scanResult.has_pii
                            ? `${scanResult.findings.length} sensitive item${scanResult.findings.length !== 1 ? 's' : ''} detected`
                            : 'No sensitive data detected'}
                        </h3>
                        <p className="text-gray-300 text-sm">{scanResult.summary}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Findings Grid */}
                {scanResult.has_pii && scanResult.findings.length > 0 && (
                  <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                    <div className="p-6 pb-4">
                      <h2 className="text-lg font-semibold text-white">Detected PII Types</h2>
                    </div>
                    <div className="p-6 pt-0">
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(groupedFindings).map(([type, count]) => (
                          <span
                            key={type}
                            className="px-4 py-2 bg-amber-600 text-white rounded-full font-medium text-sm"
                          >
                            {type.toUpperCase()} ({count})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Comparison Panel */}
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Original Text */}
                  <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                    <div className="p-6 pb-4">
                      <h2 className="text-lg font-semibold text-gray-400">Original Text</h2>
                    </div>
                    <div className="p-6 pt-0">
                      <div className="p-4 bg-[#1a1a2e] rounded-lg border border-gray-600 min-h-[150px] max-h-[400px] overflow-y-auto">
                        <p className="text-gray-300 whitespace-pre-wrap break-words font-mono text-sm">
                          {inputText}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Redacted Text */}
                  <div className="bg-[#16162a] border-2 border-green-500 rounded-lg shadow-sm">
                    <div className="p-6 pb-4">
                      <h2 className="text-lg font-semibold text-green-400">Redacted Text</h2>
                    </div>
                    <div className="p-6 pt-0">
                      <div className="p-4 bg-[#1a1a2e] rounded-lg border border-green-500 min-h-[150px] max-h-[400px] overflow-y-auto">
                        <p className="text-white whitespace-pre-wrap break-words font-mono text-sm">
                          {scanResult.redacted_text}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Copy and Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-green-500 hover:bg-green-600 text-white transition-colors"
                  >
                    {copySuccess ? (
                      <>
                        <FaCheck className="w-4 h-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <FaCopy className="w-4 h-4" />
                        Copy Redacted Text
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleNewScan}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors"
                  >
                    New Scan
                  </button>
                </div>

                {/* Confidence Indicator */}
                <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                  <div className="p-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-400">Confidence Level:</span>
                      <span className={`font-medium ${
                        scanResult.confidence === 'high'
                          ? 'text-green-400'
                          : scanResult.confidence === 'medium'
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }`}>
                        {scanResult.confidence.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* Filter Bar */}
            {scanHistory.length > 0 && (
              <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                <div className="p-4">
                  <div className="flex flex-wrap gap-4 items-center justify-between">
                    <div className="flex items-center gap-3">
                      <label className="text-gray-400 text-sm">Filter by PII Type:</label>
                      <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="px-4 py-2 bg-[#1a1a2e] border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-400"
                      >
                        <option value="all">All Scans</option>
                        {allPiiTypes.map(type => (
                          <option key={type} value={type}>{type.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={exportHistoryToCSV}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors"
                      >
                        <FaDownload className="w-4 h-4" />
                        Export CSV
                      </button>
                      <button
                        onClick={handleClearHistory}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-red-600 text-red-400 hover:bg-red-900/20 transition-colors"
                      >
                        <FaTrash className="w-4 h-4" />
                        Clear History
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* History Table or Empty State */}
            {filteredHistory.length === 0 ? (
              <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                <div className="py-16 text-center p-6">
                  <FaHistory className="text-6xl text-gray-600 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-gray-400 mb-2">
                    {scanHistory.length === 0 ? 'No scans yet' : 'No matching scans found'}
                  </h3>
                  <p className="text-gray-500 mb-6">
                    {scanHistory.length === 0
                      ? 'Start protecting your data by scanning text for PII!'
                      : 'Try adjusting your filter or clear it to see all scans.'}
                  </p>
                  {scanHistory.length === 0 && (
                    <button
                      onClick={() => setActiveTab('scanner')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-green-500 hover:bg-green-600 text-white transition-colors"
                    >
                      Go to Scanner
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                <div className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-[#1a1a2e] border-b border-gray-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">
                            Timestamp
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">
                            Text Preview
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">
                            PII Found
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">
                            Confidence
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {filteredHistory.map((item) => (
                          <tr key={item.id} className="hover:bg-[#1a1a2e] transition-colors">
                            <td className="px-4 py-3 text-sm text-gray-300 whitespace-nowrap">
                              {new Date(item.timestamp).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-300 max-w-md truncate">
                              {item.textPreview}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {item.result.has_pii ? (
                                <div className="flex flex-wrap gap-1">
                                  {Array.from(new Set(item.result.findings.map(f => f.type))).map(type => (
                                    <span
                                      key={type}
                                      className="px-2 py-1 bg-amber-600 text-white rounded text-xs"
                                    >
                                      {type.toUpperCase()}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-green-400 text-xs">None</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <span className={`font-medium ${
                                item.result.confidence === 'high'
                                  ? 'text-green-400'
                                  : item.result.confidence === 'medium'
                                  ? 'text-amber-400'
                                  : 'text-red-400'
                              }`}>
                                {item.result.confidence.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* History Stats */}
            {scanHistory.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                  <div className="p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-white">{scanHistory.length}</div>
                      <div className="text-sm text-gray-400">Total Scans</div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                  <div className="p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-amber-400">
                        {scanHistory.filter(s => s.result.has_pii).length}
                      </div>
                      <div className="text-sm text-gray-400">With PII Detected</div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#16162a] border border-gray-700 rounded-lg shadow-sm">
                  <div className="p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-400">
                        {scanHistory.filter(s => !s.result.has_pii).length}
                      </div>
                      <div className="text-sm text-gray-400">Clean (No PII)</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
