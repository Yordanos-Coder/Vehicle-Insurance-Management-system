import React, { useEffect, useState } from "react";
import { getVehicles } from "../service/api";

const Vehicle = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getVehicles();
        setVehicles(res.data || []);
      } catch (err) {
        console.error(err);
        alert("Failed to load vehicles");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="card center">Loading vehicles...</div>;

  return (
    <div>
      <h2>Vehicles</h2>
      <div className="card">
        <table className="table">
          <thead>
            <tr><th>Reg No</th><th>Owner</th><th>Type</th><th>Model</th></tr>
          </thead>
          <tbody>
            {vehicles.length === 0 ? (
              <tr><td colSpan="4" className="center">No vehicles</td></tr>
            ) : vehicles.map(v => (
              <tr key={v._id || v.id}>
                <td>{v.regNumber || "-"}</td>
                <td>{v.ownerName || "-"}</td>
                <td>{v.type || "-"}</td>
                <td>{v.model || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Vehicle;
