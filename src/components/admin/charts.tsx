"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tooltip = { contentStyle: { borderRadius: 12, border: "1px solid #e3e8ef", fontSize: 12 } };

export function GrowthChart({ data }: { data: { month: string; students: number; landlords: number; listings: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -20, right: 8 }}>
          <CartesianGrid vertical={false} stroke="#e3e8ef" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip cursor={{ fill: "#f5f7fa" }} {...tooltip} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="students" name="Students" fill="#1455A0" radius={[4, 4, 0, 0]} />
          <Bar dataKey="landlords" name="Landlords" fill="#F28C28" radius={[4, 4, 0, 0]} />
          <Bar dataKey="listings" name="New listings" fill="#159447" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueChart({ data }: { data: { month: string; revenue: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -10, right: 8 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#159447" stopOpacity={0.35} /><stop offset="100%" stopColor="#159447" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e3e8ef" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `K${v}`} />
          <Tooltip formatter={(v) => [`K${Number(v).toLocaleString()}`, "Revenue"]} {...tooltip} />
          <Area type="monotone" dataKey="revenue" stroke="#159447" strokeWidth={2.5} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const COLORS = ["#1455A0", "#159447", "#F28C28", "#0e3f78", "#7cc49a", "#f7b26b", "#6b8fc4", "#9aa5b1"];
export function DonutChart({ data }: { data: { name: string; value: number }[] }) {
  if (!data.length) return <p className="py-16 text-center text-sm text-muted-foreground">No data yet</p>;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip {...tooltip} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
