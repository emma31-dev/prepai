import { useState } from 'react';
import { useThemeColors } from '../../hooks/useTheme';

interface TopicNode {
  id: string;
  name: string;
  category: string;
  mastery: number; // 0-100
  testCount: number;
  averageScore: number;
  x: number;
  y: number;
}

interface KnowledgeMapProps {
  topics: TopicNode[];
}

const KnowledgeMap = ({ topics }: KnowledgeMapProps) => {
  const colors = useThemeColors();
  const [hoveredTopic, setHoveredTopic] = useState<TopicNode | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<TopicNode | null>(null);

  // Get color based on mastery level
  const getMasteryColor = (mastery: number) => {
    if (mastery >= 80) return '#16a34a'; // Green - Mastered
    if (mastery >= 60) return '#2563eb'; // Blue - Good
    if (mastery >= 40) return '#f59e0b'; // Orange - Learning
    if (mastery >= 20) return '#ea580c'; // Dark Orange - Needs Work
    return '#dc2626'; // Red - Cold
  };

  // Get mastery label
  const getMasteryLabel = (mastery: number) => {
    if (mastery >= 80) return 'Mastered';
    if (mastery >= 60) return 'Good Progress';
    if (mastery >= 40) return 'Learning';
    if (mastery >= 20) return 'Needs Work';
    return 'Cold';
  };

  // Calculate node size based on test count
  const getNodeSize = (testCount: number) => {
    return Math.max(40, Math.min(80, 40 + testCount * 5));
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl" style={{ backgroundColor: colors.surface }}>
        <span className="text-sm font-semibold" style={{ color: colors.text }}>
          Mastery Levels:
        </span>
        {[
          { label: 'Mastered (80%+)', color: '#16a34a' },
          { label: 'Good (60-79%)', color: '#2563eb' },
          { label: 'Learning (40-59%)', color: '#f59e0b' },
          { label: 'Needs Work (20-39%)', color: '#ea580c' },
          { label: 'Cold (<20%)', color: '#dc2626' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs" style={{ color: colors.textSecondary }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {/* Knowledge Map SVG */}
      <div
        className="rounded-2xl p-6 relative overflow-hidden"
        style={{ backgroundColor: colors.surface }}
      >
        <h3 className="text-lg font-semibold mb-4" style={{ color: colors.text }}>
          Your Knowledge Map
        </h3>
        <p className="text-sm mb-6" style={{ color: colors.textSecondary }}>
          Hover over topics to see details. Larger circles = more tests taken.
        </p>

        <svg
          width="100%"
          height="500"
          viewBox="0 0 800 500"
          className="rounded-xl"
          style={{ backgroundColor: colors.background }}
        >
          {/* Grid background */}
          <defs>
            <pattern
              id="grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={colors.border}
                strokeWidth="0.5"
                opacity="0.3"
              />
            </pattern>
          </defs>
          <rect width="800" height="500" fill="url(#grid)" />

          {/* Connection lines between related topics */}
          {topics.map((topic) => {
            // Connect to nearby topics in same category
            const relatedTopics = topics.filter(
              (t) =>
                t.category === topic.category &&
                t.id !== topic.id &&
                Math.abs(t.x - topic.x) < 200 &&
                Math.abs(t.y - topic.y) < 200
            );

            return relatedTopics.map((related) => (
              <line
                key={`${topic.id}-${related.id}`}
                x1={topic.x}
                y1={topic.y}
                x2={related.x}
                y2={related.y}
                stroke={colors.border}
                strokeWidth="1"
                opacity="0.2"
              />
            ));
          })}

          {/* Topic nodes */}
          {topics.map((topic) => {
            const size = getNodeSize(topic.testCount);
            const radius = size / 2;
            const isHovered = hoveredTopic?.id === topic.id;
            const isSelected = selectedTopic?.id === topic.id;
            const masteryColor = getMasteryColor(topic.mastery);

            return (
              <g
                key={topic.id}
                onMouseEnter={() => setHoveredTopic(topic)}
                onMouseLeave={() => setHoveredTopic(null)}
                onClick={() => setSelectedTopic(isSelected ? null : topic)}
                style={{ cursor: 'pointer' }}
              >
                {/* Glow effect on hover */}
                {(isHovered || isSelected) && (
                  <circle
                    cx={topic.x}
                    cy={topic.y}
                    r={radius + 10}
                    fill={masteryColor}
                    opacity="0.2"
                    className="animate-pulse"
                  />
                )}

                {/* Main circle */}
                <circle
                  cx={topic.x}
                  cy={topic.y}
                  r={radius}
                  fill={masteryColor}
                  opacity={isHovered || isSelected ? 1 : 0.8}
                  stroke={isSelected ? colors.primary : 'transparent'}
                  strokeWidth="3"
                />

                {/* Inner circle for depth */}
                <circle
                  cx={topic.x}
                  cy={topic.y}
                  r={radius * 0.6}
                  fill="white"
                  opacity="0.2"
                />

                {/* Mastery percentage text */}
                <text
                  x={topic.x}
                  y={topic.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="white"
                  fontSize="14"
                  fontWeight="bold"
                >
                  {topic.mastery}%
                </text>

                {/* Topic name below circle */}
                <text
                  x={topic.x}
                  y={topic.y + radius + 15}
                  textAnchor="middle"
                  fill={colors.text}
                  fontSize="11"
                  fontWeight="500"
                >
                  {topic.name.length > 15
                    ? topic.name.substring(0, 15) + '...'
                    : topic.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover tooltip */}
        {hoveredTopic && (
          <div
            className="absolute bottom-6 left-6 right-6 p-4 rounded-xl shadow-lg border"
            style={{
              backgroundColor: colors.surface,
              borderColor: getMasteryColor(hoveredTopic.mastery),
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h4 className="font-semibold mb-1" style={{ color: colors.text }}>
                  {hoveredTopic.name}
                </h4>
                <p className="text-sm mb-2" style={{ color: colors.textSecondary }}>
                  Category: {hoveredTopic.category}
                </p>
                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <span style={{ color: colors.textSecondary }}>Status: </span>
                    <span
                      className="font-semibold"
                      style={{ color: getMasteryColor(hoveredTopic.mastery) }}
                    >
                      {getMasteryLabel(hoveredTopic.mastery)}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: colors.textSecondary }}>Tests: </span>
                    <span className="font-semibold" style={{ color: colors.text }}>
                      {hoveredTopic.testCount}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: colors.textSecondary }}>Avg Score: </span>
                    <span className="font-semibold" style={{ color: colors.text }}>
                      {hoveredTopic.averageScore}%
                    </span>
                  </div>
                </div>
              </div>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ backgroundColor: getMasteryColor(hoveredTopic.mastery) }}
              >
                <span className="text-2xl font-bold text-white">
                  {hoveredTopic.mastery}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Category breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from(new Set(topics.map((t) => t.category))).map((category) => {
          const categoryTopics = topics.filter((t) => t.category === category);
          const avgMastery =
            categoryTopics.reduce((sum, t) => sum + t.mastery, 0) /
            categoryTopics.length;
          const totalTests = categoryTopics.reduce((sum, t) => sum + t.testCount, 0);

          return (
            <div
              key={category}
              className="p-4 rounded-xl"
              style={{ backgroundColor: colors.surface }}
            >
              <h4 className="font-semibold mb-2" style={{ color: colors.text }}>
                {category}
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: colors.textSecondary }}>Avg Mastery:</span>
                  <span
                    className="font-semibold"
                    style={{ color: getMasteryColor(avgMastery) }}
                  >
                    {Math.round(avgMastery)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: colors.textSecondary }}>Topics:</span>
                  <span className="font-semibold" style={{ color: colors.text }}>
                    {categoryTopics.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: colors.textSecondary }}>Total Tests:</span>
                  <span className="font-semibold" style={{ color: colors.text }}>
                    {totalTests}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default KnowledgeMap;
