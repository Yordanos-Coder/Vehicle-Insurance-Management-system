import React, { useState } from 'react';

const CalculatePremium = () => {
  const [vehicleValue, setVehicleValue] = useState('');
  const [vehicleAge, setVehicleAge] = useState('');
  const [driverAge, setDriverAge] = useState('');
  const [coverage, setCoverage] = useState('comprehensive');
  const [result, setResult] = useState(null);

  const calculate = (e) => {
    e.preventDefault();
    const v = parseFloat(vehicleValue) || 0;
    const va = parseFloat(vehicleAge) || 0;
    const da = parseFloat(driverAge) || 0;

    // Simple illustrative formula (replace with business logic later)
    let baseRate = coverage === 'comprehensive' ? 0.03 : 0.015;
    // age factors
    const vehicleAgeFactor = Math.max(0.8, 1 - va * 0.02);
    const driverAgeFactor = da < 25 ? 1.25 : da > 60 ? 1.1 : 1.0;

    const premium = v * baseRate * vehicleAgeFactor * driverAgeFactor;
    setResult(premium.toFixed(2));
  };

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <h2 className="text-2xl font-bold mb-4">Calculate Premium</h2>
      <p className="text-gray-600 mb-6">Enter vehicle and driver details to get an estimated premium.</p>
      <form onSubmit={calculate} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700">Vehicle Value (ETB)</label>
          <input type="number" value={vehicleValue} onChange={(e) => setVehicleValue(e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Vehicle Age (years)</label>
          <input type="number" value={vehicleAge} onChange={(e) => setVehicleAge(e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Driver Age</label>
          <input type="number" value={driverAge} onChange={(e) => setDriverAge(e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Coverage</label>
          <select value={coverage} onChange={(e) => setCoverage(e.target.value)} className="mt-1 block w-full border rounded px-3 py-2">
            <option value="comprehensive">Comprehensive</option>
            <option value="thirdparty">Third Party</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Calculate</button>
          <button type="button" onClick={() => { setResult(null); setVehicleValue(''); setVehicleAge(''); setDriverAge(''); setCoverage('comprehensive'); }} className="px-4 py-2 border rounded">Reset</button>
        </div>

        {result !== null && (
          <div className="mt-4 bg-gray-50 p-4 rounded">
            <p className="text-lg">Estimated Annual Premium:</p>
            <p className="text-2xl font-bold">ETB {result}</p>
          </div>
        )}
      </form>
    </div>
  );
};

export default CalculatePremium;
