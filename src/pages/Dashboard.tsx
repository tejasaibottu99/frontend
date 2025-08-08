// frontend/src/pages/Dashboard.tsx
import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { MetricCard } from "@/components/MetricCard";
import { DashboardMetrics } from "@/components/DashboardMetrics";
import RiskBreakdown from "@/components/RiskBreakdown";
import MigrationAndRiskCharts from "@/components/MigrationAndRiskCharts";
import OrganizationalRiskChart from "@/components/OrganizationalRiskChart";
import {
  generateTimelineChart,
  groupDataBySubOrg,
  getRiskChartData,
  calculateMetrics,
  calculateAvgMigration,
  getAssetDistributionData,
} from "@/utils/dashboardUtils";
import { CSVData } from "@/types/dashboardTypes";
import { Activity } from "lucide-react";

export default function Dashboard() {
  const [data, setData] = useState<CSVData[]>([]);
  const [timelineOption, setTimelineOption] = useState({});
  const [expandedSubOrgs, setExpandedSubOrgs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("https://backend-ed29.onrender.com/api/apps")
      .then((res) => res.json())
      .then((apps: CSVData[]) => {
        setData(apps);
        const chart = generateTimelineChart(apps);
        setTimelineOption(chart);
      })
      .catch(console.error);
  }, []);

  const grouped = useMemo(() => groupDataBySubOrg(data), [data]);
  const assetDistributionData = useMemo(() => getAssetDistributionData(data), [data]);
  const riskChartData = useMemo(() => getRiskChartData(data), [data]);
  const {
    totalApps,
    avgPQC,
    totalVulns,
    secureApps,
    totalAlgChanges,
    totalCertChanges,
    avgAlgPerApp,
    avgCertPerApp,
  } = useMemo(() => calculateMetrics(data), [data]);
  const avgMigration = useMemo(() => calculateAvgMigration(data), [data]);

  // Fixed: Convert object to array format
  const vulnerabilityByQuarter = useMemo(() => {
    const quarterMap: Record<string, { algorithms: number; certificates: number }> = {};

    data.forEach(app => {
      const quarter = app["Org Target Migration Data"];
      if (!quarterMap[quarter]) {
        quarterMap[quarter] = { algorithms: 0, certificates: 0 };
      }

      const algVuln = (app.total_pqc_vulnerable_algorithms || 0) - (app.alg_changes || 0);
      const certVuln = (app.total_pqc_vulnerable_certificates || 0) - (app.cert_changes || 0);

      quarterMap[quarter].algorithms += Math.max(0, algVuln);
      quarterMap[quarter].certificates += Math.max(0, certVuln);
    });

    // Convert object to array format as expected by the component
    return Object.entries(quarterMap).map(([name, data]) => ({
      name,
      algorithms: data.algorithms,
      certificates: data.certificates,
    }));
  }, [data]);

  const applicationsByQuarter = useMemo(() => {
    const quarterMap: Record<string, number> = {};

    data.forEach((app) => {
      const quarter = app["Org Target Migration Data"];
      if (!quarterMap[quarter]) {
        quarterMap[quarter] = 0;
      }
      quarterMap[quarter]++;
    });

    return Object.entries(quarterMap).map(([name, count]) => ({
      name,
      count,
    }));
  }, [data]);

  const toggleExpand = (subOrg: string) => {
    setExpandedSubOrgs((prev) => ({ ...prev, [subOrg]: !prev[subOrg] }));
  };

  const badgeColor = (level: string) =>
    level === "Low"
      ? "bg-green-100 text-green-800"
      : level === "Medium"
      ? "bg-yellow-100 text-yellow-800"
      : level === "High"
      ? "bg-orange-100 text-orange-800"
      : "bg-red-100 text-red-800";

  return (
    <div className="space-y-6">
      {/* Enterprise-Level Header with framer-motion */}
      <motion.header
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: { staggerChildren: 0.15 },
          },
        }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <motion.div
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 },
          }}
        >
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            Dashboard
          </h2>
        </motion.div>

      </motion.header>

      {/* Metric Cards */}
      <DashboardMetrics
        totalApps={totalApps}
        totalAlgChanges={totalAlgChanges}
        totalCertChanges={totalCertChanges}
        avgAlgPerApp={avgAlgPerApp}
        avgCertPerApp={avgCertPerApp}
        totalVulns={totalVulns}
        secureApps={secureApps}
        avgMigration={avgMigration}
        avgPQC={avgPQC}
      />

      {/* Charts */}
      <MigrationAndRiskCharts
        vulnerabilityByQuarter={vulnerabilityByQuarter}
        riskChartData={riskChartData}
        assetDistributionData={assetDistributionData}
        applicationsByQuarter={applicationsByQuarter}
      />

      {/* Application Table */}
      <RiskBreakdown data={data} />
    </div>
  );
}