// App.jsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import WastePickupForm from "./User";
import AdminPage from "./Admin";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WastePickupForm />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </Router>
  );
}
