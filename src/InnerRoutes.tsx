import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppShell } from "./components/layout/AppShell";
import "./material/setup";
import { Login } from "./pages/Login";
import { Catalog } from "./pages/Catalog";
import { ReadingForm } from "./pages/ReadingForm";
import { PaymentStatus, MockPayment } from "./pages/PaymentStatus";
import { ReadingSession } from "./pages/ReadingSession";
import { HistoryList, HistoryDetail } from "./pages/History";
import { Account } from "./pages/Account";
import { Help } from "./pages/Help";
import { AdminPanel } from "./pages/AdminPanel";

export default function InnerRoutes() {
  return (
    <Routes>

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
        <Route path="/ayuda" element={<Help />} />
        <Route path="/admin" element={<AdminPanel />} />
      </Route>
    </Routes>
  );
}