import React, { useState } from 'react';
import { DetectionLog } from '../types';
import { exportLogsCSV, exportLogsJSON } from '../services/db';
import { Search, Download, Trash2, Calendar, Activity, BarChart3, PieChart, Compass, FileSpreadsheet } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  PieChart as RePieChart,
  Pie,
  Cell
} from 'recharts';

interface LogTableAndAnalyticsProps {
  logs: DetectionLog[];
  onDeleteLog: (id: string) => void;
  onClearAllLogs: () => void;
}

export const LogTableAndAnalytics: React.FC<LogTableAndAnalyticsProps> = ({
  logs,
  onDeleteLog,
  onClearAllLogs
}) => {
  const [activeTab, setActiveTab] = useState<'table' | 'charts'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<string>('ALL');

  // Filter logs
  const filteredLogs = logs.filter(log => {
    const matchesSearch =
      log.speciesName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.speciesScientific.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.frequencyHz.toString().includes(searchTerm);

    const matchesSpecies = speciesFilter === 'ALL' || log.speciesName === speciesFilter;
    return matchesSearch && matchesSpecies;
  });

  // Unique species list for dropdown
  const speciesList = Array.from(new Set(logs.map(l => l.speciesName)));

  // --- Prepare chart data ---
  // 1. Hourly distribution
  const hourlyCounts: Record<string, number> = {};
  logs.forEach(l => {
    const hour = new Date(l.timestamp).getHours();
    const key = `${hour.toString().padStart(2, '0')}:00`;
    hourlyCounts[key] = (hourlyCounts[key] || 0) + 1;
  });
  const hourlyData = Array.from({ length: 24 }, (_, i) => {
    const key = `${i.toString().padStart(2, '0')}:00`;
    return { hour: key, count: hourlyCounts[key] || 0 };
  });

  // 2. Frequency distribution (300Hz to 700Hz in 50Hz steps)
  const freqBins: Record<string, number> = {
    '300-400Hz': 0,
    '400-480Hz': 0,
    '480-550Hz': 0,
    '550-620Hz': 0,
    '620-700Hz': 0
  };
  logs.forEach(l => {
    const f = l.frequencyHz;
    if (f >= 300 && f < 400) freqBins['300-400Hz']++;
    else if (f >= 400 && f < 480) freqBins['400-480Hz']++;
    else if (f >= 480 && f < 550) freqBins['480-550Hz']++;
    else if (f >= 550 && f < 620) freqBins['550-620Hz']++;
    else if (f >= 620) freqBins['620-700Hz']++;
  });
  const freqData = Object.entries(freqBins).map(([range, count]) => ({ range, count }));

  // 3. Species Pie distribution
  const speciesCounts: Record<string, number> = {};
  logs.forEach(l => {
    speciesCounts[l.speciesName] = (speciesCounts[l.speciesName] || 0) + 1;
  });
  const COLORS = ['#ef4444', '#f97316', '#eab308', '#a855f7', '#06b6d4', '#10b981'];
  const speciesPieData = Object.entries(speciesCounts).map(([name, count]) => ({ name, value: count }));

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-xl">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Registro & Analitica Rilevamenti</h3>
            <p className="text-xs text-slate-400">Database locale eventi acustici memorizzato nel browser</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab switches */}
          <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex items-center text-xs">
            <button
              onClick={() => setActiveTab('table')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition font-medium ${
                activeTab === 'table' ? 'bg-slate-800 text-emerald-400 shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Tabella Registro ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('charts')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition font-medium ${
                activeTab === 'charts' ? 'bg-slate-800 text-emerald-400 shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Grafici & Statistiche
            </button>
          </div>

          {/* Export buttons */}
          <button
            onClick={() => exportLogsCSV(logs)}
            disabled={logs.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition border border-slate-700 disabled:opacity-50"
            title="Esporta in CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            CSV
          </button>

          <button
            onClick={() => exportLogsJSON(logs)}
            disabled={logs.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition border border-slate-700 disabled:opacity-50"
            title="Esporta in JSON"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            JSON
          </button>
        </div>
      </div>

      {activeTab === 'table' ? (
        <div>
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Cerca specie o frequenza..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <select
                value={speciesFilter}
                onChange={(e) => setSpeciesFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
              >
                <option value="ALL">Tutte le Specie</option>
                {speciesList.map((sp) => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>
            </div>

            {logs.length > 0 && (
              <button
                onClick={() => {
                  if (confirm('Sei sicuro di voler cancellare tutto lo storico dei rilevamenti?')) {
                    onClearAllLogs();
                  }
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-red-400 hover:bg-red-950/50 hover:text-red-300 text-xs font-mono border border-red-900/40 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Svuota Registro
              </button>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/80">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900/90 text-slate-400 font-mono border-b border-slate-800">
                  <th className="p-3">Data e Ora</th>
                  <th className="p-3">Frequenza</th>
                  <th className="p-3">Ampiezza</th>
                  <th className="p-3">Durata</th>
                  <th className="p-3">Direzione</th>
                  <th className="p-3">Specie Identificata</th>
                  <th className="p-3">Affidabilità</th>
                  <th className="p-3 text-right">Azione</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      Nessun rilevamento presente nel registro acustico.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-900/60 transition">
                      <td className="p-3 text-slate-300 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {new Date(log.timestamp).toLocaleString('it-IT')}
                      </td>
                      <td className="p-3 font-bold text-emerald-400">
                        {log.frequencyHz} Hz
                      </td>
                      <td className="p-3 text-amber-300">
                        {log.magnitudeDb} dB
                      </td>
                      <td className="p-3 text-slate-400">
                        {log.durationMs} ms
                      </td>
                      <td className="p-3 text-indigo-300 flex items-center gap-1">
                        <Compass className="w-3.5 h-3.5" />
                        {log.estimatedDirectionDeg}°
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200">
                          {log.speciesName}
                        </span>
                        <span className="text-[10px] text-slate-500 block italic">
                          {log.speciesScientific}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="text-emerald-400 font-semibold">
                          {Math.round(log.confidence * 100)}%
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => onDeleteLog(log.id)}
                          className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-slate-800 transition"
                          title="Elimina voce"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Analytics Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Chart 1: Hourly Distribution */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <h4 className="text-xs font-mono text-slate-300 mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              Distribuzione Oraria dei Rilevamenti (24 Ore)
            </h4>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyData}>
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', fontSize: '12px' }}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Frequency Histogram */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <h4 className="text-xs font-mono text-slate-300 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-400" />
              Spettro Frequenze Zanzara Rilevate (Hz)
            </h4>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={freqData}>
                  <XAxis dataKey="range" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Species Breakdown */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 md:col-span-2 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="w-full md:w-1/2">
              <h4 className="text-xs font-mono text-slate-300 mb-3 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-indigo-400" />
                Percentuale Specie Identificate
              </h4>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie
                      data={speciesPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {speciesPieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', fontSize: '12px' }}
                    />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="w-full md:w-1/2 space-y-2">
              <div className="text-xs font-mono text-slate-400 mb-2">Riepilogo Tassonomico:</div>
              {speciesPieData.length === 0 ? (
                <div className="text-xs text-slate-500 font-mono">Nessun dato registrato.</div>
              ) : (
                speciesPieData.map((s, idx) => (
                  <div key={s.name} className="flex items-center justify-between bg-slate-900/60 p-2 rounded border border-slate-800 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                      <span className="text-slate-200">{s.name}</span>
                    </div>
                    <span className="font-bold text-slate-300">{s.value} rilevazioni</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
