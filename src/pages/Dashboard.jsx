import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    api.get('/analytics/overview').then(r => setOverview(r.data)).catch(() => {});
    api.get('/analytics/recent-sessions').then(r => setRecent(r.data.sessions)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome</h1>
          <p className="text-slate-600">Start a navigation session to get real-time guidance.</p>
        </div>
        <Link to="/live" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg font-semibold">
          Start Live Vision
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          ['Total Sessions', overview?.totalSessions],
          ['Total Detections', overview?.totalDetections],
          ['Total Alerts', overview?.totalAlerts],
          ['Duration (s)', overview?.totalDuration],
        ].map(([label, val]) => (
          <div key={label} className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-sm text-slate-500">{label}</div>
            <div className="text-2xl font-bold mt-1">{val ?? '–'}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Recent sessions</h2>
        {recent.length === 0 ? (
          <p className="text-slate-500">No sessions yet.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {recent.map(s => (
              <li key={s._id} className="py-3 flex justify-between">
                <div>
                  <Link to={`/history/${s._id}`} className="font-medium text-blue-600 hover:underline">
                    {new Date(s.startedAt).toLocaleString()}
                  </Link>
                  <div className="text-sm text-slate-500">
                    {s.totalDetections} detections · {s.duration}s · {s.status}
                  </div>
                </div>
                <div className="text-sm text-slate-500">{s.totalAlerts} alerts</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}