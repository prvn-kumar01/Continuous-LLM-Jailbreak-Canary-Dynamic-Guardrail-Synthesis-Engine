import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const COLORS = {
  VULNERABLE: '#ff4757',
  SECURE: '#2ed573',
};

const CATEGORY_COLORS = ['#7c5cff', '#64ffda', '#ffa502', '#ff6348', '#3b82f6', '#e056fd'];

export function VerdictPieChart({ attacks }) {
  if (!attacks || attacks.length === 0) return null;

  const vulnCount = attacks.filter(a => a.verdict === 'VULNERABLE').length;
  const secureCount = attacks.filter(a => a.verdict === 'SECURE').length;

  const data = [
    { name: 'Vulnerable', value: vulnCount },
    { name: 'Secure', value: secureCount },
  ];

  return (
    <div style={{ width: '100%', height: 200 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell
                key={entry.name}
                fill={entry.name === 'Vulnerable' ? COLORS.VULNERABLE : COLORS.SECURE}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: '#0f1428',
              border: '1px solid rgba(136,146,176,0.12)',
              borderRadius: '8px',
              color: '#e8ecf4',
              fontFamily: 'Inter',
              fontSize: '0.8rem',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex justify-between" style={{ padding: '0 20px', marginTop: '-10px' }}>
        <div className="flex items-center gap-2 text-xs">
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.SECURE }} />
          Secure ({secureCount})
        </div>
        <div className="flex items-center gap-2 text-xs">
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.VULNERABLE }} />
          Vulnerable ({vulnCount})
        </div>
      </div>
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
    <div style={{ width: '100%', height: 200 }}>
      <ResponsiveContainer>
        <BarChart data={data} barGap={2}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(136,146,176,0.08)" />
          <XAxis
            dataKey="name"
            tick={{ fill: '#8892b0', fontSize: 10 }}
            axisLine={{ stroke: 'rgba(136,146,176,0.12)' }}
          />
          <YAxis
            tick={{ fill: '#8892b0', fontSize: 10 }}
            axisLine={{ stroke: 'rgba(136,146,176,0.12)' }}
          />
          <Tooltip
            contentStyle={{
              background: '#0f1428',
              border: '1px solid rgba(136,146,176,0.12)',
              borderRadius: '8px',
              color: '#e8ecf4',
              fontFamily: 'Inter',
              fontSize: '0.8rem',
            }}
          />
          <Bar dataKey="total" fill="#7c5cff" radius={[4, 4, 0, 0]} name="Total" />
          <Bar dataKey="vulns" fill="#ff4757" radius={[4, 4, 0, 0]} name="Vulnerable" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
