import React from "react";

// Simple chart component using CSS for basic visualization
const SimpleChart = ({ data, type = "bar", title }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">
        <div className="text-center">
          <div className="text-2xl mb-2">📊</div>
          <div>No data available</div>
        </div>
      </div>
    );
  }

  const maxValue = Math.max(...data.map((item) => item.value));

  if (type === "bar") {
    return (
      <div className="bg-white p-4 rounded-lg border">
        {title && <h3 className="font-semibold mb-4">{title}</h3>}
        <div className="space-y-2">
          {data.map((item, index) => (
            <div key={index} className="flex items-center space-x-3">
              <div className="w-20 text-sm font-medium text-gray-600">
                {item.label}
              </div>
              <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                <div
                  className="bg-blue-600 h-6 rounded-full flex items-center justify-end px-2"
                  style={{ width: `${(item.value / maxValue) * 100}%` }}
                >
                  <span className="text-white text-xs font-semibold">
                    {typeof item.value === "number" && item.value > 999
                      ? `$${(item.value / 1000).toFixed(1)}k`
                      : item.value}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "pie") {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let cumulativePercentage = 0;

    const pieSegments = data.map((item, index) => {
      const percentage = (item.value / total) * 100;
      const startAngle = cumulativePercentage * 3.6; // Convert to degrees
      cumulativePercentage += percentage;
      const endAngle = cumulativePercentage * 3.6;

      return {
        ...item,
        percentage: percentage.toFixed(1),
        startAngle,
        endAngle,
        color: `hsl(${index * 60}, 70%, 50%)`,
      };
    });

    return (
      <div className="bg-white p-4 rounded-lg border">
        {title && <h3 className="font-semibold mb-4">{title}</h3>}
        <div className="flex items-center justify-center">
          <div className="relative w-48 h-48">
            <svg viewBox="0 0 200 200" className="w-full h-full">
              {pieSegments.map((segment, index) => {
                const x1 =
                  100 +
                  80 * Math.cos(((segment.startAngle - 90) * Math.PI) / 180);
                const y1 =
                  100 +
                  80 * Math.sin(((segment.startAngle - 90) * Math.PI) / 180);
                const x2 =
                  100 +
                  80 * Math.cos(((segment.endAngle - 90) * Math.PI) / 180);
                const y2 =
                  100 +
                  80 * Math.sin(((segment.endAngle - 90) * Math.PI) / 180);

                const largeArcFlag =
                  segment.endAngle - segment.startAngle > 180 ? 1 : 0;

                const pathData = [
                  `M 100 100`,
                  `L ${x1} ${y1}`,
                  `A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                  "Z",
                ].join(" ");

                return (
                  <path
                    key={index}
                    d={pathData}
                    fill={segment.color}
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>
          <div className="ml-6 space-y-2">
            {pieSegments.map((segment, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: segment.color }}
                ></div>
                <span className="text-sm text-gray-700">
                  {segment.label} ({segment.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-64 flex items-center justify-center text-gray-500">
      <div className="text-center">
        <div className="text-2xl mb-2">📊</div>
        <div>Chart type not supported</div>
      </div>
    </div>
  );
};

export default SimpleChart;
