import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import SchedulePage from "@/pages/Schedule";
import AllocationPage from "@/pages/Allocation";
import QuotaPage from "@/pages/Quota";
import AuditPage from "@/pages/Audit";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/schedule" replace />} />
          <Route path="/schedule/*" element={<SchedulePage />} />
          <Route path="/allocation" element={<AllocationPage />} />
          <Route path="/quota" element={<QuotaPage />} />
          <Route path="/audit" element={<AuditPage />} />
        </Route>
      </Routes>
    </Router>
  );
}
