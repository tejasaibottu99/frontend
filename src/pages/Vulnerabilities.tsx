import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Shield, CheckCircle, Loader2, RefreshCw, Database } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function QuantumSecurityDashboard() {
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hoveredRow, setHoveredRow] = useState(null);
  const [lastFetch, setLastFetch] = useState(null);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);


  // Transform API data to unified format
  const transformApiDataToUnifiedFormat = (apiData) => {
    return apiData.map((item, index) => {
      // Extract numeric strength value from strings like "2048-bit", "256-bit", etc.
      const strengthMatch = item.Strength?.match(/(\d+)/);
      const strength = strengthMatch ? parseInt(strengthMatch[1]) : 0;

      // Determine NIST status based on algorithm
      let nistStatus = item["NIST Status"] ? "Standardized" : "Draft";
      if (item.Algorithm === 'SHA-1' || item.Algorithm === 'SSL' || item.Algorithm.includes('MD5')) {
        nistStatus = 'Deprecated';
      }

      // Determine severity based on quantum vulnerability and algorithm type
      let severity = 'Medium';
      if (item.PQC) {
        severity = 'Low';
      } else if (nistStatus === 'Deprecated' || item.Algorithm === 'SHA-1' || item.Algorithm === 'SSL') {
        severity = 'Critical';
      } else if (item.Type === 'Asymmetric' || item.Algorithm.includes('RSA') || item.Algorithm.includes('ECC')) {
        severity = 'High';
      } else if (item.Type === 'Hash Function' && !item.Algorithm.includes('SHA-3')) {
        severity = 'Medium';
      }

      // Determine status based on PQC and current state
      let status = 'Open';
      if (item.PQC) {
        const pqcStatuses = ['Implemented', 'In Progress', 'Planning'];
        status = pqcStatuses[Math.floor(Math.random() * pqcStatuses.length)];
      } else if (nistStatus === 'Deprecated') {
        status = 'Open';
      } else {
        const regularStatuses = ['Open', 'In Progress', 'Planning', 'Monitoring'];
        status = regularStatuses[Math.floor(Math.random() * regularStatuses.length)];
      }

      // Generate affected systems based on algorithm type
      let affectedSystems = ['General Systems'];
      if (item.Type === 'Protocol') {
        affectedSystems = ['Web Servers', 'API Gateway', 'Load Balancers'];
      } else if (item.Type === 'Asymmetric') {
        affectedSystems = ['PKI Infrastructure', 'Certificate Authority', 'Key Management'];
      } else if (item.Type === 'Hash Function') {
        affectedSystems = ['Database', 'Blockchain', 'Digital Signatures'];
      } else if (item.Type === 'Digital Signature') {
        affectedSystems = ['Code Signing', 'Document Authentication', 'Email Security'];
      } else if (item.Type === 'Key Exchange') {
        affectedSystems = ['VPN', 'TLS Connections', 'Secure Channels'];
      }

      return {
        id: index + 1,
        name: item.Algorithm,
        type: item.Type,
        strength: strength,
        nistStatus: nistStatus,
        isPqc: item.PQC || false,
        usage: item.Usage || 0,
        implementationComplexity: item["Implementation Complexity"] || "Medium",
        description: item.Description || `${item.Algorithm} implementation`,
        quantumVulnerability: item["Quantum Vulnerability"] || (item.PQC ? "Quantum-resistant" : "Vulnerable to quantum attacks"),
        recommendedReplacement: item["Recommended Replacement"] || (item.PQC ? "N/A" : "Upgrade to PQC alternative"),
        performanceImpact: item.PQC ? Math.random() * 0.15 + 0.05 : Math.random() * 0.08 + 0.01,
        adoptionRate: item.PQC ? Math.random() * 0.7 + 0.2 : Math.random() * 0.4,
        // Vulnerability card data
        title: `${item.Algorithm} ${item.Type}`,
        severity: severity,
        affectedSystems: affectedSystems,
        status: status,
        discoveredDate: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      };
    });
  };

  const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border rounded p-2 shadow text-sm">
        <p className="font-medium">{payload[0].payload.name}</p>
        <p className="text-muted-foreground">Usage: {payload[0].value}</p>
      </div>
    );
  }

  return null;
};


  // Fetch data from your backend API
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching data from backend API...');
      const response = await fetch("https://backend-ed29.onrender.com/api/apps2", {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const apiData = await response.json();
      console.log('Received data from API:', apiData);
      
      if (!Array.isArray(apiData)) {
        throw new Error('API response is not an array');
      }
      
      if (apiData.length === 0) {
        console.warn('API returned empty array');
      }
      
      setRawData(apiData);
      setLastFetch(new Date().toLocaleString());
      
    } catch (err) {
      console.error('Error fetching data from API:', err);
      setError(`Failed to fetch from backend: ${err.message}`);
      
      // Optional: Set empty array or fallback data on error
      setRawData([]);
    } finally {
      setLoading(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchData();
  }, []);

  // Transform raw API data to unified format
  const unifiedData = useMemo(() => {
    if (!rawData || rawData.length === 0) return [];
    console.log('Transforming API data:', rawData);
    return transformApiDataToUnifiedFormat(rawData);
  }, [rawData]);

  // Generate vulnerabilities from the unified data
  const vulnerabilities = useMemo(() => {
    return unifiedData.map(item => ({
      id: item.id,
      title: item.title,
      severity: item.severity,
      description: item.description,
      affectedSystems: item.affectedSystems,
      status: item.status,
      discoveredDate: item.discoveredDate
    }));
  }, [unifiedData]);

  // Use the same data for algorithms table and charts
  const algorithmsData = useMemo(() => {
    return unifiedData.map(item => ({
      id: item.id,
      name: item.name,
      type: item.type,
      strength: item.strength,
      nistStatus: item.nistStatus,
      isPqc: item.isPqc,
      usage: item.usage,
      implementationComplexity: item.implementationComplexity,
      description: item.description,
      quantumVulnerability: item.quantumVulnerability,
      recommendedReplacement: item.recommendedReplacement,
      performanceImpact: item.performanceImpact,
      adoptionRate: item.adoptionRate
    }));
  }, [unifiedData]);

  // Calculate metrics from real data
  const severityCounts = useMemo(() => ({
    Critical: vulnerabilities.filter(v => v.severity === "Critical").length,
    High: vulnerabilities.filter(v => v.severity === "High").length,
    Medium: vulnerabilities.filter(v => v.severity === "Medium").length,
    Low: vulnerabilities.filter(v => v.severity === "Low").length,
  }), [vulnerabilities]);

  const pqcStats = useMemo(() => {
    const total = algorithmsData.length;
    const pqcCount = algorithmsData.filter(a => a.isPqc).length;
    const legacyCount = total - pqcCount;
    return {
      total,
      pqc: pqcCount,
      legacy: legacyCount,
      pqcPercentage: total > 0 ? ((pqcCount / total) * 100).toFixed(1) : 0
    };
  }, [algorithmsData]);

  const typeDistribution = useMemo(() => {
    const types = algorithmsData.reduce((acc, alg) => {
      acc[alg.type] = (acc[alg.type] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(types).map(([type, count]) => ({ type, count }));
  }, [algorithmsData]);

  const LoadingSpinner = () => (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <span className="ml-2 text-muted-foreground text-sm sm:text-base">Fetching data from backend API...</span>
    </div>
  );

  const ErrorDisplay = () => (
    <div className="flex flex-col items-center justify-center py-8 space-y-4">
      <AlertTriangle className="h-12 w-12 text-destructive" />
      <div className="text-center max-w-full px-4">
        <h3 className="text-lg font-semibold text-destructive">Backend Connection Error</h3>
        <p className="text-muted-foreground max-w-md break-words">{error}</p>
        <p className="text-sm text-muted-foreground mt-2 break-all">
          Make sure your backend API is running at http://localhost:8000/api/apps2
        </p>
        <button
          onClick={fetchData}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors mx-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>
      </div>
    </div>
  );

  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-8 space-y-4">
      <Database className="h-12 w-12 text-muted-foreground" />
      <div className="text-center">
        <h3 className="text-lg font-semibold">No Data Available</h3>
        <p className="text-muted-foreground">No algorithms found in the backend database</p>
        <button
          onClick={fetchData}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors mx-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Data
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen w-full overflow-hidden">
        <div className="space-y-8 p-4 sm:p-6 max-w-full">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Quantum Security Dashboard</h2>
              <p className="text-muted-foreground text-sm sm:text-base">Connecting to backend API...</p>
            </div>
            <LoadingSpinner />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen w-full overflow-hidden">
        <div className="space-y-8 p-4 sm:p-6 max-w-full">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Quantum Security Dashboard</h2>
              <p className="text-muted-foreground text-sm sm:text-base">Failed to connect to backend</p>
            </div>
            <ErrorDisplay />
          </div>
        </div>
      </div>
    );
  }

  if (algorithmsData.length === 0) {
    return (
      <div className="min-h-screen w-full overflow-hidden">
        <div className="space-y-8 p-4 sm:p-6 max-w-full">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Quantum Security Dashboard</h2>
              <p className="text-muted-foreground text-sm sm:text-base">Connected to backend but no data found</p>
            </div>
            <EmptyState />
          </div>
        </div>
      </div>
    );
  }

  const COLORS = ['#2563eb', '#dc2626', '#ea580c', '#16a34a', '#7c3aed', '#0891b2'];

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 shrink-0 text-sm sm:text-base"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
            <span className="sm:hidden">Refresh</span>
          </button>
        </div>


        {/* Vulnerability Summary Cards - Unified Primary Border, Centered Content */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <AlertTriangle className="h-5 w-5 text-destructive mb-2" />
              <p className="text-xs sm:text-sm text-muted-foreground">Critical</p>
              <p className="text-xl sm:text-2xl font-bold text-destructive">{severityCounts.Critical}</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <AlertTriangle className="h-5 w-5 text-orange-500 mb-2" />
              <p className="text-xs sm:text-sm text-muted-foreground">High</p>
              <p className="text-xl sm:text-2xl font-bold text-orange-500">{severityCounts.High}</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Shield className="h-5 w-5 text-primary mb-2" />
              <p className="text-xs sm:text-sm text-muted-foreground">Medium</p>
              <p className="text-xl sm:text-2xl font-bold text-primary">{severityCounts.Medium}</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <CheckCircle className="h-5 w-5 text-green-500 mb-2" />
              <p className="text-xs sm:text-sm text-muted-foreground">Low</p>
              <p className="text-xl sm:text-2xl font-bold text-green-500">{severityCounts.Low}</p>
            </CardContent>
          </Card>
        </div>

        {/* PQC Overview Cards - Unified Primary Border, Centered Content */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <p className="text-xs sm:text-sm text-muted-foreground">Total Algorithms</p>
              <p className="text-xl sm:text-2xl font-bold text-primary">{pqcStats.total}</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <p className="text-xs sm:text-sm text-muted-foreground">Post-Quantum Ready</p>
              <p className="text-xl sm:text-2xl font-bold text-green-600">{pqcStats.pqc}</p>
              <p className="text-xs text-muted-foreground">{pqcStats.pqcPercentage}% of total</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-transparent shadow-none hover:shadow-lg transition-all duration-300">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <p className="text-xs sm:text-sm text-muted-foreground">Legacy Algorithms</p>
              <p className="text-xl sm:text-2xl font-bold text-orange-600">{pqcStats.legacy}</p>
              <p className="text-xs text-muted-foreground">{(100 - Number(pqcStats.pqcPercentage)).toFixed(1)}% of total</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
          <Card className="w-full">
            <CardHeader className="p-4 sm:p-6">
              <CardTitle className="text-lg sm:text-xl">Algorithm Type Distribution</CardTitle>
              <CardDescription className="text-sm">Distribution of algorithm types from backend</CardDescription>
            </CardHeader>
            <CardContent className="p-2 sm:p-4">
              <div className="w-full h-[250px] sm:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ type, percent }) => `${type} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={window.innerWidth < 640 ? 60 : 80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {typeDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="w-full border-primary/20 hover:shadow-lg transition-all duration-300">
            <CardHeader className="p-4 sm:p-6">
              <CardTitle className="text-lg sm:text-xl">Algorithm Usage</CardTitle>
              <CardDescription className="text-sm">Usage instances from backend data</CardDescription>
            </CardHeader>
            <CardContent className="p-2 sm:p-4">
              <div className="w-full h-[250px] sm:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={algorithmsData} margin={{ bottom: 60, left: 10, right: 10, top: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      fontSize={10}
                      interval={0}
                    />
                    <YAxis fontSize={10} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "transparent" }} />

                    <Bar dataKey="usage" radius={[4, 4, 0, 0]}>
  {algorithmsData.map((entry, index) => {
    const isHovered = hoveredBar === index;
    const fillColor = isHovered ? "#1e40af" : "#2563eb"; // Hover vs normal blue

    return (
      <Cell
        key={`cell-${index}`}
        fill={fillColor}
        onMouseEnter={() => setHoveredBar(index)}
        onMouseLeave={() => setHoveredBar(null)}
        style={{
          transform: isHovered ? "scaleY(1.1)" : "scaleY(1)",
          transformOrigin: "bottom",
          transition: "transform 0.2s ease-in-out",
        }}
      />
    );
  })}
</Bar>

                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>


   <div className="w-full overflow-x-auto">
<Card className="w-full">
  <CardHeader className="p-4 sm:p-6">
   <CardTitle className="text-lg sm:text-xl">Live Cryptographic Algorithms Data</CardTitle>
   <CardDescription className="text-sm">
     Real-time data from backend API with {algorithmsData.length} algorithms
   </CardDescription>
  </CardHeader>

  <CardContent className="p-2 sm:p-4">
    <div className="overflow-x-auto w-full">
     <table className="min-w-full table-auto text-xs sm:text-sm">
      <thead>
        <tr className="border-b border-border">
         <th className="text-left p-2 sm:p-3 font-medium">Algorithm</th>
         <th className="text-left p-2 sm:p-3 font-medium">Type</th>
         <th className="text-left p-2 sm:p-3 font-medium">Strength</th>
         <th className="text-left p-2 sm:p-3 font-medium hidden md:table-cell">NIST Status</th>
         <th className="text-left p-2 sm:p-3 font-medium hidden lg:table-cell">PQC</th>
         <th className="text-left p-2 sm:p-3 font-medium hidden sm:table-cell">Usage</th>
         <th className="text-left p-2 sm:p-3 font-medium hidden xl:table-cell">Implementation</th>
         <th className="text-left p-2 sm:p-3 font-medium hidden sm:table-cell">Description</th>
         <th className="text-left p-2 sm:p-3 font-medium">Quantum Risk</th>
         <th className="text-left p-2 sm:p-3 font-medium hidden xl:table-cell">Recommendation</th>
        </tr>
      </thead>
      <tbody>
        {algorithmsData.map((alg) => (
         <tr
           key={alg.id}
           className={`border-b border-border/50 hover:bg-muted/30 transition-all duration-200 ${hoveredRow === alg.id ? 'shadow-md' : ''}`}
           onMouseEnter={() => setHoveredRow(alg.id)}
           onMouseLeave={() => setHoveredRow(null)}
         >
           <td className="p-2 sm:p-3 font-medium text-primary break-all max-w-[100px]">{alg.name}</td>
           <td className="p-2 sm:p-3 hidden sm:table-cell">
            <Badge variant="outline" className="text-xs">{alg.type}</Badge>
           </td>
           <td className="p-2 sm:p-3 hidden md:table-cell">{alg.strength ? `${alg.strength}-bit` : 'N/A'}</td>
           <td className="p-2 sm:p-3">
            <Badge
              variant={
               alg.nistStatus === 'Standardized' ? 'default' :
               alg.nistStatus === 'Deprecated' ? 'destructive' : 'secondary'
              }
              className="text-xs"
            >
              {alg.nistStatus}
            </Badge>
           </td>
           <td className="p-2 sm:p-3 hidden lg:table-cell">
            {alg.isPqc ? (
              <div className="flex items-center gap-1">
               <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
               <span className="text-green-600 text-xs">Yes</span>
              </div>
            ) : (
              <div className="flex items-center gap-1">
               <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-destructive" />
               <span className="text-destructive text-xs">No</span>
              </div>
            )}
           </td>
           <td className="p-2 sm:p-3 hidden sm:table-cell">
            <div className="flex flex-col">
              <span className="font-medium text-xs sm:text-sm">{alg.usage}</span>
              <span className="text-xs text-muted-foreground">instances</span>
            </div>
           </td>
           <td className="p-2 sm:p-3 hidden xl:table-cell">
            <Badge
              variant={
               alg.implementationComplexity === 'Low' ? 'default' :
               alg.implementationComplexity === 'Medium' ? 'secondary' : 'destructive'
              }
              className="text-xs"
            >
              {alg.implementationComplexity}
            </Badge>
           </td>
           <td className="p-2 sm:p-3 text-muted-foreground hidden sm:table-cell">
            <div className="truncate max-w-[150px]" title={alg.description}>
              {alg.description}
            </div>
           </td>
           <td className="p-2 sm:p-3">
            <div
              className={`text-xs sm:text-sm truncate max-w-[100px] ${
               alg.quantumVulnerability.includes('resistant') ? 'text-green-600' : 'text-destructive'
              }`}
              title={alg.quantumVulnerability}
            >
              {alg.quantumVulnerability}
            </div>
           </td>
           <td className="p-2 sm:p-3 text-xs sm:text-sm text-primary hidden xl:table-cell">
            <div className="truncate max-w-[150px]" title={alg.recommendedReplacement}>
              {alg.recommendedReplacement}
            </div>
           </td>
         </tr>
        ))}
      </tbody>
     </table>
     </div>
   
  </CardContent>
</Card>
</div>


      </div>
    </div>
  );
}