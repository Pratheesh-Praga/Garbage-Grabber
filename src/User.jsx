// User.jsx
import React, { useState, useRef, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { GoogleMap, Marker, useLoadScript, StandaloneSearchBox } from "@react-google-maps/api";
import { collection, addDoc } from "firebase/firestore";
import { db } from "./firebase";
import "./WastePickupForm.css";

function generateOrderId() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `GG-TPR-${yyyy}${mm}${dd}${hh}${min}${ss}`;
}

export default function WastePickupForm() {
  const [page, setPage] = useState(1);
  const [showMap, setShowMap] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [altContact, setAltContact] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("");
  const [wasteType, setWasteType] = useState("");
  const [subType, setSubType] = useState([]);
  const [weight, setWeight] = useState("");
  const [weightUnit, setWeightUnit] = useState("Kg");
  const [pickupDate, setPickupDate] = useState(null);
  const [pickupTime, setPickupTime] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [confirmedLocation, setConfirmedLocation] = useState(null);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [previewURL, setPreviewURL] = useState(null);

  // per-field error messages (page1 + page2)
  const [errors, setErrors] = useState({
    name: "",
    address: "",
    contact: "",
    altContact: "",
    email: "",
    category: "",
    wasteType: "",
    classification: "",
    weight: "",
    pickupDate: "",
    pickupTime: "",
    location: "",
  });

  const searchBoxRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!attachmentFile) {
      setPreviewURL(null);
      return;
    }
    const url = URL.createObjectURL(attachmentFile);
    setPreviewURL(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreviewURL(null);
    };
  }, [attachmentFile]);

  const { isLoaded } = useLoadScript({
    // keep your key as-is
    googleMapsApiKey: "AIzaSyD5ZJl7YSdlBkpIby7QDlXNRrAVjY2gOio",
    libraries: ["places"],
  });

  const handleMapClick = (e) => {
    setSelectedLocation({ lat: e.latLng.lat(), lng: e.latLng.lng() });
  };

  const handleConfirmLocation = () => {
    if (selectedLocation) {
      setConfirmedLocation(selectedLocation);
      // clear any location error
      setErrors((p) => ({ ...p, location: "" }));
      alert("Location confirmed!");
      setShowMap(false);
    } else {
      alert("Select a location first!");
    }
  };

  const handlePlacesChanged = () => {
    const places = searchBoxRef.current.getPlaces();
    if (!places || !places.length) return;
    const place = places[0];
    const location = {
      lat: place.geometry.location.lat(),
      lng: place.geometry.location.lng(),
    };
    setSelectedLocation(location);
    if (mapRef.current && mapRef.current.panTo) mapRef.current.panTo(location);
  };

  // ------------------ VALIDATION HELPERS ------------------

  // simple email regex (covers standard formats)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function clearError(field) {
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validatePage1() {
    const newErrors = {
      name: "",
      address: "",
      contact: "",
      altContact: "",
      email: "",
      category: "",
      wasteType: "",
      classification: "",
      weight: "",
      pickupDate: "",
      pickupTime: "",
      location: "",
    };

    // 1. Name: required, min 2, only letters & spaces, max 35
    const nameTrim = name.trim();
    if (!nameTrim) {
      newErrors.name = "Name is required.";
    } else if (nameTrim.length < 2) {
      newErrors.name = "Name must be at least 2 characters.";
    } else if (nameTrim.length > 35) {
      newErrors.name = "Name cannot exceed 35 characters.";
    } else if (!/^[A-Za-z ]+$/.test(nameTrim)) {
      newErrors.name = "Name can contain only alphabets and spaces (no numbers or special characters allowed).";
    }

    // 2. Address: required, min 5
    const addressTrim = address.trim();
    if (!addressTrim) {
      newErrors.address = "Address is required.";
    } else if (addressTrim.length < 5) {
      newErrors.address = "Address must be at least 5 characters long.";
    }

    // 3. Contact: required, exactly 10 digits
    if (!/^\d{10}$/.test(contact)) {
      newErrors.contact = "Please enter a valid mobile number.";
    }

    // 4. Alt contact: optional, if provided must be 10 digits
    if (altContact && altContact.trim() !== "" && !/^\d{10}$/.test(altContact)) {
      newErrors.altContact = "Please enter a valid mobile number or leave it blank.";
    }

    // 5. Email: optional; if provided must be valid
    if (email && email.trim() !== "" && !emailRegex.test(email.trim())) {
      newErrors.email = "Please enter a valid e-mail address.";
    }

    // 6. Category: required
    if (!category) {
      newErrors.category = "Please choose your category.";
    }

    // 7. location: must be confirmedLocation (user must confirm in map)
    if (!confirmedLocation) {
      newErrors.location = "Please select and confirm a pickup location on the map.";
    }

    setErrors(newErrors);

    // return true only if all page1 errors are empty
    return !newErrors.name && !newErrors.address && !newErrors.contact && !newErrors.altContact && !newErrors.email && !newErrors.category && !newErrors.location;
  }

  function validatePage2() {
    const newErrors = { ...errors }; // start from existing and replace relevant keys
    // reset related errors
    newErrors.wasteType = "";
    newErrors.classification = "";
    newErrors.weight = "";
    newErrors.pickupDate = "";
    newErrors.pickupTime = "";
    newErrors.location = "";

    // 8. Waste Type required
    if (!wasteType) {
      newErrors.wasteType = "Please let us know whether the waste is Segregated or Not-Segregated.";
    }

    // 9. Classification required only for Segregated
    if (wasteType === "Segregated") {
      if (!subType || subType.length === 0) {
        newErrors.classification = "Please choose the type of trash you want to dispose.";
      }
    }

    // 10. Weight: required, number >= 1
    if (weight === "" || weight === null || isNaN(weight)) {
      newErrors.weight = "Please provide a rough weight estimation.";
    } else if (Number(weight) < 1) {
      newErrors.weight = "Weight must be at least 1 (no zero or negative values).";
    }

    // 11 + 12. Pickup date & time: required; combined datetime must be in future
    if (!pickupDate) {
      newErrors.pickupDate = "Please select a pickup date.";
    }
    if (!pickupTime) {
      newErrors.pickupTime = "Please select a pickup time.";
    }

    if (pickupDate && pickupTime) {
      // combine date + time into a single Date object
      const d = new Date(pickupDate);
      const t = new Date(pickupTime);
      const combined = new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate(),
        t.getHours(),
        t.getMinutes(),
        t.getSeconds()
      );

      const now = new Date();
      if (!(combined > now)) {
        newErrors.pickupDate = "Pickup date cannot be in past.";
        newErrors.pickupTime = "Pickup time cannot be in past.";
      }
    }

    setErrors(newErrors);

    // return true if all relevant errors are empty
    return !newErrors.wasteType && !newErrors.classification && !newErrors.weight && !newErrors.pickupDate && !newErrors.pickupTime;
  }

  // ------------------ SUBMIT ------------------

  const handleSubmit = async () => {
    // double-check both pages are valid
    const p1 = validatePage1();
    const p2 = validatePage2();
    if (!p1 || !p2) {
      // do not submit
      return;
    }

    const orderId = generateOrderId();

    try {
      await addDoc(collection(db, "wasteRequests"), {
        orderId,
        name,
        address,
        contact,
        altContact: altContact || "----",
        email: email || "----",
        category: category || "----",
        wasteType,
        classification: subType,
        weight,
        weightUnit: weightUnit || "Kg",
        pickupDate: pickupDate ? pickupDate.toLocaleDateString() : "",
        pickupTime: pickupTime ? pickupTime.toLocaleTimeString() : "",
        location: confirmedLocation,
        attachmentName: attachmentFile ? attachmentFile.name : "N/A",
        timestamp: new Date().toISOString(),
        status: "Pending",
      });

      alert(`Your request has been submitted! Order ID: ${orderId}`);

      // reset form
      setPage(1);
      setName("");
      setAddress("");
      setContact("");
      setAltContact("");
      setEmail("");
      setCategory("");
      setWasteType("");
      setSubType([]);
      setWeight("");
      setWeightUnit("Kg");
      setPickupDate(null);
      setPickupTime(null);
      setSelectedLocation(null);
      setConfirmedLocation(null);
      setAttachmentFile(null);
      setPreviewURL(null);
      setErrors({
        name: "",
        address: "",
        contact: "",
        altContact: "",
        email: "",
        category: "",
        wasteType: "",
        classification: "",
        weight: "",
        pickupDate: "",
        pickupTime: "",
        location: "",
      });
    } catch (err) {
      console.error("Submit error:", err);
      alert("Submit error: " + (err.message || err));
    }
  };

  // ------------------ RENDER ------------------

  return (
    <div className="form-container">
      {/* Background Video */}
      <video autoPlay loop muted className="bg-video">
        <source src="/bg.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div className="form-box">
        <h1 className="form-title">Trash Pickup Request</h1>

        {/* ---------------- PAGE 1 ---------------- */}
        {page === 1 && (
          <>
            <label className="form-label">Please enter your name here :</label>
            {errors.name && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.name}</div>}

            <input
              className="form-input"
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                // allow only letters and spaces; enforce max length
                if (/^[A-Za-z ]*$/.test(val) && val.length <= 35) {
                  setName(val);
                  clearError("name");
                }
              }}
            />

            <label className="form-label">Please enter your address here :</label>
            {errors.address && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.address}</div>}

            <textarea
              className="form-textarea"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                clearError("address");
              }}
            />

            <label className="form-label">Please enter your contact number here :</label>
            {errors.contact && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.contact}</div>}

            <div className="input-with-prefix">
              <span>+91</span>
              <input
                type="text"
                value={contact}
                maxLength={10}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d*$/.test(val)) 
                    setContact(val)
                    if (val.length === 10){
                      clearError("contact")};
                }}
              />
            </div>

            <label className="form-label">Please enter your alternate contact number here :</label>
            {errors.altContact && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.altContact}</div>}

            <div className="input-with-prefix">
              <span>+91</span>
              <input
                type="text"
                value={altContact}
                maxLength={10}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d*$/.test(val)) setAltContact(val);
                }}
              />
            </div>

            <label className="form-label">Please enter your e-mail address here :</label>
            {errors.email && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.email}</div>}

            <input
              className="form-input"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("email");
              }}
            />

            <label className="form-label">Please choose your category:</label>
            {errors.category && (
              <p style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.category}</p>
            )}
            <div className="category-container">
              <div>
                <label>
                  <input
                    type="radio"
                    value="Residential Householder"
                    checked={category === "Residential Householder"}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError("category");
                    }}
                  />
                  Residential Householder (Individual homes / Small residential unit)
                </label>
              </div>

              <div>
                <label>
                  <input
                    type="radio"
                    value="Gated Community / Housing Society"
                    checked={category === "Gated Community / Housing Society"}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError("category");
                    }}
                  />
                  Gated Community / Housing Society (Apartments / Estate with centralized waste points)
                </label>
              </div>

              <div>
                <label>
                  <input
                    type="radio"
                    value="Small-Scale Business / Industry"
                    checked={category === "Small-Scale Business / Industry"}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError("category");
                    }}
                  />
                  Small-Scale Business / Industry (Workshop / Small factory / Shop)
                </label>
              </div>

              <div>
                <label>
                  <input
                    type="radio"
                    value="Large-Scale Industry / Commercial Establishment "
                    checked={category === "Large-Scale Industry / Commercial Establishment "}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError("category");
                    }}
                  />
                  Large-Scale Industry / Commercial Establishment (Factory / Warehouse / Corporate office)
                </label>
              </div>

              <div>
                <label>
                  <input
                    type="radio"
                    value="Public / Government Institution "
                    checked={category === "Public / Government Institution "}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError("category");
                    }}
                  />
                  Public / Government Institution (School / Hospital / Municipal body / Government building)
                </label>
              </div>
            </div>

            <label className="form-label">Please enter your pickup location here :</label>
            {errors.location && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.location}</div>}

            <button
              className="btn btn-green"
              onClick={() => {
                setShowMap(true);
                // clear location errors when opening map
                setErrors((p) => ({ ...p, location: "" }));
              }}
            >
              Select Location 📍
            </button>

            <button
              className="btn btn-white"
              style={{ marginTop: "20px" }}
              onClick={() => {
                if (validatePage1()) {
                  setPage(2);
                }
              }}
            >
              Next Page ➡️
            </button>
          </>
        )}

        {/* ---------------- PAGE 2 ---------------- */}
        {page === 2 && (
          <>
            <label
              className="form-label"
              style={{ textAlign: "center", fontSize: "26px", marginTop: "20px" }}
            >
              Is this waste segregated?
            </label>
            {errors.wasteType && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.wasteType}</div>}

            <div style={{ display: "flex", gap: "10px", marginBottom: "8px", justifyContent: "center" }}>
              <button
                onClick={() => {
                  setWasteType("Not-Segregated");
                  setSubType([]);
                  clearError("wasteType");
                  clearError("classification");
                }}
                className={`type-btn ${wasteType === "Not-Segregated" ? "active" : ""}`}
              >
                No, Not-Segregated
              </button>

              <button
                onClick={() => {
                  setWasteType("Segregated");
                  setSubType([]);
                  clearError("wasteType");
                }}
                className={`type-btn ${wasteType === "Segregated" ? "active" : ""}`}
              >
                Yes, It's Segregated
              </button>
            </div>

            {/* Segregation classifications */}
            {wasteType === "Segregated" && (
              <>
                <label className="form-label"> Please pick a classification :</label>
                {errors.classification && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.classification}</div>}

                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "8px" }}>
                  {[
                    "Bio-Waste (Medical)",
                    "Electronic Waste",
                    "Bio-Degradable (Food)",
                    "Non-Bio-Degradable (Plastics)",
                    "Chemical Waste (Sludge)",
                  ].map((type) => (
                    <button
                      key={type}
                      onClick={() => {
                        if (subType.includes(type)) {
                          setSubType(subType.filter((t) => t !== type));
                        } else {
                          setSubType([...subType, type]);
                        }
                        clearError("classification");
                      }}
                      className={`type-btn ${subType.includes(type) ? "active" : ""}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div
              style={{
                height: "4px",
                width: "100%",
                backgroundColor: "#00c853",
                boxShadow: "0 0 10px #000000ff",
                margin: "20px 0",
                borderRadius: "4px"
              }}
            ></div>

            {/* Attachment (optional) */}
            <label className="form-label">Upload related attachment :</label>
            <div style={{ marginBottom: "20px", textAlign: "center" }}>
              <input
                type="file"
                className="form-file"
                accept="image/*"
                style={{
                  width: "600px",
                  padding: "16px",
                  fontSize: "14px",
                }}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setAttachmentFile(e.target.files[0]);
                    clearError("attachment");
                  }
                }}
              />
              <div style={{ marginTop: "10px" }}>
                {previewURL ? <img src={previewURL} alt="Preview" style={{ maxWidth: "480px", borderRadius: 8 }} /> : ""}
              </div>
            </div>

            <div
              style={{
                height: "4px",
                width: "100%",
                backgroundColor: "#00c853",
                boxShadow: "0 0 10px #000000ff",
                margin: "20px 0",
                borderRadius: "4px"
              }}
            ></div>

            {/* Weight + unit */}
            <div style={{ marginBottom: "20px" }}>
              <label className="form-label"> Estimated Weight : </label>
              {errors.weight && <div style={{ color: "#f48b8bff", marginTop: 3, textAlign: "center" }}>{errors.weight}</div>}

              <div style={{ display: "grid", gridTemplateColumns: "2fr 2fr", gap: "12px", marginTop: "6px" }}>
                <input
                  type="number"
                  placeholder="Enter weight"
                  value={weight}
                  onChange={(e) => {
                    const val = e.target.value;
                    // allow empty while typing; validate on page check
                    if (val === "" || /^\d*\.?\d*$/.test(val)) {
                      setWeight(val);
                      clearError("weight");
                    }
                  }}
                  style={{
                    padding: "12px",
                    border: "2px solid #00ff00",
                    borderRadius: "10px",
                    background: "#000",
                    color: "#fff",
                    fontSize: "16px",
                  }}
                />
                <select
                  value={weightUnit}
                  onChange={(e) => setWeightUnit(e.target.value)}
                  style={{
                    padding: "12px",
                    border: "2px solid #00ff00",
                    borderRadius: "10px",
                    background: "#000",
                    color: "#fff",
                    fontSize: "16px",
                    appearance: "none",
                  }}
                >
                  <option value="Kg">Kg</option>
                  <option value="g">g</option>
                  <option value="Ton">Ton</option>
                  <option value="Lb">Lb</option>
                </select>
              </div>
            </div>

            {/* Date & Time (with icon styling) */}
            <div style={{ marginTop: "6px" }}>
              <label className="form-label">Please select your pickup Date and Time :</label>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                  marginTop: "6px",
                  alignItems: "start",
                }}
              >
                {/* Date (calendar icon on the right) */}
                <div className="date-wrapper">
                  <DatePicker
                    selected={pickupDate}
                    onChange={(date) => {
                      setPickupDate(date);
                      clearError("pickupDate");
                      clearError("pickupTime");
                    }}
                    dateFormat="dd/MM/yyyy"
                    className="form-input date-input"
                    placeholderText="Select Date"
                  />
                  {errors.pickupDate && (
                    <div style={{ color: "#f48b8bff", marginTop: 3 }}>{errors.pickupDate}</div>
                  )}
                </div>

                {/* Time (clock icon on the left) */}
                <div className="time-wrapper">
                  <DatePicker
                    selected={pickupTime}
                    onChange={(time) => {
                      setPickupTime(time);
                      clearError("pickupTime");
                      clearError("pickupDate");
                    }}
                    showTimeSelect
                    showTimeSelectOnly
                    timeIntervals={60}
                    timeCaption="Time"
                    dateFormat="h aa"
                    className="form-input time-input"
                    placeholderText="Select Time"
                  />
                  {errors.pickupTime && (
                    <div style={{ color: "#f48b8bff", marginTop: 3 }}>{errors.pickupTime}</div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ marginTop: "20px" }}>
              <button className="btn btn-white" onClick={() => setPage(1)} style={{ marginRight: "10px" }}>
                ⬅️ Previous Page
              </button>

              <button
                className="btn btn-green"
                onClick={() => {
                  if (validatePage2()) setPage(3);
                }}
              >
                Review📃 & Confirm ✔️
              </button>
            </div>
          </>
        )}

        {/* ---------------- PAGE 3 ---------------- */}
        {page === 3 && (
          <div className="confirmation-box">
            <h2 style={{ textAlign: "center", marginBottom: "20px", color: "#ffffffff", fontSize: "28px" }}>Confirm Your Details</h2>
            {/* Two-column grid for all fields */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px 40px",
                alignItems: "start",
              }}
            >
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Name:</b> {name}</div>
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Waste Type:</b> {wasteType || "Not selected"}</div>

              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Address:</b> {address}</div>
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Classification:</b> {wasteType === "Segregated" ? (subType.length > 0 ? subType.join(", ") : "Not selected") : "None"}</div>

              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Contact:</b> {contact}</div>
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Pickup Date:</b> {pickupDate ? pickupDate.toLocaleDateString() : "Not selected"}</div>

              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Alternate Contact:</b> {altContact || "Not selected"}</div>
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Pickup Time:</b> {pickupTime ? pickupTime.toLocaleTimeString() : "Not selected"}</div>

              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Email:</b> {email || "Not selected"}</div>
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Location:</b>{" "}{confirmedLocation ? (
                <a href={`https://www.google.com/maps?q=${confirmedLocation.lat},${confirmedLocation.lng}`} target="_blank" rel="noopener noreferrer"
                  style={{ color: "#ffffffff", fontWeight: "bold" }}>View on Map</a>) : "Not selected"}</div>

              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Category:</b> {category || "Not selected"}</div>
              <div><b style={{ color: "#37eb00ff", fontSize: "18px" }}>Attachment:</b> {attachmentFile ? attachmentFile.name : "N/A"}</div>
            </div>

            {/* Navigation buttons */}
            <div style={{ marginTop: "30px", display: "flex", justifyContent: "center", gap: "10px" }}>
              <button className="btn btn-white" onClick={() => setPage(2)}>📝Edit</button>
              <button
                className="btn btn-green"
                onClick={() => {
                  // final check before sending
                  if (validatePage1() && validatePage2()) {
                    handleSubmit();
                  } else {
                    // If validations fail, go to the page that has errors
                    if (!validatePage1()) setPage(1);
                    else if (!validatePage2()) setPage(2);
                  }
                }}
              >
                ✅Confirm & Submit
              </button>
            </div>
          </div>
        )}

        {/* ---------------- MAP MODAL ---------------- */}
        {showMap && (
          <div className="map-modal">
            {isLoaded ? (
              <>
                <StandaloneSearchBox onLoad={(ref) => (searchBoxRef.current = ref)} onPlacesChanged={handlePlacesChanged}>
                  <input
                    placeholder=" 🔍 Search location"
                    style={{
                      width: "95%",
                      textAlign: "center",
                      height: "42px",
                      marginBottom: "12px",
                      padding: "0 14px",
                      borderRadius: "10px",
                      border: "2px solid #00c853",
                      background: "rgba(0,0,0,0.4)",
                      color: "white",
                      outline: "none",
                      fontSize: "15px",
                      backdropFilter: "blur(6px)",
                      boxShadow: "0 0 10px rgba(60, 187, 56, 0.8)",
                    }}
                  />

                </StandaloneSearchBox>

                <GoogleMap
                  zoom={15}
                  center={selectedLocation || { lat: 12.9916, lng: 80.2210 }}
                  mapContainerStyle={{ width: "100%", height: "300px" }}
                  onClick={handleMapClick}
                  onLoad={(map) => (mapRef.current = map)}
                >
                  {selectedLocation && (
                    <Marker
                      position={selectedLocation}
                      draggable
                      onDragEnd={(e) => setSelectedLocation({ lat: e.latLng.lat(), lng: e.latLng.lng() })}
                    />
                  )}
                </GoogleMap>

                <button
                  onClick={() => setShowMap(false)}
                  style={{
                    backgroundColor: "red",
                    color: "white",
                    padding: "8px 14px",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                    marginTop: "10px",
                    width: "100%",
                  }}
                >
                  Close Map
                </button>

                <button className="btn btn-green" style={{ marginTop: "10px" }} onClick={handleConfirmLocation}>Confirm Location</button>
              </>
            ) : (
              <p style={{ color: "white" }}>Loading Map...</p>
            )}
          </div>
        )}
      </div>
      <div
        style={{
          maxWidth: "1080px",
          margin: "30px auto",
          background: "rgba(0, 0, 0, 0.2)",
          padding: "25px",
          borderRadius: "15px",
          boxShadow: "0 0 20px #00ff80",
          textAlign: "center",
        }}
      >
        <h2 style={{ marginBottom: "10px", color: "#ffffffff" }}>Contact Us</h2>

        <p style={{ margin: "5px 0", fontWeight: "bold", color: "white" }}>
          📞 Phone:
          <a
            href="tel:+919344984867"
            style={{ color: "#00ff80", textDecoration: "underline", marginLeft: "5px" }}
          >
            +91 9344984867
          </a>
        </p>

        <p style={{ margin: "5px 0", fontWeight: "bold", color: "white" }}>
          💬 WhatsApp:
          <a
            href="https://wa.me/919344984867"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#25D366", textDecoration: "underline", marginLeft: "5px" }}
          >
            Chat on WhatsApp
          </a>
        </p>

        <p style={{ margin: "5px 0", fontWeight: "bold", color: "white" }}>
          📧 Email:
          <a
            href="mailto:jeevajutson70@example.com"
            style={{ color: "#00ff80", textDecoration: "underline", marginLeft: "5px" }}
          >
            ecotransit06@gmail.com
          </a>
        </p>

        <p style={{ margin: "10px 0 0 0", fontSize: "18px", color: "white" }}>
          (Feel free to contact us for further assistance.)
        </p>
      </div>
    </div>
  );
}
