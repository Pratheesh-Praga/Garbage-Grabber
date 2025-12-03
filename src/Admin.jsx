// Admin.jsx
import React, { useState, useEffect } from "react";
import { collection, query, orderBy, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { db, auth } from "./firebase";

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusDropdown, setStatusDropdown] = useState(null);

  const ADMIN_EMAIL = "pratheeshpraga@gmail.com"; 

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) setIsLoggedIn(true);
      else setIsLoggedIn(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    const fetchRequests = async () => {
      setLoading(true);
      try {
        const q = query(collection(db, "wasteRequests"), orderBy("timestamp", "desc"));
        const querySnapshot = await getDocs(q);
        const data = [];
        querySnapshot.forEach((d) => {
          data.push({ id: d.id, ...d.data() });
        });
        setRequests(data);
      } catch (err) {
        console.error("Fetch requests error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, [isLoggedIn]);

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, ADMIN_EMAIL, passwordInput);
      setIsLoggedIn(true);
    } catch (err) {
      alert("Incorrect password!");
      console.error(err);
    }
  };

  const handleStatusChange = async (reqId, newStatus, reqData) => {
    try {
      await updateDoc(doc(db, "wasteRequests", reqId), { status: newStatus });

      // WhatsApp message
      const phone = `91${reqData.contact}`;
      let message = "";

      if (newStatus === "Confirmed") {
        message = `Thanks for contacting Garbage-Grabber. Your Order number: ${reqData.orderId}. We've received your request for the pickup. Pickup Date and Time: ${reqData.pickupDate} ${reqData.pickupTime}. We will contact you at the time of pick up.`;
      } else if (newStatus === "Declined") {
        message = `Thanks for contacting Garbage-Grabber. Your Order number: ${reqData.orderId}. Unfortunately your request was denied. For further queries, please feel free to contact us.`;
      }

      const waLink = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      window.open(waLink, "_blank");

      setStatusDropdown(null);

      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: newStatus } : r))
      );
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this request?")) {
      try {
        await deleteDoc(doc(db, "wasteRequests", id));
        setRequests(requests.filter((r) => r.id !== id));
      } catch (err) {
        console.error("Delete error:", err);
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <div style={{ textAlign: "center", marginTop: "200px", color: "green" }}>
        <h2>Admin Login</h2>
        <input
          type="password"
          placeholder="Enter Admin Password"
          value={passwordInput}
          onChange={(e) => setPasswordInput(e.target.value)}
          style={{ padding: "10px", borderRadius: "6px" }}
        />
        <br /><br />
        <button onClick={handleLogin} style={{ padding: "10px 20px", borderRadius: "6px" }}>Login</button>
      </div>
    );
  }

  if (loading) return <p style={{ color: "white", textAlign: "center" }}>Loading requests...</p>;

  return (
    <div style={{ position: "relative", padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <button
        onClick={async () => {
          await signOut(auth);
          setIsLoggedIn(false);
        }}
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          padding: "8px 12px",
          borderRadius: "10px",
          background: "#2e9f2cff",
          color: "#fff",
          border: "none",
          cursor: "pointer",
        }}
      >
        Sign Out
      </button>

      <h1 style={{ color: "#07df32ff", marginBottom: "20px" }}>Trash Requests</h1>
      <div style={{ display: "grid", gap: "20px", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
        {requests.map(req => (
          <div key={req.id} style={{ background: "#111", color: "#fff", padding: "15px", borderRadius: "12px", boxShadow: "0 0 10px #00ff80" }}>
            <span style={{ color: "#abababff", fontSize: "0.75em" }}>#{req.orderId}</span>
            <h3 style={{ fontSize: "28px", color: "#ffffffff", marginBottom: "5px" }}>{req.name}</h3>
            <p><b><span style={{ color: "rgba(0, 255, 128, 1)" }}>Address:</span></b> {req.address}</p>
            <p><b><span style={{ color: "#00ff80" }}>Contact number:</span></b> {req.contact}</p>
            <p><b><span style={{ color: "#00ff80" }}>Alternate contact number:</span></b> {req.altContact}</p>
            <p><b><span style={{ color: "#00ff80" }}>E-mail ID:</span></b> {req.email}</p>
            <p><b><span style={{ color: "#00ff80" }}>Category:</span></b> {req.category}</p>
            <p><b><span style={{ color: "#00ff80" }}>Waste type:</span></b> {req.wasteType}</p>
            {req.wasteType === "Segregated" && req.classification && <p><b><span style={{ color: "#00ff80" }}>Classification:</span></b> {Array.isArray(req.classification) ? req.classification.join(", ") : req.classification}</p>}
            <p><b><span style={{ color: "#00ff80" }}>Weight:</span></b> {req.weight} {req.weightUnit}</p>
            <p><b><span style={{ color: "#00ff80" }}>Attachment:</span></b>{" "}{req.attachmentName || "None"}</p>
            <p><b><span style={{ color: "#00ff80" }}>Pickup date:</span></b> {req.pickupDate} | <b><span style={{ color: "#00ff80" }}>Time:</span></b> {req.pickupTime}</p>
            {req.location && (
              <p>
                <b><span style={{ color: "#00ff80" }}>Location:</span></b>{" "}
                <a
                  href={`https://www.google.com/maps?q=${req.location.lat},${req.location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#fafafaff" }}
                >
                  View Map
                </a>
              </p>
            )}

            <p style={{ fontSize: "12px", color: "#aaa" }}>Submitted: {req.timestamp ? new Date(req.timestamp).toLocaleString() : "Unknown"}</p>

            <button
              onClick={() => setStatusDropdown(statusDropdown === req.id ? null : req.id)}
              style={{
                marginTop: "10px",
                padding: "8px 12px",
                background: req.status === "Confirmed" ? "green" : req.status === "Declined" ? "red" : "grey",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                color: "#fff",
                width: "100%",
              }}
            >
              Order Status: {req.status ? req.status : "Pending"}
            </button>

            {statusDropdown === req.id && (
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "8px" }}>
                <button
                  onClick={() => handleStatusChange(req.id, "Confirmed", req)}
                  style={{
                    flex: 1,
                    marginRight: "5px",
                    padding: "6px",
                    background: "green",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Confirm Order
                </button>
                <button
                  onClick={() => handleStatusChange(req.id, "Declined", req)}
                  style={{
                    flex: 1,
                    marginLeft: "5px",
                    padding: "6px",
                    background: "red",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Decline Order
                </button>
              </div>
            )}

            <button
              onClick={() => handleDelete(req.id)}
              style={{
                marginTop: "10px",
                padding: "8px 12px",
                background: "red",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                color: "#fff",
                width: "100%",
              }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
