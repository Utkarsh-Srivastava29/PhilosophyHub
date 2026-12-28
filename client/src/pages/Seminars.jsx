import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const BACKEND_URI = import.meta.env.VITE_BACKEND_URI || "http://localhost:5000";

export default function Seminars() {
  const [seminars, setSeminars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  useEffect(() => {
    fetchSeminars();
  }, []);

  const navigate = useNavigate();
  const { user } = useAuth();
  const myId = user?._id || user?.id;
  const [registering, setRegistering] = useState(null);
  const [notice, setNotice] = useState("");

  const register = async (seminar) => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    setRegistering(seminar._id);
    setNotice("");
    try {
      const { data } = await axios.post(
        `${BACKEND_URI}/api/seminars/${seminar._id}/register`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSeminars((prev) =>
        prev.map((s) =>
          s._id === seminar._id ? { ...s, attendees: [...(s.attendees || []), myId] } : s
        )
      );
      setNotice(data.message || "You are registered.");
    } catch (error) {
      setNotice(error.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setRegistering(null);
    }
  };

  const fetchSeminars = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await axios.get(`${BACKEND_URI}/api/seminars`);
      setSeminars(Array.isArray(data) ? data : data?.seminars || []);
    } catch (error) {
      console.error("Error fetching seminars:", error);
      setError(
        error.response?.data?.message ||
          "Seminars could not be loaded. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Helper function to format time with AM/PM
  const formatTimeWithAMPM = (timeString) => {
    if (!timeString) return timeString;

    // If already has AM/PM, return as is
    if (timeString.includes("AM") || timeString.includes("PM")) {
      return timeString;
    }

    // Convert 24-hour format to 12-hour format with AM/PM
    try {
      const [hours, minutes] = timeString.split(":");
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? "PM" : "AM";
      const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      return `${displayHour}:${minutes} ${ampm}`;
    } catch {
      return timeString; // Return original if parsing fails
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading seminars...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchSeminars}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
          Philosophy Seminars
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Join us for enlightening discussions on philosophical topics that
          shape our understanding of life, ethics, and existence.
        </p>
      </div>

      {/* Seminars Count */}
      <div className="mb-8">
        <p className="text-center text-gray-600">
          {seminars.length} {seminars.length === 1 ? "seminar" : "seminars"}{" "}
          available
        </p>
      </div>

      {notice && (
        <p role="status" className="text-center text-gray-800 mb-6">
          {notice}
        </p>
      )}

      {/* Seminars Grid */}
      {seminars.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-gray-400 text-3xl">📚</span>
          </div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No seminars available
          </h3>
          <p className="text-gray-500">
            Check back later for upcoming philosophy seminars.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 py-4">
          {Array.isArray(seminars) &&
            seminars.map((seminar) => (
              <div
                key={seminar._id}
                className="bg-gray-800 border-2 border-gray-600 rounded-2xl p-6 transform transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl overflow-hidden"
              >
                {/* Image Section */}
                <div className="w-full h-48 mb-6 rounded-xl overflow-hidden border-2 border-gray-500">
                  <img
                    src={
                      seminar.image ||
                      seminar.imageUrl ||
                      "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=250&fit=crop"
                    }
                    alt={seminar.title}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=250&fit=crop";
                    }}
                  />
                </div>

                {/* Title Section */}
                <div className="mb-6 p-4 border-2 border-gray-500 rounded-lg bg-gray-700/20">
                  <h3 className="text-white text-lg font-semibold leading-relaxed">
                    {seminar.title}
                  </h3>
                </div>

                {/* Details Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Host and Place */}
                  <div className="border-2 border-gray-500 rounded-lg p-4 bg-gray-700/20">
                    <div className="flex flex-col gap-2">
                      <strong className="text-white text-base font-semibold">
                        {seminar.hostName}
                      </strong>
                      <span className="text-gray-300 text-sm">
                        {seminar.place}
                      </span>
                    </div>
                  </div>

                  {/* Date and Timing */}
                  <div className="border-2 border-gray-500 rounded-lg p-4 bg-gray-700/20">
                    <div className="text-center flex flex-col gap-1">
                      <span className="text-white text-base font-semibold">
                        {new Date(seminar.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                      <span className="text-gray-300 text-sm font-medium">
                        {new Date(seminar.date).toLocaleDateString("en-US", {
                          weekday: "long",
                        })}
                      </span>
                      <span className="text-gray-400 text-sm">
                        {formatTimeWithAMPM(seminar.timing?.startTime)} -{" "}
                        {formatTimeWithAMPM(seminar.timing?.endTime)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Registration */}
                {(() => {
                  const attendees = seminar.attendees || [];
                  const going = attendees.some((a) => String(a?._id || a) === String(myId));
                  const full = attendees.length >= (seminar.maxAttendees || 50);
                  return (
                    <div className="mt-6 flex items-center justify-between">
                      <span className="text-gray-300 text-sm">
                        {attendees.length} / {seminar.maxAttendees || 50} registered
                      </span>
                      <button
                        onClick={() => register(seminar)}
                        disabled={going || full || registering === seminar._id}
                        className="px-4 py-2 rounded-lg bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {going ? "Registered" : full ? "Full" : registering === seminar._id ? "Registering..." : "Register"}
                      </button>
                    </div>
                  );
                })()}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
