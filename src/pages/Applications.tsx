"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Filter,
  Eye,
  RefreshCw,
  ArrowLeft,
  Building2,
  Shield,
  Clock,
  ChevronDown,
} from "lucide-react";

// =====================
// TYPES
// =====================
interface CSVData {
  application: string;
  sub_org: string;
  risk_level: string;
  time_complexity: string;
  time_quarter: string;
  pqc_ready: number;
  vulnerabilities: number;
  algorithms_used: string;
  last_scan: string;
}

interface SubOrg {
  name: string;
  total_apps: number;
  pqc_ready_percentage: number;
  high_risk_count: number;
  medium_risk_count: number;
  low_risk_count: number;
  pqc_status: string;
}

interface FilterOption {
  category: "risk" | "quarter";
  label: string;
  value: string;
}

// =====================
// CONSTANTS
// =====================
const DUMMY_DATA = {
  filterOptions: {
    risk: [
      { category: "risk" as const, label: "High Risk", value: "High" },
      { category: "risk" as const, label: "Medium Risk", value: "Medium" },
      { category: "risk" as const, label: "Low Risk", value: "Low" }
    ],
    timeComplexity: [
      { category: "timeComplexity" as const, label: "High Complexity", value: "High" },
      { category: "timeComplexity" as const, label: "Medium Complexity", value: "Medium" },
      { category: "timeComplexity" as const, label: "Low Complexity", value: "Low" }
    ],
    quarter: [
      { category: "quarter" as const, label: "Q1", value: "Q1" },
      { category: "quarter" as const, label: "Q2", value: "Q2" },
      { category: "quarter" as const, label: "Q3", value: "Q3" },
      { category: "quarter" as const, label: "Q4", value: "Q4" },
      { category: "quarter" as const, label: "Q5", value: "Q5" },
      { category: "quarter" as const, label: "Q6", value: "Q6" }
    ],
    valueBasedTags: [
      { tag: "Critical Bottleneck", description: "Extremely risky and time-consuming — demands urgent action, high resources, and top priority." },
      { tag: "High-Stakes Project", description: "Risky with moderate complexity — needs tight monitoring and structured mid-term effort." },
      { tag: "Quick Risk Fix", description: "High risk but fast to resolve — quick mitigation brings immediate value. High ROI potential." },
      { tag: "Complex Opportunity", description: "Manageable risk but time-intensive — plan carefully. Can offer value if handled systematically." },
      { tag: "Strategic Task", description: "Balanced on both axes — ideal for standard project planning. Moderate, reliable value." },
      { tag: "Low-Hanging Fruit", description: "Some risk but very quick to resolve — should be prioritized early for easy wins." },
      { tag: "Resource Drain", description: "Not risky, but consumes a lot of time — often low value unless required by policy or mandate." },
      { tag: "Routine Task", description: "Low risk, moderate effort — good for backlog or routine workload. Steady, lower-priority value." },
      { tag: "Trivial Fix", description: "Minimal risk and effort — best suited for automation, training, or quick efficiency wins." }
    ]
  }
};

// Value-Based Matrix
const VALUE_BASED_MATRIX: Record<string, Record<string, { tag: string; description: string }>> = {
  High: {
    High: DUMMY_DATA.filterOptions.valueBasedTags[0],
    Medium: DUMMY_DATA.filterOptions.valueBasedTags[1],
    Low: DUMMY_DATA.filterOptions.valueBasedTags[2],
  },
  Medium: {
    High: DUMMY_DATA.filterOptions.valueBasedTags[3],
    Medium: DUMMY_DATA.filterOptions.valueBasedTags[4],
    Low: DUMMY_DATA.filterOptions.valueBasedTags[5],
  },
  Low: {
    High: DUMMY_DATA.filterOptions.valueBasedTags[6],
    Medium: DUMMY_DATA.filterOptions.valueBasedTags[7],
    Low: DUMMY_DATA.filterOptions.valueBasedTags[8],
  },
};

function getValueBasedTag(risk: string, timeComplexity: string) {
  if (VALUE_BASED_MATRIX[risk] && VALUE_BASED_MATRIX[risk][timeComplexity]) {
    return VALUE_BASED_MATRIX[risk][timeComplexity].tag;
  }
  return "";
}

function isQuarterInRange(appQuarter: string, selectedQuarters: string[], fromMode: boolean) {
  // Use current_date from backend for accurate quarter/year calculation
  // appQuarter: e.g. "Q1 2025" or "Q1"
  // selectedQuarters: e.g. ["Q1"]
  // fromMode: range selection
  // Find the current_date from the backend (from the first application)
  // Use current_date from backend for accurate quarter/year calculation
  // Try to get current_date from the first application if available
  let currentDateStr = "2025-08-08"; // fallback
  if (typeof window !== "undefined") {
    // @ts-ignore
    if (window["__CURRENT_DATE__"]) {
      // @ts-ignore
      currentDateStr = window["__CURRENT_DATE__"];
    }
    // @ts-ignore
    if (window["__APP_DATA__"] && window["__APP_DATA__"].applications && window["__APP_DATA__"].applications.length > 0) {
      // @ts-ignore
      const firstApp = window["__APP_DATA__"].applications[0];
      if (firstApp.last_scan) currentDateStr = firstApp.last_scan;
      if (firstApp.current_date) currentDateStr = firstApp.current_date;
    }
  }
  // Parse currentDateStr (format: YYYY-MM-DD)
  let currentYear = 2025;
  let currentMonth = 7;
  if (currentDateStr) {
    const parts = currentDateStr.split("-");
    if (parts.length >= 2) {
      currentYear = parseInt(parts[0], 10);
      currentMonth = parseInt(parts[1], 10) - 1;
    }
  }
  // Map months to quarters
  const monthToQuarter = (month: number) => {
    if (month >= 0 && month <= 2) return "Q1";
    if (month >= 3 && month <= 5) return "Q2";
    if (month >= 6 && month <= 8) return "Q3";
    if (month >= 9 && month <= 11) return "Q4";
    return "Q1";
  };
  const currentQuarter = monthToQuarter(currentMonth);
  // Helper: parse "Qx YYYY" or "Qx"
  function parseQuarterYear(qstr: string) {
    const match = qstr.match(/(Q[1-6])\s*(\d{4})?/);
    if (!match) return { quarter: qstr, year: currentYear };
    return {
      quarter: match[1],
      year: match[2] ? parseInt(match[2], 10) : currentYear
    };
  }
  // Numeric index for quarter: (year * 4) + (quarterNumber - 1)
  function getQuarterIndex(q: string, year: number) {
    const qNum = parseInt(q.replace("Q", ""), 10);
    return (year * 4) + (qNum - 1);
  }
  const currentQuarterIdx = getQuarterIndex(currentQuarter, currentYear);
  if (fromMode) {
    // Range mode: treat as range from selectedQ to currentQuarter
    return selectedQuarters.some(selectedQ => {
      const selQ = parseQuarterYear(selectedQ);
      const appQ = parseQuarterYear(appQuarter);
      const selIdx = getQuarterIndex(selQ.quarter, selQ.year);
      const appIdx = getQuarterIndex(appQ.quarter, appQ.year);
      return appIdx >= selIdx && appIdx <= currentQuarterIdx;
    });
  } // REPLACE THE ENTIRE ELSE BLOCK with this logic:
else {
  // Multi-select mode: match quarters relative to current date
  return selectedQuarters.some(selectedQ => {
    const appQ = parseQuarterYear(appQuarter);
    const appIdx = getQuarterIndex(appQ.quarter, appQ.year);
    
    // For each selected quarter, find its next occurrence from current quarter
    const selectedQNum = parseInt(selectedQ.replace("Q", ""), 10);
    const currQNum = parseInt(currentQuarter.replace("Q", ""), 10);
    
    let targetYear = currentYear;
    let targetQNum = selectedQNum;
    
    // If selected quarter is before or equal to current quarter, 
    // it refers to next year's occurrence
    if (selectedQNum <= currQNum) {
      targetYear = currentYear + 1;
    }
    
    const targetIdx = getQuarterIndex(`Q${targetQNum}`, targetYear);
    return appIdx === targetIdx;
  });
}
}

function filterApplicationsByMultipleCategories(applications: CSVData[], {
  selectedRiskFilters,
  selectedTimeComplexityFilters,
  selectedQuarterFilters,
  quarterFromMode,
  selectedValueBasedFilters,
  searchTerm,
}) {
  return applications.filter(app => {
    // Risk Level
    const riskMatch = selectedRiskFilters.length === 0 || selectedRiskFilters.includes(app.risk_level);
    // Time Complexity
    const timeComplexityMatch = selectedTimeComplexityFilters.length === 0 || selectedTimeComplexityFilters.includes(app.time_complexity);
    // Quarter
    const appQuarter = app.time_quarter.split(" ")[0];
    const quarterMatch = selectedQuarterFilters.length === 0 || isQuarterInRange(appQuarter, selectedQuarterFilters, quarterFromMode);
    // Value-Based Tag
    const appTag = getValueBasedTag(app.risk_level, app.time_complexity);
    const valueTagMatch = selectedValueBasedFilters.length === 0 || selectedValueBasedFilters.includes(appTag);
    // Search
    const searchMatch = !searchTerm || (
      app.application.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.algorithms_used.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.sub_org.toLowerCase().includes(searchTerm.toLowerCase())
    );
    // AND across categories
    return riskMatch && timeComplexityMatch && quarterMatch && valueTagMatch && searchMatch;
  });
}

// =====================
// FETCH FUNCTION
// =====================
const generateSampleData = async (): Promise<{
  applications: CSVData[];
  subOrgs: SubOrg[];
}> => {
  try {
    const response = await fetch("https://backend-ed29.onrender.com/api/apps");
    const rawData = await response.json();

    const applications: CSVData[] = [];
    const subOrgMap: Record<
      string,
      { total: number; high: number; medium: number; low: number; pqcSum: number }
    > = {};

    rawData.forEach((item: any) => {
      const subOrg = item["Sub Org"];
      const risk = item.risk_level;
      const pqc = item.pqc_ready;

      applications.push({
        application: item.application,
        sub_org: subOrg,
        risk_level: risk,
        time_complexity: item.time_complexity,
        time_quarter: item.status,
        pqc_ready: pqc,
        vulnerabilities: item.vulnerabilities,
        algorithms_used: Array.isArray(item.algorithms_used)
          ? item.algorithms_used.join(", ")
          : item.algorithms_used,
        last_scan: item.current_date?.replace(/\//g, "-") || "2025-08-05",
      });

      if (!subOrgMap[subOrg]) {
        subOrgMap[subOrg] = { total: 0, high: 0, medium: 0, low: 0, pqcSum: 0 };
      }

      subOrgMap[subOrg].total += 1;
      subOrgMap[subOrg].pqcSum += pqc;
      if (risk === "High") subOrgMap[subOrg].high += 1;
      else if (risk === "Medium") subOrgMap[subOrg].medium += 1;
      else subOrgMap[subOrg].low += 1;
    });

    const subOrgs: SubOrg[] = Object.entries(subOrgMap).map(([name, stats]) => ({
      name,
      total_apps: stats.total,
      pqc_ready_percentage: Math.floor(stats.pqcSum / stats.total),
      high_risk_count: stats.high,
      medium_risk_count: stats.medium,
      low_risk_count: stats.low,
      pqc_status: stats.high > 3 ? "Critical" : stats.medium > 5 ? "Warning" : "Good",
    }));

    return { applications, subOrgs };
  } catch (error) {
    console.error("Failed to fetch or transform data:", error);
    throw error;
  }
};

// =====================
// MOCK CHART FUNCTION
// =====================
const generateTimelineChart = (apps: CSVData[]) => {
  return {
    title: "Timeline Chart",
    data: apps.map((app) => ({
      name: app.application,
      quarter: app.time_quarter,
      risk: app.risk_level,
    })),
  };
};



// =====================================================
// MAIN COMPONENT - FUNCTIONAL CODE ONLY
// =====================================================
export default function PQCDashboard() {
  const [data, setData] = useState<{ applications: CSVData[], subOrgs: SubOrg[] }>({ applications: [], subOrgs: [] });
  const [currentView, setCurrentView] = useState<'suborgs' | 'allapps' | 'suborgapps'>('suborgs');
  const [selectedSubOrg, setSelectedSubOrg] = useState<string>('');
  const [filteredApplications, setFilteredApplications] = useState<CSVData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRiskFilters, setSelectedRiskFilters] = useState<string[]>([]);
  const [selectedTimeComplexityFilters, setSelectedTimeComplexityFilters] = useState<string[]>([]);
  const [selectedQuarterFilters, setSelectedQuarterFilters] = useState<string[]>([]);
  const [quarterFromMode, setQuarterFromMode] = useState(false);
  const [selectedValueBasedFilters, setSelectedValueBasedFilters] = useState<string[]>([]);
  const [isRiskDropdownOpen, setIsRiskDropdownOpen] = useState(false);
  const [isTimeComplexityDropdownOpen, setIsTimeComplexityDropdownOpen] = useState(false);
  const [isQuarterDropdownOpen, setIsQuarterDropdownOpen] = useState(false);
  const [isValueBasedDropdownOpen, setIsValueBasedDropdownOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

const handleRefresh = async () => {
  try {
    setIsRefreshing(true); // Use this instead of setLoading for refresh
    setError(null);
    const { applications, subOrgs } = await generateSampleData();
    setData({ applications, subOrgs });
  } catch (err: any) {
    setError("Failed to load data.");
    console.error(err);
  } finally {
    setIsRefreshing(false);
  }
};

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { applications, subOrgs } = await generateSampleData();
        setData({ applications, subOrgs });
        setError(null);
      } catch (err) {
        setError("Failed to fetch data.");
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    let filtered = data.applications;
    // Filter by sub-org if in sub-org view
    if (currentView === 'suborgapps' && selectedSubOrg) {
      filtered = filtered.filter(app => app.sub_org === selectedSubOrg);
    }
    filtered = filterApplicationsByMultipleCategories(filtered, {
      selectedRiskFilters,
      selectedTimeComplexityFilters,
      selectedQuarterFilters,
      quarterFromMode,
      selectedValueBasedFilters,
      searchTerm,
    });
    setFilteredApplications(filtered);
  }, [data.applications, currentView, selectedSubOrg, searchTerm, selectedRiskFilters, selectedTimeComplexityFilters, selectedQuarterFilters, quarterFromMode, selectedValueBasedFilters]);

  const handleSubOrgClick = (subOrgName: string) => {
    setSelectedSubOrg(subOrgName);
    setCurrentView('suborgapps');
    resetFilters();
  };

  const handleBackToSubOrgs = () => {
    setCurrentView('suborgs');
    setSelectedSubOrg('');
    resetFilters();
  };

  const handleViewSwitch = (view: 'suborgs' | 'allapps') => {
    setCurrentView(view);
    setSelectedSubOrg('');
    resetFilters();
  };

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedRiskFilters([]);
    setSelectedTimeComplexityFilters([]);
    setSelectedQuarterFilters([]);
    setQuarterFromMode(false);
    setSelectedValueBasedFilters([]);
    setIsRiskDropdownOpen(false);
    setIsTimeComplexityDropdownOpen(false);
    setIsQuarterDropdownOpen(false);
    setIsValueBasedDropdownOpen(false);
  };

  // Toggle functions for each filter
  const toggleRiskFilter = (risk: string) => {
    setSelectedRiskFilters(prev => prev.includes(risk) ? prev.filter(r => r !== risk) : [...prev, risk]);
  };
  const toggleTimeComplexityFilter = (complexity: string) => {
    setSelectedTimeComplexityFilters(prev => prev.includes(complexity) ? prev.filter(c => c !== complexity) : [...prev, complexity]);
  };
  const toggleQuarterFilter = (quarter: string) => {
    if (quarterFromMode) {
      setSelectedQuarterFilters([quarter]);
    } else {
      setSelectedQuarterFilters(prev => prev.includes(quarter) ? prev.filter(q => q !== quarter) : [...prev, quarter]);
    }
  };
  const toggleValueBasedFilter = (tag: string) => {
    setSelectedValueBasedFilters(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const getRiskBadgeVariant = (risk: string) => {
    switch (risk) {
      case "Low": return "default";
      case "Medium": return "secondary";
      case "High": return "destructive";
      default: return "outline";
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "Low": return "text-green-600";
      case "Medium": return "text-yellow-600";
      case "High": return "text-red-600";
      default: return "text-gray-500";
    }
  };

  const getProgressBarColor = (percentage: number) => {
    if (percentage >= 80) return "bg-green-600";
    if (percentage >= 60) return "bg-yellow-600";
    return "bg-red-600";
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "Good": return "default";
      case "Warning": return "secondary";
      case "Critical": return "destructive";
      default: return "outline";
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-background p-6 flex items-center justify-center">
      <div className="text-center">
        <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
        <p className="text-lg">Loading...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-background p-6 flex items-center justify-center">
      <div className="text-center">
        <p className="text-lg text-red-500 mb-4">{error}</p>
        // Around line 300 - ADD onClick handler:
<Button variant="outline" className="gap-2" onClick={handleRefresh}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    </div>
  );

  const renderSubOrgsView = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-bold text-foreground">Sub-Organizations</h2>
          <p className="text-lg text-muted-foreground">
            Overview of post-quantum cryptography readiness across all departments
          </p>
        </div>
        <Button 
  variant="outline" 
  className="gap-2"
  onClick={handleRefresh}
  disabled={isRefreshing}
>
  <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
  Refresh Data
</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.subOrgs.map((subOrg, index) => (
          <Card 
            key={index} 
            className="hover:shadow-lg transition-all cursor-pointer transform hover:scale-105"
            onClick={() => handleSubOrgClick(subOrg.name)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  <CardTitle className="text-xl font-semibold text-foreground">
                    {subOrg.name}
                  </CardTitle>
                </div>
                <Badge variant={getStatusBadgeVariant(subOrg.pqc_status)}>
                  {subOrg.pqc_status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-base font-medium text-foreground">Applications</span>
                <span className="text-base text-muted-foreground">{subOrg.total_apps}</span>
              </div>
              
              {/* Risk Level Breakdown */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-base font-medium text-foreground">High Risk</span>
                  <span className={`text-base font-semibold ${getRiskColor("High")}`}>
                    {subOrg.high_risk_count}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-base font-medium text-foreground">Medium Risk</span>
                  <span className={`text-base font-semibold ${getRiskColor("Medium")}`}>
                    {subOrg.medium_risk_count}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-base font-medium text-foreground">Low Risk</span>
                  <span className={`text-base font-semibold ${getRiskColor("Low")}`}>
                    {subOrg.low_risk_count}
                  </span>
                </div>
              </div>

              {/* PQC Readiness with Red PQC Line */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-base font-medium text-foreground">PQC Readiness</span>
                  <span className="text-base text-muted-foreground">{subOrg.pqc_ready_percentage}%</span>
                </div>
                <div className="relative w-full bg-muted rounded-full h-3">
                  <div 
                    className={`h-3 rounded-full transition-all duration-300 ${getProgressBarColor(subOrg.pqc_ready_percentage)}`}
                    style={{ width: `${subOrg.pqc_ready_percentage}%` }}
                  />
                </div>
              </div>

              <Button variant="outline" size="sm" className="w-full gap-2">
                <Eye className="h-4 w-4" />
                View Details
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderFilters = () => (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Search */}
          <div className="relative mb-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search applications, algorithms, or sub-organizations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              aria-label="Search applications"
            />
          </div>
          {/* Filter Row */}
          <div className="flex flex-row gap-4">
            {/* Risk Level Dropdown */}
            <div className="relative">
              <Button variant="outline" className="gap-2" onClick={() => setIsRiskDropdownOpen(v => !v)} aria-label="Risk Level Filter">
                <Shield className="h-4 w-4 text-red-600" />
                Risk Level
                <ChevronDown className={`h-4 w-4 transition-transform ${isRiskDropdownOpen ? 'rotate-180' : ''}`} />
              </Button>
              {isRiskDropdownOpen && (
                <div className="absolute z-50 mt-2 left-0 w-48 bg-background border rounded-md shadow-lg">
                  <div className="p-2">
                    {DUMMY_DATA.filterOptions.risk.map(opt => (
                      <div key={opt.value} className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-muted/50 ${selectedRiskFilters.includes(opt.value) ? 'bg-primary/10' : ''}`}
                        onClick={() => toggleRiskFilter(opt.value)}
                        tabIndex={0}
                        role="checkbox"
                        aria-checked={selectedRiskFilters.includes(opt.value)}
                      >
                        <div className={`w-3 h-3 rounded border ${selectedRiskFilters.includes(opt.value) ? 'bg-red-600 border-red-600' : 'border-muted-foreground'}`} />
                        <span className="text-sm">{opt.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Time Complexity Dropdown */}
            <div className="relative">
              <Button variant="outline" className="gap-2" onClick={() => setIsTimeComplexityDropdownOpen(v => !v)} aria-label="Time Complexity Filter">
                <Clock className="h-4 w-4 text-yellow-600" />
                Time Complexity
                <ChevronDown className={`h-4 w-4 transition-transform ${isTimeComplexityDropdownOpen ? 'rotate-180' : ''}`} />
              </Button>
              {isTimeComplexityDropdownOpen && (
                <div className="absolute z-50 mt-2 left-0 w-56 bg-background border rounded-md shadow-lg">
                  <div className="p-2">
                    {DUMMY_DATA.filterOptions.timeComplexity.map(opt => (
                      <div key={opt.value} className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-muted/50 ${selectedTimeComplexityFilters.includes(opt.value) ? 'bg-primary/10' : ''}`}
                        onClick={() => toggleTimeComplexityFilter(opt.value)}
                        tabIndex={0}
                        role="checkbox"
                        aria-checked={selectedTimeComplexityFilters.includes(opt.value)}
                      >
                        <div className={`w-3 h-3 rounded border ${selectedTimeComplexityFilters.includes(opt.value) ? 'bg-yellow-600 border-yellow-600' : 'border-muted-foreground'}`} />
                        <span className="text-sm">{opt.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Quarter Dropdown */}
            <div className="relative">
              <Button variant="outline" className="gap-2" onClick={() => setIsQuarterDropdownOpen(v => !v)} aria-label="Quarter Filter">
                <Filter className="h-4 w-4 text-blue-600" />
                Quarter
                <ChevronDown className={`h-4 w-4 transition-transform ${isQuarterDropdownOpen ? 'rotate-180' : ''}`} />
              </Button>
              {isQuarterDropdownOpen && (
                <div className="absolute z-50 mt-2 left-0 w-56 bg-background border rounded-md shadow-lg">
                  <div className="p-2">
                    <div className="flex items-center gap-2 mb-2">
                      <input type="checkbox" checked={quarterFromMode} onChange={e => { setQuarterFromMode(e.target.checked); setSelectedQuarterFilters([]); }} id="quarter-from-mode" />
                      <label htmlFor="quarter-from-mode" className="text-xs">From Quarter Mode</label>
                    </div>
                    {DUMMY_DATA.filterOptions.quarter.map(opt => (
                      <div key={opt.value} className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-muted/50 ${selectedQuarterFilters.includes(opt.value) ? 'bg-primary/10' : ''}`}
                        onClick={() => toggleQuarterFilter(opt.value)}
                        tabIndex={0}
                        role="checkbox"
                        aria-checked={selectedQuarterFilters.includes(opt.value)}
                      >
                        <div className={`w-3 h-3 rounded border ${selectedQuarterFilters.includes(opt.value) ? 'bg-blue-600 border-blue-600' : 'border-muted-foreground'}`} />
                        <span className="text-sm">{opt.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Value-Based Tags Dropdown */}
            <div className="relative">
              <Button variant="outline" className="gap-2" onClick={() => setIsValueBasedDropdownOpen(v => !v)} aria-label="Value-Based Tag Filter">
                <Badge className="bg-purple-600 text-white">Tags</Badge>
                Value-Based
                <ChevronDown className={`h-4 w-4 transition-transform ${isValueBasedDropdownOpen ? 'rotate-180' : ''}`} />
              </Button>
              {isValueBasedDropdownOpen && (
                <div className="absolute z-50 mt-2 left-0 w-72 bg-background border rounded-md shadow-lg">
                  <div className="p-2">
                    {DUMMY_DATA.filterOptions.valueBasedTags.map(opt => (
                      <div key={opt.tag} className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-muted/50 ${selectedValueBasedFilters.includes(opt.tag) ? 'bg-primary/10' : ''}`}
                        onClick={() => toggleValueBasedFilter(opt.tag)}
                        tabIndex={0}
                        role="checkbox"
                        aria-checked={selectedValueBasedFilters.includes(opt.tag)}
                      >
                        <div className={`w-3 h-3 rounded border ${selectedValueBasedFilters.includes(opt.tag) ? 'bg-purple-600 border-purple-600' : 'border-muted-foreground'}`} />
                        <span className="text-sm font-semibold">{opt.tag}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* Selected Filters Display */}
          <div className="flex flex-wrap gap-2 mt-4">
            {/* Risk Badges */}
            {selectedRiskFilters.map((risk, idx) => (
              <Badge key={"risk-"+risk} variant="destructive" className="gap-1 cursor-pointer" onClick={() => toggleRiskFilter(risk)}>{risk} <span className="text-xs">×</span></Badge>
            ))}
            {/* Time Complexity Badges */}
            {selectedTimeComplexityFilters.map((tc, idx) => (
              <Badge key={"tc-"+tc} variant="secondary" className="gap-1 cursor-pointer" onClick={() => toggleTimeComplexityFilter(tc)}>{tc} <span className="text-xs">×</span></Badge>
            ))}
            {/* Quarter Badges */}
            {selectedQuarterFilters.map((q, idx) => (
              <Badge key={"q-"+q} variant="outline" className="gap-1 cursor-pointer" onClick={() => toggleQuarterFilter(q)}>{quarterFromMode ? `From ${q}` : q} <span className="text-xs">×</span></Badge>
            ))}
            {/* Value-Based Tag Badges */}
            {selectedValueBasedFilters.map((tag, idx) => (
              <Badge key={"tag-"+tag} className="bg-purple-600 text-white gap-1 cursor-pointer" onClick={() => toggleValueBasedFilter(tag)}>{tag} <span className="text-xs">×</span></Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderApplicationsTable = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {currentView === 'suborgapps' && (
            <Button variant="outline" onClick={handleBackToSubOrgs} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          )}
          <div>
            <h2 className="text-3xl font-bold text-foreground">
              {currentView === 'suborgapps' ? `${selectedSubOrg} - Applications` : 'All Applications'}
            </h2>
            <p className="text-muted-foreground">
              {currentView === 'suborgapps' 
                ? `Applications in ${selectedSubOrg}`
                : 'All applications across the organization'
              }
            </p>
          </div>
        </div>
        <Button
  onClick={handleRefresh}
  variant="outline"
  disabled={isRefreshing}
  className="gap-2"
>
  <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
  {isRefreshing ? "Refreshing..." : "Refresh Data"}
</Button>

      </div>

      {renderFilters()}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b">
                <tr className="bg-muted/50">
                  <th className="text-left p-4 font-medium">Application</th>
                  {currentView === 'allapps' && <th className="text-left p-4 font-medium">Sub-Organization</th>}
                  <th className="text-left p-4 font-medium">Risk Level</th>
                  <th className="text-left p-4 font-medium">Time Complexity</th>
                  <th className="text-left p-4 font-medium">Time</th>
                  <th className="text-left p-4 font-medium">PQC Ready</th>
                  <th className="text-left p-4 font-medium">Vulnerabilities</th>
                  <th className="text-left p-4 font-medium">Algorithms</th>
                  <th className="text-left p-4 font-medium">Last Scan</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app, index) => (
                  <tr key={index} className="border-b hover:bg-muted/25 transition-colors">
                    <td className="p-4 font-medium">{app.application}</td>
                    {currentView === 'allapps' && (
                      <td className="p-4 text-sm text-muted-foreground">{app.sub_org}</td>
                    )}
                    <td className="p-4">
                      <Badge variant={getRiskBadgeVariant(app.risk_level)}>
                        {app.risk_level}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <Badge variant="outline">{app.time_complexity}</Badge>
                    </td>
                    <td className="p-4">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {app.time_quarter}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-muted rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${getProgressBarColor(app.pqc_ready)}`}
                            style={{ width: `${app.pqc_ready}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground">{app.pqc_ready}%</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`font-semibold ${
                        app.vulnerabilities > 20 ? 'text-red-600' :
                        app.vulnerabilities > 10 ? 'text-yellow-600' : 'text-green-600'
                      }`}>
                        {app.vulnerabilities}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground max-w-xs truncate">
                      {app.algorithms_used}
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">{app.last_scan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {filteredApplications.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Filter className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No applications found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or filters
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Applications</h1>
            <p className="text-muted-foreground mt-2">
              Monitor and manage cryptographic readiness across your organization
            </p>
          </div>
        </div>

        {/* View Switch - Only show when not in sub-org apps view */}
        {currentView !== 'suborgapps' && (
          <div className="flex gap-2">
            <Button
              variant={currentView === 'suborgs' ? "default" : "outline"}
              onClick={() => handleViewSwitch('suborgs')}
              className="gap-2"
            >
              <Building2 className="h-4 w-4" />
              Sub-Organizations
            </Button>
            <Button
              variant={currentView === 'allapps' ? "default" : "outline"}
              onClick={() => handleViewSwitch('allapps')}
              className="gap-2"
            >
              <Shield className="h-4 w-4" />
              All Applications
            </Button>
          </div>
        )}

        {/* Content */}
        <div className="transition-all duration-300 ease-in-out">
          {currentView === 'suborgs' && renderSubOrgsView()}
          {(currentView === 'allapps' || currentView === 'suborgapps') && renderApplicationsTable()}
        </div>
      </div>
    </div>
  );
}