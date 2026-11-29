import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';

export default function History() {
  const { id } = useParams();
  const [sessions, setSessions] = useState([]);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (!id) api.get('/sessions').then(r => setSessions(r.data.sessions)).catch(() => {});
    else api.get(`/sessions/${id}`).then(r => setDetail(r.data)).catch(() => {});
  }, [id]);

  if (id) {
    if (!detail) return <div className="text-slate-500">Loading...</div>;
    return (
      <div className="space-y-4">
        <Link to="/history" className="text-blue-600 text-sm">← Back</Link>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h1 className="text-xl font-bold mb-2">Session Detail</h1>
          <p className="text-sm text-slate-500">
            Started {new Date(detail.session.startedAt).toLocaleString()}
          </p>
          <p className="text-sm text-slate-500">
            Duration {detail.session.duration}s · {detail.session.totalDetections} detections · {detail.session.totalAlerts} alerts
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm overflow-auto">
          <h2 className="font-semibold mb-2">Detections ({detail.detections.length})</h2>
          {detail.detections.length === 0 ? (
            <p className="text-sm text-slate-500">None.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">Time</th><th>Class</th><th>Direction</th>
                  <th>Distance</th><th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {detail.detections.map(d => (
                  <tr key={d._id} className="border-b border-slate-100">
                    <td className="py-1.5">{new Date(d.timestamp).toLocaleTimeString()}</td>
                    <td>{d.objectClass}</td>
                    <td>{d.direction}</td>
                    <td>{d.distanceCategory}</td>
                    <td>{d.riskLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm">
      <h1 className="text-xl font-bold mb-4">Session History</h1>
      {sessions.length === 0 ? (
        <p className="text-slate-500 text-sm">No sessions yet.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {sessions.map(s => (
            <li key={s._id} className="py-3 flex justify-between">
              <div>
                <Link to={`/history/${s._id}`} className="text-blue-600 hover:underline font-medium">
                  {new Date(s.startedAt).toLocaleString()}
                </Link>
                <div className="text-sm text-slate-500">
                  {s.status} · {s.duration}s · {s.totalDetections} detections
                </div>
              </div>
              <div className="text-sm text-slate-500">{s.totalAlerts} alerts</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}