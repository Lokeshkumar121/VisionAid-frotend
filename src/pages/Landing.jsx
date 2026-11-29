import React from 'react';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="max-w-4xl mx-auto px-6 py-20">
        <h1 className="text-5xl font-bold mb-4">VisionAid</h1>
        <p className="text-xl text-slate-300 mb-8">
          AI-powered navigation assistant for visually impaired users.
        </p>
        <div className="grid md:grid-cols-3 gap-4 mb-12">
          {[
            ['Object Detection', 'Real-time detection of people, chairs, tables and more using YOLO.'],
            ['Direction & Distance', 'Know if obstacles are ahead, left, or right and how close.'],
            ['Voice Guidance', 'English and Hindi voice alerts for hands-free awareness.'],
          ].map(([t, d]) => (
            <div key={t} className="bg-slate-800 p-5 rounded-lg">
              <h3 className="font-semibold text-lg mb-2">{t}</h3>
              <p className="text-slate-300 text-sm">{d}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-4">
          <Link to="/auth" className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold">Get Started</Link>
          <Link to="/auth?mode=login" className="border border-slate-600 hover:bg-slate-800 px-6 py-3 rounded-lg font-semibold">Login</Link>
        </div>
        <p className="text-slate-400 text-sm mt-12 max-w-2xl">
          VisionAid is an assistive prototype. It does not replace a white cane, guide dog,
          or mobility training. Camera frames are processed but not stored — only detection
          events are saved for your history.
        </p>
      </div>
    </div>
  );
}