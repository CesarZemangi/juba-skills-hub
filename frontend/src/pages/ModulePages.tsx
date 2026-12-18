import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export function StudentsPage() {
  const [items, setItems] = useState<Array<{ id: string; studentNumber: string; firstName: string; lastName: string; status: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ items: typeof items }>("/students")
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <h2 className="text-lg font-bold text-navy">Student Management</h2>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No students registered yet. Use the Registrar API or workflow to add records.</p>
      ) : (
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b text-slate-500 text-xs">
              <th className="py-2">Student #</th>
              <th className="py-2">Name</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="py-2 font-mono text-xs">{s.studentNumber}</td>
                <td className="py-2">{s.firstName} {s.lastName}</td>
                <td className="py-2">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function CoursesPage() {
  const [items, setItems] = useState<Array<{ id: string; code: string; title: string; tuitionFee: string; currency: string }>>([]);
  useEffect(() => {
    apiRequest<{ items: typeof items }>("/courses").then((d) => setItems(d.items)).catch(() => {});
  }, []);
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <h2 className="text-lg font-bold text-navy">Vocational Courses & LMS</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No courses published yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((c) => (
            <div key={c.id} className="border border-slate-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-teal-700">{c.code}</p>
              <h3 className="font-semibold text-navy">{c.title}</h3>
              <p className="text-xs text-slate-500 mt-1">Tuition: {c.tuitionFee} {c.currency}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function EnrollmentsPage() {
  const [items, setItems] = useState<Array<{ id: string; status: string; student: { firstName: string; lastName: string }; course: { title: string } }>>([]);
  useEffect(() => {
    apiRequest<{ items: typeof items }>("/enrollments").then((d) => setItems(d.items)).catch(() => {});
  }, []);
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
      <h2 className="text-lg font-bold text-navy">Enrollments</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No enrollments recorded yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm">
          {items.map((e) => (
            <li key={e.id} className="py-2 flex justify-between">
              <span>{e.student.firstName} {e.student.lastName} — {e.course.title}</span>
              <span className="text-xs font-medium text-teal-700">{e.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FinancePage() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
      <h2 className="text-lg font-bold text-navy">Finance & Receipts</h2>
      <p className="text-sm text-slate-600">
        Supports configurable SSP and USD fee obligations, partial payments, audit trails, and printable receipts. External payment gateways remain disabled until configured.
      </p>
    </div>
  );
}

export function CertificatesPage() {
  const [certNo, setCertNo] = useState("");
  const [result, setResult] = useState<string | null>(null);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ valid: boolean }>(`/certificates/verify/${encodeURIComponent(certNo.trim())}`);
      setResult(res.valid ? "Certificate is valid and verified." : "Certificate is marked invalid.");
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Verification failed");
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-lg">
      <h2 className="text-lg font-bold text-navy">Certificate Verification</h2>
      <form onSubmit={verify} className="flex gap-2">
        <input
          value={certNo}
          onChange={(e) => setCertNo(e.target.value)}
          placeholder="CERT-JNVC-2026-0001"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button className="px-4 py-2 rounded-lg bg-navy text-white text-sm">Verify</button>
      </form>
      {result && <p className="text-sm text-slate-700">{result}</p>}
    </div>
  );
}

export function SettingsPage() {
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState<"SSP" | "USD">("SSP");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ settings: { institutionName: string; defaultCurrency: "SSP" | "USD" } | null }>("/settings")
      .then((d) => {
        if (d.settings) {
          setName(d.settings.institutionName);
          setCurrency(d.settings.defaultCurrency);
        }
      })
      .catch(() => {});
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify({ institutionName: name, defaultCurrency: currency }),
      });
      setMessage("Settings saved.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Save failed");
    }
  }

  return (
    <form onSubmit={save} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-lg">
      <h2 className="text-lg font-bold text-navy">Institutional Settings</h2>
      <div className="space-y-1">
        <label className="text-xs font-medium text-slate-700">Institution Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-slate-700">Default Currency</label>
        <select value={currency} onChange={(e) => setCurrency(e.target.value as "SSP" | "USD")} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="SSP">South Sudanese Pound (SSP)</option>
          <option value="USD">US Dollar (USD)</option>
        </select>
      </div>
      <button className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm">Save Configuration</button>
      {message && <p className="text-xs text-slate-700">{message}</p>}
    </form>
  );
}
