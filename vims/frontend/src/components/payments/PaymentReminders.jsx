import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';

const PaymentReminders = () => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch payment reminders
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      // API call to fetch payment reminders
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch payment reminders:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Payment Reminders</h3>
      
      {reminders.length === 0 ? (
        <div className="text-center py-8">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
          <p className="text-gray-600">No outstanding payment reminders</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reminders.map((reminder) => (
            <div key={reminder.id} className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <AlertTriangle className="w-5 h-5 text-orange-500" />
                  <div>
                    <p className="font-medium text-gray-900">{reminder.title}</p>
                    <p className="text-sm text-gray-600">{reminder.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">{reminder.amount}</p>
                  <p className="text-sm text-gray-600">Due: {reminder.dueDate}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PaymentReminders;
