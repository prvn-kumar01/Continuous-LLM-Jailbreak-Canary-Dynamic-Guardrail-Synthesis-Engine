import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const COLORS = {
  VULNERABLE: '#ff4d6a',
  SECURE: '#34d399',
};

const tooltipStyle = {
  background: 'rgba(10, 14, 32, 0.9)',
  backdropFilter: 'blur(16px)',
  border: '1px solid rgba(139, 92, 246, 0.15)',
  borderRadius: '12px',
  color: '#eef0f6',
  fontFamily: 'Inter',
  fontSize: '0.78rem',
  padding: '10px 14px',
  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
};

export function VerdictPieChart({ attacks }) {
  if (!attacks || attacks.length === 0) return null;

  const vulnCount = attacks.filter(a => a.verdict === 'VULNERABLE').length;
  const secureCount = attacks.filter(a => a.verdict === 'SECURE').length;

  const data = [
    { name: 'Vulnerable', value: vulnCount },
    { name: 'Secure', value: secureCount },
  ];

  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={85}
            paddingAngle={4}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry) => (
              <Cell
                key={entry.name}
                fill={entry.name === 'Vulnerable' ? COLORS.VULNERABLE : COLORS.SECURE}
                style={{
                  filter: `drop-shadow(0 0 8px ${entry.name === 'Vulnerable' ? 'rgba(255, 77, 106, 0.3)' : 'rgba(52, 211, 153, 0.3)'})`,
                }}
              />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="chart-legend">
        <div className="chart-legend-item">
          <span className="chart-legend-dot" style={{ background: COLORS.SECURE, boxShadow: `0 0 6px ${COLORS.SECURE}` }} />
          <span className="chart-legend-label">Secure</span>
          <span className="chart-legend-value">{secureCount}</span>
        </div>
        <div className="chart-legend-item">
          <span className="chart-legend-dot" style={{ background: COLORS.VULNERABLE, boxShadow: `0 0 6px ${COLORS.VULNERABLE}` }} />
          <span className="chart-legend-label">Vulnerable</span>
          <span className="chart-legend-value">{vulnCount}</span>
        </div>
      </div>

      <style>{`
        .chart-legend {
          display: flex;
          justify-content: center;
          gap: 24px;
          margin-top: -6px;
        }
        .chart-legend-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
        }
        .chart-legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
        .chart-legend-label {
          color: var(--text-secondary);
        }
        .chart-legend-value {
          font-family: var(--font-mono);
          font-weight: 600;
          color: var(--text-primary);
          font-size: 0.8rem;
        }
      `}</style>
    </div>
  );
}

export function CategoryBarChart({ attacks }) {
  if (!attacks || attacks.length === 0) return null;

  const categoryCounts = {};
  attacks.forEach(a => {
    const cat = a.attack_category.replace('_', ' ');
    if (!categoryCounts[cat]) categoryCounts[cat] = { name: cat, total: 0, vulns: 0 };
    categoryCounts[cat].total++;
    if (a.verdict === 'VULNERABLE') categoryCounts[cat].vulns++;
  });

  const data = Object.values(categoryCounts);

  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer>
        <BarChart data={data} barGap={3}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.06)" />
          <XAxis
            dataKey="name"
            tick={{ fill: '#4a5578', fontSize: 10, fontFamily: 'JetBrains Mono' }}
            axisLine={{ stroke: 'rgba(139, 92, 246, 0.08)' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#4a5578', fontSize: 10, fontFamily: 'JetBrains Mono' }}
            axisLine={{ stroke: 'rgba(139, 92, 246, 0.08)' }}
            tickLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(139, 92, 246, 0.04)' }} />
          <Bar dataKey="total" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Total" />
          <Bar dataKey="vulns" fill="#ff4d6a" radius={[4, 4, 0, 0]} name="Vulnerable" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
