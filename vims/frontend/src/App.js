import React, { useState, useEffect, Suspense } from "react";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";

import ModernNavbar from "./components/navigation/ModernNavbar.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Contact from "./pages/Contact.jsx";
import Services from "./pages/Services.jsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.jsx";
import TermsOfService from "./pages/TermsOfService.jsx";
import CookiePolicy from "./pages/CookiePolicy.jsx";
import DashboardAdmin from "./pages/admin/DashboardAdmin.jsx";
import UserManagement from "./pages/admin/UserManagement.jsx";
import AdminNotices from "./pages/admin/AdminNotices.jsx";
import AdminComplaints from "./pages/admin/Complaints.jsx";
import PoliciesAdmin from "./pages/admin/PoliciesAdmin.jsx";
import Profile from "./pages/Profile.jsx";
import AccidentManagement from "./pages/admin/AccidentManagement.jsx";
import AccidentDetail from "./pages/admin/AccidentDetail.jsx";
import ContractDetail from "./pages/admin/ContractDetail.jsx";
import ContractApproval from "./pages/admin/ContractApproval.jsx";
import CompensationPaymentDetail from "./pages/admin/CompensationPaymentDetail.jsx";
import AdminAnalytics from "./pages/admin/AdminAnalytics.jsx";

import StaffDashboard from "./components/staff/StaffDashboard.jsx";
import StaffContractWorkflow from "./pages/staff/StaffContractWorkflow.jsx";
import StaffNoticesPage from "./pages/staff/StaffNotices.jsx";
import StaffClaims from "./pages/staff/StaffClaims.jsx";
import StaffCustomers from "./pages/staff/StaffCustomers.jsx";
import StaffReports from "./pages/staff/StaffReports.jsx";
import ContractBrowser from "./pages/staff/ContractBrowser.jsx";
import PaymentReminderManagement from "./pages/staff/PaymentReminderManagement.jsx";

import CustomerDashboard from "./components/customer/CustomerDashboard.jsx";
import ReportAccident from "./components/customer/AccidentReport.jsx";
import NewComplaint from "./pages/customer/NewComplaint.jsx";
import MyComplaints from "./pages/customer/MyComplaints.jsx";
import MakePayment from "./pages/customer/MakePayment.jsx";
import PaymentHistory from "./pages/customer/PaymentHistory.jsx";
import PaymentCenter from "./pages/customer/PaymentCenter.jsx";
import PaymentReminders from "./pages/customer/PaymentReminders.jsx";
import PaymentManagement from "./pages/staff/PaymentManagement.jsx";
import ChapaPaymentForm from "./components/payments/ChapaPaymentForm.jsx";
import PaymentSuccess from "./pages/customer/PaymentSuccess.jsx";
import PaymentFailed from "./pages/customer/PaymentFailed.jsx";
import TestPayment from "./pages/customer/TestPayment.jsx";
import TestReceipt from "./pages/customer/TestReceipt.jsx";
import ReceiptDashboard from "./pages/customer/ReceiptDashboard.jsx";
import SecurePayment from "./pages/customer/SecurePayment.jsx";
import MyContracts from "./pages/customer/MyContracts.jsx";
import PremiumPayment from "./pages/customer/PremiumPayment.jsx";
import CalculatePremium from "./pages/customer/CalculatePremium.jsx";

import Policies from "./components/policies/PolicyList.jsx";
import CreateContract from "./pages/customer/CreateContract.jsx";
import ContractWorkflow from "./pages/customer/ContractWorkflow.jsx";
import ClaimsManagement from "./pages/customer/ClaimsManagement.jsx";
import MyPolicies from "./pages/admin/MyPolicies.jsx";
import PolicyManagement from "./pages/admin/PolicyManagement.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import DashboardLayout from "./components/layout/DashboardLayout.jsx";
import Footer from "./pages/Footer.jsx";
import ErrorBoundary from './ErrorBoundary';

const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      <p className="mt-4 text-gray-600">Loading...</p>
    </div>
  </div>
);
const ProtectedRoute = ({ user, requiredRole, children }) => {
  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole)
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  return children;
};

export default function App() {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const savedUser = localStorage.getItem("userInfo");
    const token = localStorage.getItem("token");
    if (savedUser && token) {
      try {
        setAuth(JSON.parse(savedUser));
      } catch (err) {
        console.error("Error parsing user info:", err);
        localStorage.clear();
      }
    }
    const timer = setTimeout(() => setLoading(false), 200);
    return () => clearTimeout(timer);
  }, []);

  const handleSetAuth = React.useCallback((userData) => {
    setAuth(userData);
    try { localStorage.setItem("userInfo", JSON.stringify(userData)); } catch (e) {}
  }, []);

  const logout = React.useCallback(() => {
    try { localStorage.clear(); } catch (e) {}
    setAuth(null);

    window.location.href = "/login";
  }, []);
  const router = React.useMemo(() => createBrowserRouter([

    {
      path: "/",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <Home />
          </div>
        </>
      ),
    },
    {
      path: "/about",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <About />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/services",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <Services />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/contact",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <Contact />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/privacy",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <PrivacyPolicy />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/terms",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <TermsOfService />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/cookies",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <CookiePolicy />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/policies",
      element: (
        <>
          <ModernNavbar user={auth} logout={logout} />
          <div className="mt-20">
            <Policies />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/get-quote",
      element: auth ? (
        <Navigate to="/customer/create-contract" replace />
      ) : (
        <Navigate to="/login" replace />
      ),
    },
    {
      path: "/claims",
      element: auth ? (
        <Navigate to="/customer/claims" replace />
      ) : (
        <Navigate to="/login" replace />
      ),
    },
    {
      path: "/login",
      element: auth ? (
        <Navigate to={`/${auth.role}/dashboard`} replace />
      ) : (
        <>
          <ModernNavbar />
          <div className="mt-20">
            <Login setAuth={handleSetAuth} />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/register",
      element: auth ? (
        <Navigate to={`/${auth.role}/dashboard`} replace />
      ) : (
        <>
          <ModernNavbar />
          <div className="mt-20">
            <Register setAuth={handleSetAuth} />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/forgot-password",
      element: (
        <>
          <ModernNavbar />
          <div className="mt-20">
            <ForgotPassword />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/reset-password/:token",
      element: (
        <>
          <ModernNavbar />
          <div className="mt-20">
            <ResetPassword />
          </div>
          <Footer />
        </>
      ),
    },
    {
      path: "/admin/dashboard",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <DashboardAdmin user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/users",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <UserManagement user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/profile",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <Profile user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/profile",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <Profile user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/profile",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <Profile user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/notices",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <AdminNotices user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/policies",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            {/* Lazy admin policies manager */}
            <React.Suspense fallback={<LoadingSpinner />}>
              <PoliciesAdmin user={auth} />
            </React.Suspense>
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/policy-management",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <PolicyManagement user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/complaints",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <AdminComplaints user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/contracts",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <ContractApproval user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/accidents",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <AccidentManagement user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/accidents/:id",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <AccidentDetail user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/contracts/:id",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <ContractDetail user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/compensation-payments/:id",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <CompensationPaymentDetail user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/admin/analytics",
      element: (
        <ProtectedRoute user={auth} requiredRole="admin">
          <DashboardLayout user={auth} logout={logout}>
            <AdminAnalytics user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/dashboard",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <StaffDashboard user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/contracts",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <StaffContractWorkflow user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/contracts-browser",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <ContractBrowser user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/claims",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <StaffClaims user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/customers",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <StaffCustomers user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/reports",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <StaffReports user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/payments",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <PaymentManagement user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/payment-reminders",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <PaymentReminderManagement user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/staff/notices",
      element: (
        <ProtectedRoute user={auth} requiredRole="staff">
          <DashboardLayout user={auth} logout={logout}>
            <StaffNoticesPage />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/dashboard",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <CustomerDashboard user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/claims/report",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <ReportAccident user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },

    {
      path: "/customer/calculate-premium",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <CalculatePremium user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },

    {
      path: "/customer/my-policies",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <MyPolicies user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/contracts/create",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <CreateContract user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/contract-workflow",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <ContractWorkflow user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/contracts",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <MyContracts user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments/make",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <MakePayment user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments/history",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <PaymentHistory user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <PaymentCenter user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payment-reminders",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <PaymentReminders user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments/premium/:contractId",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <PremiumPayment user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments/pay/:contractId",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <ChapaPaymentForm user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payment-success/:paymentId?",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <PaymentSuccess user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payment-failed",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <PaymentFailed user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments/:paymentTransactionId",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <SecurePayment user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payments/test",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <TestPayment user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/receipt/test",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <TestReceipt user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payment-success/:paymentId?",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <PaymentSuccess user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/payment-failed",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <PaymentFailed user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/receipts",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <ReceiptDashboard user={auth} />
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/complaints",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <MyComplaints user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/complaints/new",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <NewComplaint user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/customer/claims",
      element: (
        <ProtectedRoute user={auth} requiredRole="customer">
          <DashboardLayout user={auth} logout={logout}>
            <ClaimsManagement user={auth} />
          </DashboardLayout>
        </ProtectedRoute>
      ),
    },
    {
      path: "/dashboard",
      element: auth ? (
        <Navigate to={`/${auth.role}/dashboard`} replace />
      ) : (
        <Navigate to="/login" replace />
      ),
    },
    { path: "*", element: <Navigate to="/" replace /> },
  ]), [auth, logout, handleSetAuth]);

  if (loading) return <LoadingSpinner />;

  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingSpinner />}>
        <RouterProvider router={router} />
      </Suspense>
    </ErrorBoundary>
  );
}
