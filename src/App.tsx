import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppShell } from "./components/layout/AppShell";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { Catalog } from "./pages/Catalog";
import { ReadingForm } from "./pages/ReadingForm";
import { PaymentStatus, MockPayment } from "./pages/PaymentStatus";
import { ReadingSession } from "./pages/ReadingSession";
import { HistoryList, HistoryDetail } from "./pages/History";
import { Account } from "./pages/Account";
import { AdminPanel } from "./pages/AdminPanel";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/pago/estado" element={<PaymentStatus />} />
        <Route path="/pago/mock" element={<MockPayment />} />
        <Route path="/lecturas" element={<Catalog />} />
        <Route path="/lecturas/:typeId" element={<ReadingForm />} />
        <Route path="/lecturas/tirada/:orderId" element={<ReadingSession />} />
        <Route path="/historial" element={<HistoryList />} />
        <Route path="/historial/:readingId" element={<HistoryDetail />} />
        <Route path="/cuenta" element={<Account />} />
        <Route path="/admin" element={<AdminPanel />} />
      </Route>
    </Routes>
  );
}