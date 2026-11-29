import React, { useEffect, useState } from 'react';
import api from '../api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';

export default function Analytics() {
  const [overview, setOverview] = useState(null);
  const [byClass, setByClass] = useState([]);

  useEffect(() => {
    api.get('/analytics/overview').then(r => setOverview(r.data)).catch(() => {});
    api.get('/analytics/by-class').then(r =>
      setByClass(r.data.data.map(d => ({ name: d._id || 'unknown', count: d.count })))
    ).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          ['Sessions', overview?.totalSessions],
          ['Detections', overview?.totalDetections],
          ['Alerts', overview?.totalAlerts],
          ['Duration (s)', overview?.totalDuration],
        ].map(([l, v]) => (
          <div key={l} className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-sm text-slate-500">{l}</div>
            <div className="text-2xl font-bold">{v ?? '–'}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="font-semibold mb-4">Detections by class</h2>
        {byClass.length === 0 ? (
          <p className="text-sm text-slate-500">No data yet.</p>
        ) : (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={byClass}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}