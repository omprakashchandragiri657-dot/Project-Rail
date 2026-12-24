import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const TrainSearch = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Train Search</h1>
        <Link to="/" className="text-sm text-blue-600 hover:text-blue-700">
          ← Back to Home
        </Link>
      </div>

      <Card>
        <Card.Body className="p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Search Coming Soon</h2>
          <p className="text-slate-600 mb-6">
            Train search results page will display available trains for your selected route and date.
          </p>
          <Link to="/" className="Button-primary">
            <Button variant="primary">Return to Home</Button>
          </Link>
        </Card.Body>
      </Card>
    </div>
  );
};

export default TrainSearch;