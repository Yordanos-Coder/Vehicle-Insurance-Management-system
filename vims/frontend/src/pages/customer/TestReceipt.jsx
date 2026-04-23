import React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Download, Printer, Mail, FileText } from 'lucide-react';

const TestReceipt = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const paymentId = searchParams.get('paymentId');
  const amount = searchParams.get('amount') || '5000';
  const contractNumber = searchParams.get('contract') || 'TEST-CONTRACT';
  const receiptNumber = `RCP-TEST-${Date.now().toString().slice(-6)}`;
  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    alert('Test Download\n\nThis is a test receipt.\nIn production, this would download a PDF file.');
  };

  const handleEmail = () => {
    alert('Test Email\n\nThis is a test receipt.\nIn production, this would email the receipt to your registered email address.');
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header Actions */}
        <div className="flex justify-between items-center mb-6 print:hidden">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={handleDownload}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>
            
            <button
              onClick={handlePrint}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            
            <button
              onClick={handleEmail}
              className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
            >
              <Mail className="w-4 h-4" />
              <span>Email</span>
            </button>
          </div>
        </div>

        {/* Test Mode Banner */}
        <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 mb-6 rounded-r-lg print:hidden">
          <div className="flex items-center">
            <FileText className="w-5 h-5 text-yellow-700 mr-2" />
            <div>
              <p className="text-sm font-medium text-yellow-800">
                Test Receipt - This is a simulation
              </p>
              <p className="text-xs text-yellow-700 mt-1">
                This is a test receipt for demonstration purposes. No real payment was processed.
              </p>
            </div>
          </div>
        </div>

        {/* Receipt */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="p-8">
            {/* Header */}
            <div className="text-center mb-8 border-b-2 border-gray-200 pb-6">
              <div className="flex items-center justify-center mb-4">
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mr-4">
                  <span className="text-white font-bold text-xl">A</span>
                </div>
                <div className="text-left">
                  <h1 className="text-3xl font-bold text-gray-900">AVIMS</h1>
                  <p className="text-sm text-gray-600">Abay Vehicle Insurance Management System</p>
                </div>
              </div>
              <div className="text-sm text-gray-600">
                <p>📍 Addis Ababa, Ethiopia</p>
                <p>📞 +251-11-123-4567 | ✉️ info@avims.et</p>
                <p>🌐 www.avims.et</p>
              </div>
            </div>

            {/* Receipt Title */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">PAYMENT RECEIPT</h2>
              <div className="inline-block bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium">
                ✅ PAYMENT CONFIRMED
              </div>
            </div>

            {/* Receipt Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="space-y-3">
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Receipt Number:</span>
                  <span className="font-mono font-semibold">{receiptNumber}</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Payment Date:</span>
                  <span className="font-semibold">{currentDate}</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Payment Time:</span>
                  <span className="font-semibold">{currentTime}</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Transaction ID:</span>
                  <span className="font-mono text-sm">{paymentId?.slice(-12) || 'TEST-123456'}</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Contract Number:</span>
                  <span className="font-semibold">{contractNumber}</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Customer Name:</span>
                  <span className="font-semibold">Test Customer</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Payment Method:</span>
                  <span className="font-semibold">Test Payment (Chapa Simulation)</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Status:</span>
                  <span className="font-semibold text-green-600">✅ COMPLETED</span>
                </div>
              </div>
            </div>

            {/* Payment Amount */}
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <div className="text-center">
                <p className="text-gray-600 mb-2">Amount Paid</p>
                <p className="text-4xl font-bold text-green-600">{parseFloat(amount).toLocaleString()} ETB</p>
                <p className="text-sm text-gray-500 mt-2">Ethiopian Birr</p>
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Make & Model:</span>
                  <span className="font-semibold">Test Vehicle Model</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Plate Number:</span>
                  <span className="font-semibold">TEST-123</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Policy Type:</span>
                  <span className="font-semibold">Comprehensive Insurance</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-600">Coverage Period:</span>
                  <span className="font-semibold">12 Months</span>
                </div>
              </div>
            </div>

            {/* Terms & Conditions */}
            <div className="mb-8 text-xs text-gray-500">
              <h4 className="font-semibold mb-2">Terms & Conditions:</h4>
              <ul className="space-y-1 list-disc list-inside">
                <li>This receipt serves as proof of payment for the insurance premium.</li>
                <li>Coverage begins immediately upon payment confirmation.</li>
                <li>Policy documents will be sent to your registered email address.</li>
                <li>For claims and inquiries, contact our customer service.</li>
                <li>This is a test receipt for demonstration purposes only.</li>
              </ul>
            </div>

            {/* Footer with Stamp and Signature */}
            <div className="border-t-2 border-gray-200 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Company Stamp */}
                <div className="text-center">
                  <div className="inline-block border-4 border-blue-600 rounded-full p-6 mb-3">
                    <div className="text-center">
                      <div className="text-lg font-bold text-blue-600">AVIMS</div>
                      <div className="text-xs text-blue-600">OFFICIAL STAMP</div>
                      <div className="text-xs text-blue-600">{currentDate}</div>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Company Stamp</p>
                </div>

                {/* Authorized Signature */}
                <div className="text-center">
                  <div className="mb-4">
                    <div className="text-2xl font-script text-blue-600 mb-2" style={{fontFamily: 'cursive'}}>
                      Yordanos Enawgaw
                    </div>
                    <div className="border-b-2 border-gray-400 w-48 mx-auto mb-2"></div>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Authorized Signature</p>
                  <p className="text-xs text-gray-500">yordi@coder</p>
                  <p className="text-xs text-gray-500">System Administrator</p>
                </div>
              </div>
            </div>

            {/* QR Code Placeholder */}
            <div className="text-center mt-8 pt-6 border-t border-gray-200">
              <div className="inline-block border-2 border-gray-300 p-4 rounded">
                <div className="w-16 h-16 bg-gray-200 flex items-center justify-center text-xs text-gray-500">
                  QR CODE
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">Scan for verification</p>
            </div>

            {/* Footer Note */}
            <div className="text-center mt-6 text-xs text-gray-400">
              <p>This receipt was generated electronically and is valid without physical signature.</p>
              <p>For verification, visit www.avims.et or call +251-11-123-4567</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestReceipt;