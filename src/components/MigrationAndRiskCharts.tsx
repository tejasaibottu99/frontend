// components/Charts/MigrationAndRiskCharts.tsx

import React, { useMemo, useState } from "react";
import ReactECharts from "echarts-for-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { TrendingUp as TrendingUpIcon } from "lucide-react";
import { useTheme } from "next-themes";

interface MigrationAndRiskChartsProps {
  vulnerabilityByQuarter: { name: string; algorithms: number; certificates: number }[];
  riskChartData: { name: string; count: number }[];
  assetDistributionData: { name: string; value: number; fill: string }[];
  applicationsByQuarter?: { name: string; count: number }[];
}

const MigrationAndRiskCharts: React.FC<MigrationAndRiskChartsProps> = ({
  vulnerabilityByQuarter,
  riskChartData,
  assetDistributionData = [],
  applicationsByQuarter = [],
}) => {
  const { theme } = useTheme();
  const axisLabelColor = theme === "dark" ? "#ddd" : "#333";
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const colorMap: Record<string, string> = {
    Low: "#2cbe7eff",
    Medium: "#FFD700",
    High: "#FF8C00",
    "Very High": "#d41919e9",
  };    // Dark orange (between red and yellow)

  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);

  const hoverColorMap: Record<string, string> = {
    Low: "#249c66",
    Medium: "#dce70fff",
    High: "#d88d13ff",
    "Very High": "#b21818",
  };

  const radialOption = useMemo(() => {
    return {
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} assets ({d}%)",
      },
      angleAxis: {
        max: Math.max(...assetDistributionData.map((item) => item.value)) * 1.2,
        startAngle: 90,
      },
      radiusAxis: {
        type: "category",
        data: assetDistributionData.map((d) => d.name),
      },
      polar: {},
      series: [
        {
          type: "bar",
          data: assetDistributionData.map((d) => d.value),
          coordinateSystem: "polar",
          roundCap: true,
          showBackground: true,
          backgroundStyle: {
            color: theme === "dark" ? "#333" : "#eee",
          },
          itemStyle: {
            color: (params: any) => assetDistributionData[params.dataIndex].fill,
          },
          animationEasing: "elasticOut",
          animationDelay: (idx: number) => idx * 100,
        },
      ],
      legend: {
        show: true,
        bottom: 0,
        data: assetDistributionData.map((d) => d.name),
      },
    };
  }, [assetDistributionData, theme]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Migration Timeline Chart - Fixed */}
      <Card className="shadow-sm rounded-xl border bg-card text-card-foreground">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Vulnerabilities by Migration Quarter
          </CardTitle>
        </CardHeader>
        <CardContent className="py-6">
          <ReactECharts
            option={{
              tooltip: {
                trigger: "axis",
                axisPointer: { type: "shadow" },
              },
              legend: {
  data: ["Algorithms", "Certificates"],
  top: 0,
  textStyle: {
    color: axisLabelColor, // use the same color adapting to theme
  },
},
              grid: {
                left: "3%",
                right: "4%",
                bottom: "3%",
                containLabel: true,
              },
              xAxis: {
                type: "category",
                data: vulnerabilityByQuarter.map((item) => item.name),
                axisLabel: {
                  color: axisLabelColor,
                },
              },
              yAxis: {
                type: "value",
                axisLabel: {
                  color: axisLabelColor,
                },
              },
              series: [
                {
                  name: "Algorithms",
                  type: "bar",
                  data: vulnerabilityByQuarter.map((item) => item.algorithms),
                },
                {
                  name: "Certificates",
                  type: "bar",
                  data: vulnerabilityByQuarter.map((item) => item.certificates),
                },
              ],
            }}
            style={{ height: "350px", width: "100%" }}
          />
        </CardContent>
      </Card>

      {/* Risk Level Distribution Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <TrendingUpIcon className="h-5 w-5" />
            Risk Level Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={riskChartData}>
              <XAxis dataKey="name" stroke="#8884d8" tickFormatter={() => ""} />
              <YAxis allowDecimals={false} />
              <Tooltip cursor={{ fill: "transparent" }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {riskChartData.map((entry, index) => {
                  const isHovered = hoveredBar === index;
                  const fillColor = isHovered
                    ? hoverColorMap[entry.name] || "#999999"
                    : colorMap[entry.name] || "#CCCCCC";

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
          <div className="mt-4 flex justify-center flex-wrap gap-6">
            {[
              { label: "Low", color: "#2cbe7eff" },
              { label: "Medium", color: "#FFD700" },  // Pure yellow (Gold)
{ label: "High", color: "#FF8C00" },    // Dark orange (between red and yellow)

              { label: "Very High", color: "#d41919e9" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm">{item.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Asset Distribution Radial Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Asset Type Distribution
          </CardTitle>
          <CardDescription>Breakdown of assets by type</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={assetDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                dataKey="value"
                isAnimationActive={true}
              >
                {assetDistributionData.map((entry, index) => {
                  const isHovered = hoveredSlice === index;
                  return (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.fill}
                      onMouseEnter={() => setHoveredSlice(index)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      style={{
                        transform: isHovered ? "scale(1.05)" : "scale(1)",
                        transformOrigin: "center",
                        transition: "transform 0.2s ease-in-out",
                        cursor: "pointer",
                      }}
                    />
                  );
                })}
              </Pie>
              <Tooltip
                formatter={(value: any, name: any) => [`${value} assets`, name]}
              />
              <Legend verticalAlign="bottom" height={36} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Applications by Quarter Chart - Fixed */}
      <Card className="shadow-sm rounded-xl border bg-card text-card-foreground">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Migration Timeline
          </CardTitle>
        </CardHeader>
        <CardContent className="py-6">
          <ReactECharts
            option={{
              tooltip: {
                trigger: "axis",
              },
              xAxis: {
                type: "category",
                data: applicationsByQuarter.map((d) => d.name),
                axisLabel: {
                  color: axisLabelColor,
                },
              },
              yAxis: {
                type: "value",
                name: "Applications",
                axisLabel: {
                  color: axisLabelColor,
                },
              },
              series: [
                {
                  name: "Applications",
                  type: "line",
                  smooth: false,
                  data: applicationsByQuarter.map((d) => d.count),
                },
              ],
            }}
            style={{ height: "350px", width: "100%" }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default MigrationAndRiskCharts;