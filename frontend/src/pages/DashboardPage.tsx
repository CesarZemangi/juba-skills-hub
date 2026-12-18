import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { apiRequest } from "../services/api";

interface DashboardSummary {
  academicYear: string | null;
  activeTerms: string[];
  metrics: {
    totalStudents: number;
    activeStudents: number;
    totalInstructors: number;
    totalCourses: number;
    activeEnrollments: number;
    collectedByCurrency: Record<string, number>;
    outstandingByCurrency: Record<string, number>;
  };
  recentStudents: Array<{ id: string; studentNumber: string; firstName: string; lastName: string; status: string }>;
  announcements: Array<{ id: string; title: string; body: string }>;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<DashboardSummary>("/dashboard/summary")
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard"));
  }, []);

  if (error) return <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>;
  if (!data) return <div className="p-6 text-sm text-slate-500">Loading institutional metrics...</div>;

  const chartData = [
    { name: "Students", value: data.metrics.totalStudents },
    { name: "Active", value: data.metrics.activeStudents },
    { name: "Instructors", value: data.metrics.totalInstructors },
    { name: "Courses", value: data.metrics.totalCourses },
    { name: "Enrollments", value: data.metrics.activeEnrollments },
  ];

  const sspCollected = data.metrics.collectedByCurrency.SSP ?? 0;
  const usdCollected = data.metrics.collectedByCurrency.USD ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-navy">Welcome to JubaSkills Hub</h2>
          <p className="text-xs text-slate-500">
            Academic Year: {data.academicYear ?? "Not configured"} · Terms: {data.activeTerms.join(", ") || "None"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Registered Students" value={data.metrics.totalStudents} />
        <StatCard label="Active Enrollments" value={data.metrics.activeEnrollments} />
        <StatCard label="Courses" value={data.metrics.totalCourses} />
        <StatCard label="Fees Collected (SSP / USD)" value={`${sspCollected.toLocaleString()} / ${usdCollected.toLocaleString()}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-navy mb-4">Institutional Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-navy">Recent Registrations</h3>
          {data.recentStudents.length === 0 ? (
            <p className="text-xs text-slate-500">No student registrations in the database yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {data.recentStudents.map((s) => (
                <li key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-800">{s.firstName} {s.lastName}</p>
                    <p className="text-slate-500">{s.studentNumber}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{s.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-bold text-navy mt-1">{value}</p>
    </div>
  );
}
