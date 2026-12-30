import { getMyAccount } from "../../services/accountService";
import { Link, useLocation } from "react-router-dom";
import {
  FaBell, FaHome, FaRobot, FaBars, FaTimes, FaTools, FaUserCircle,
} from "react-icons/fa";
import { MdMiscellaneousServices } from "react-icons/md";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import AppearanceToggle from "../AppearanceToggle";

import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../services/notificationService";

export default function Navbar() {
const { token, role, logout, fullName, email } = useAuth();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const [mobileMenu, setMobileMenu] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const accountMenuRef = useRef(null);

  const [profileImage, setProfileImage] = useState("");

useEffect(() => {
  if (!token) {
    setProfileImage("");
    return;
  }

  const loadAccountProfile = async () => {
    try {
      const data = await getMyAccount();
      setProfileImage(data.profile_image_url || "");
    } catch (error) {
      console.error("Navbar profile loading failed:", error);
    }
  };

  loadAccountProfile();
}, [token, location.pathname]);

useEffect(() => {
  const handleOutsideClick = (event) => {
    if (
      accountMenuRef.current &&
      !accountMenuRef.current.contains(event.target)
    ) {
      setShowAccountMenu(false);
    }
  };

  document.addEventListener("mousedown", handleOutsideClick);

  return () => {
    document.removeEventListener("mousedown", handleOutsideClick);
  };
}, []);

useEffect(() => {
  const handleEscape = (event) => {
    if (event.key === "Escape") {
      setShowAccountMenu(false);
    }
  };

  document.addEventListener("keydown", handleEscape);

  return () => {
    document.removeEventListener("keydown", handleEscape);
  };
}, []);

const seenNotificationIdsRef = useRef(new Set());
const hasLoadedNotificationsRef = useRef(false);
  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  useEffect(() => {
    if (!token) return;

    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications();
    }, 5000);

    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if ("Notification" in window && token) {
      Notification.requestPermission();
    }
  }, [token]);

  useEffect(() => {
    setMobileMenu(false);
    setShowNotifications(false);
    setShowAccountMenu(false);
  }, [location.pathname]);

  const loadNotifications = async () => {
    try {
        const data = await getNotifications();

        if (!hasLoadedNotificationsRef.current) {
            data.forEach((notification) => {
                seenNotificationIdsRef.current.add(notification.id);
            });

            hasLoadedNotificationsRef.current = true;
            setNotifications(data);
            return;
        }

        const newNotifications = data.filter(
            (notification) =>
                !seenNotificationIdsRef.current.has(notification.id)
        );

        newNotifications.forEach((notification) => {
            seenNotificationIdsRef.current.add(notification.id);
        });

        setNotifications(data);

        if (newNotifications.length > 0) {
            const latestNotification = newNotifications[0];

            showBrowserNotification(
                latestNotification.title,
                latestNotification.message
            );
        }

    } catch (error) {
        console.error("Notification loading failed:", error);
    }
};

  const showBrowserNotification = (title, message) => {
    if (
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      new Notification(title, {
        body: message,
        icon: "/vite.svg",
      });
    }

    const audio = new Audio("/sounds/notification.wav");

    audio.play().catch(() => {});
  };

  const handleNotificationClick = async (id) => {
    try {
      await markNotificationRead(id);
      loadNotifications();
    } catch (error) {
      console.log(error);
    }
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const navClass = (path) =>
  `flex items-center gap-2 text-sm font-medium transition ${
    isActive(path)
      ? "text-blue-600 dark:text-blue-400"
      : "text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
  }`;


const handleMarkAllRead = async () => {
  try {
    await markAllNotificationsRead();

    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        is_read: true,
      }))
    );
  } catch (error) {
    console.error("Unable to mark notifications as read", error);
  }
};



  return (
    <header className="sticky top-0 z-[100] border-b border-slate-200/80 bg-white/90 text-slate-900 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 dark:text-white">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-5 sm:px-6 lg:px-8">

        {/* Logo */}

        <Link
          to="/"
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/20">
            <FaTools />
          </div>

          <div>
            <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Home<span className="text-blue-600">AI</span>
            </div>

            <div className="hidden text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400 sm:block">
              Smart Home Services
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}

        <nav className="hidden items-center gap-7 lg:flex">

          <Link
            to="/"
            className={navClass("/")}
          >
            <FaHome className="text-sm" />
            Home
          </Link>

          <Link
            to="/services"
            className={navClass("/services")}
          >
            <MdMiscellaneousServices className="text-base" />
            Services
          </Link>

          <Link
            to="/assistant"
            className={navClass("/assistant")}
          >
            <FaRobot className="text-sm" />
            AI Assistant
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
              AI
            </span>
          </Link>

          {token && (
            <Link
              to="/my-bookings"
              className={navClass("/my-bookings")}
            >
              My Bookings
            </Link>
          )}

          {token && role === "provider" && (
            <Link
              to="/provider-dashboard"
              className={navClass("/provider-dashboard")}
            >
              Provider
            </Link>
          )}

          {token && ["admin", "owner"].includes(role) && (
  <Link to="/admin" className={navClass("/admin")}>
    Admin Dashboard
  </Link>
)}

{token && role === "owner" && (
  <Link to="/owner/team" className={navClass("/owner/team")}>
    Owner Management
  </Link>
)}

        </nav>

        {/* Right Side */}

<div className="flex items-center gap-3">

  {/* Appearance Toggle */}
  <div className="hidden md:block">
    <AppearanceToggle />
  </div>

          {/* Notification */}

          {token && (
            <div className="relative">

              <button
                onClick={() =>
                  setShowNotifications(!showNotifications)
                }
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-blue-400"
              >
                <FaBell />

                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:bg-red-500">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}

              <div
  className={`absolute right-0 mt-3 w-[340px] origin-top-right overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-2xl transition-all duration-200 ease-out ${
    showNotifications
      ? "translate-y-0 scale-100 opacity-100"
      : "pointer-events-none -translate-y-2 scale-95 opacity-0"
  }`}
>

                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700">
  <div>
    <h3 className="font-bold text-slate-900 dark:text-white">
      Notifications
    </h3>

    <p className="text-xs text-slate-400 dark:text-slate-400">
      Stay updated with your bookings
    </p>
  </div>

  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
    {unreadCount} unread
  </span>

                    {unreadCount > 0 && (
  <button
    onClick={handleMarkAllRead}
    className="text-xs font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
  >
    Mark all as read
  </button>
)}
                  </div>

                  <div className="max-h-96 overflow-y-auto">

                    {notifications.length === 0 ? (
                      <div className="px-5 py-10 text-center">
                        <FaBell className="mx-auto mb-3 text-2xl text-slate-300" />

                        <p className="font-medium text-slate-600 dark:text-slate-200">
                          No notifications
                        </p>

                        <p className="mt-1 text-sm text-slate-400 dark:text-slate-400">
                          You're all caught up.
                        </p>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <div
                          key={notification.id}
                          onClick={() =>
                            handleNotificationClick(
                              notification.id
                            )
                          }
                         className={`cursor-pointer border-b border-slate-100 px-5 py-4 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 ${
  notification.is_read
    ? "bg-white dark:bg-slate-900"
    : "bg-blue-50/60 dark:bg-blue-950/40"
}`}
                        >
                          <div className="flex gap-3">

                            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                              <FaBell className="text-xs" />
                            </div>

                            <div>
                              <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                                {notification.title}
                              </h4>

                              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                                {notification.message}
                              </p>
                            </div>

                          </div>
                        </div>
                      ))
                    )}

                  </div>
                </div>

            </div>
          )}

          {token && (
  <div ref={accountMenuRef} className="relative">
    <button
      onClick={() => setShowAccountMenu(!showAccountMenu)}
      className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-blue-100 bg-slate-100 shadow-sm transition hover:border-blue-500"
      title="My Account"
    >
      {profileImage ? (
        <img
          src={profileImage}
          alt="Profile"
          className="h-full w-full object-cover"
        />
      ) : (
        <FaUserCircle className="text-3xl text-blue-600" />
      )}
    </button>

    <div
  className={`absolute right-0 mt-3 w-72 origin-top-right overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-2xl transition-all duration-200 ease-out ${
    showAccountMenu
      ? "translate-y-0 scale-100 opacity-100"
      : "pointer-events-none -translate-y-2 scale-95 opacity-0"
  }`}
>

        <div className="border-b border-slate-100 bg-slate-50 dark:bg-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            {profileImage ? (
              <img
                src={profileImage}
                alt="Profile"
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <FaUserCircle className="text-4xl text-blue-600" />
            )}

            <div className="min-w-0">
              <p className="truncate font-bold text-slate-900 dark:text-white">
                {fullName || "HomeAI User"}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {email || ""}
              </p>
              <p className="mt-1 text-xs font-semibold capitalize text-blue-600">
                {role || "Customer"}
              </p>
            </div>
          </div>
        </div>

        <div className="py-2">
          <Link to="/profile" className="block px-5 py-3 text-sm text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800">
            My Profile
          </Link>

          <Link to="/my-bookings" className="block px-5 py-3 text-sm text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800">
            My Bookings
          </Link>

          <Link to="/help-support" className="block px-5 py-3 text-sm text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800">
            Help & Support
          </Link>

          <div className="my-2 border-t border-slate-100" />

          <button
            onClick={() => {
              setShowAccountMenu(false);
              logout();
            }}
            className="w-full px-5 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            Logout
          </button>
        </div>
      </div>
  </div>
)}

          {/* Desktop Auth */}

          <div className="hidden items-center gap-2 sm:flex">

            {!token ? (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Login
                </Link>

                <Link
                  to="/signup"
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 hover:shadow-blue-600/30"
                >
                  Get Started
                </Link>
              </>
            ) : null}

          </div>

          {/* Mobile Menu Button */}

          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
          >
            {mobileMenu ? <FaTimes /> : <FaBars />}
          </button>

        </div>
      </div>

      {/* Mobile Navigation */}

      <div
  className={`overflow-hidden bg-white px-5 shadow-xl transition-all duration-300 ease-in-out dark:bg-slate-900 lg:hidden ${
    mobileMenu
      ? "max-h-[600px] translate-y-0 border-t border-slate-100 py-5 opacity-100"
      : "pointer-events-none max-h-0 -translate-y-2 border-transparent py-0 opacity-0"
  }`}
>

          <nav className="flex flex-col gap-2">

            <Link
              to="/"
              className="rounded-xl px-4 py-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
            >
              🏠 Home
            </Link>

            <Link
              to="/services"
              className="rounded-xl px-4 py-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
            >
              🛠️ Services
            </Link>

            {token && (
              <Link
                to="/my-bookings"
                className="rounded-xl px-4 py-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
              >
                📋 My Bookings
              </Link>
            )}

            {token && role === "provider" && (
              <Link
                to="/provider-dashboard"
                className="rounded-xl px-4 py-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
              >
                👨‍🔧 Provider Dashboard
              </Link>
            )}

{token && ["admin", "owner"].includes(role) && (
  <Link
    to="/admin"
    className="rounded-xl px-4 py-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
  >
    ⚙️ Admin Dashboard
  </Link>
)}

{token && role === "owner" && (
  <Link
    to="/owner/team"
    className="rounded-xl px-4 py-3 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-400"
  >
    👑 Owner Management
  </Link>
)}

            <div className="mt-2 border-t border-slate-100 pt-3">

              {!token ? (
                <div className="grid grid-cols-2 gap-3">

                  <Link
                    to="/login"
                    className="rounded-xl border border-slate-200 px-4 py-3 text-center font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Login
                  </Link>

                  <Link
                    to="/signup"
                    className="rounded-xl bg-blue-600 px-4 py-3 text-center font-bold text-white"
                  >
                    Get Started
                  </Link>

                </div>
) : null}
            </div>

          </nav>
        </div>
    </header>
  );
}