import { useEffect, useState } from "react";
import axios from "axios";
const IconUser = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>);
const IconMail = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-500" viewBox="0 0 20 20" fill="currentColor"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/></svg>);
const IconPhone = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-green-500" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 3.697a1 1 0 01-.194.869L8.8 9.9l-1.342 1.342a12.004 12.004 0 003.416 3.416l1.342-1.342.664.664.664.664.664.664.664.664 1.342 1.342a1 1 0 01.869-.194l3.697.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-1a15 15 0 01-14-14V3z"/></svg>);
const IconLocation = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-red-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>);
const IconLoading = () => (<svg className="animate-spin h-5 w-5 text-blue-500 mr-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>);
const CustomerList = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/customers");
        setCustomers(res.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching customers:", err);
        setError("Failed to fetch customer data. Please check the server connection.");
        setCustomers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomers();
  }, []);
  const renderStatus = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-12 bg-white rounded-xl shadow-lg mt-6">
          <IconLoading />
          <p className="text-xl text-gray-600 font-semibold">Loading Customer Data...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-lg shadow-lg mt-6">
          <p className="font-bold">Data Error</p>
          <p>{error}</p>
        </div>
      );
    }

    if (customers.length === 0) {
      return (
        <div className="flex justify-center items-center py-12 bg-yellow-50 rounded-xl shadow-lg mt-6">
          <p className="text-xl text-gray-600 font-semibold">No customers found.</p>
        </div>
      );
    }
  };
  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-extrabold text-gray-900 border-b-4 border-blue-500 inline-block pb-1">
            Customer Directory
          </h2>
          {/* Example of a professional action button (Placeholder) */}
          <button className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded-xl shadow-md transition duration-200">
            + Add New Customer
          </button>
        </div>

        {loading || error || customers.length === 0 ? (
          renderStatus()
        ) : (
          <div className="bg-white rounded-2xl shadow-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-blue-600">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider rounded-tl-2xl">
                    <div className="flex items-center"><IconUser />Name</div>
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                    <div className="flex items-center"><IconMail />Email</div>
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                    <div className="flex items-center"><IconPhone />Phone</div>
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider rounded-tr-2xl">
                    <div className="flex items-center"><IconLocation />Address</div>
                  </th>
                  {/* Actions Column (Placeholder) */}
                  <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-white uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {customers.map((c, index) => (
                  <tr key={c._id} className={index % 2 === 0 ? 'bg-gray-50 hover:bg-gray-100' : 'bg-white hover:bg-gray-100'}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {c.name || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {c.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {c.phone || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">
                      {c.address || 'Address missing'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {/* Placeholder Action Buttons */}
                      <button className="text-blue-600 hover:text-blue-900 mr-4 transition duration-150">Edit</button>
                      <button className="text-red-600 hover:text-red-900 transition duration-150">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerList;
