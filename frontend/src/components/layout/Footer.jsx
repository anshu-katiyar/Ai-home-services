
import { Link } from "react-router-dom";
import {
  FaHome, FaArrowRight, FaEnvelope,
  FaPhoneAlt, FaMapMarkerAlt
} from "react-icons/fa";
import AppearanceToggle from "../AppearanceToggle";

const serviceLinks = [
  ["Electrician", "Electrical"],
  ["Plumbing", "Plumbing"],
  ["AC Service", "AC Service"],
  ["Cleaning", "Cleaning"],
  ["Painting", "Painting"],
  ["Carpenter", "Carpenter"],
];

export default function Footer() {
  return (
    <footer className="bg-[#191C1A] text-white">
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-16 sm:px-8">
        <div className="grid gap-12 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C66A3D] text-xl text-white">
                <FaHome />
              </span>
              <span className="text-2xl font-black tracking-tight">
                Home<span className="text-[#D58A65]">AI</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#B7BBB3]">
              A smarter way to discover, book and manage home services.
              Bringing convenience and technology together for your home.
            </p>
            <Link to="/services" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#D58A65] hover:text-white">
              Explore HomeAI <FaArrowRight />
            </Link>
          </div>

          <div>
            <h3 className="font-extrabold">Explore</h3>
            <ul className="mt-5 space-y-3 text-sm text-[#B7BBB3]">
              <li><Link className="hover:text-[#E9A17E]" to="/">Home</Link></li>
              <li><Link className="hover:text-[#E9A17E]" to="/services">All Services</Link></li>
              <li><Link className="hover:text-[#E9A17E]" to="/services">Book a Service</Link></li>
              <li><Link className="hover:text-[#E9A17E]" to="/login">My Account</Link></li>
              <li><Link className="hover:text-[#E9A17E]" to="/signup">Join HomeAI</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-extrabold">Our Services</h3>
            <ul className="mt-5 space-y-3 text-sm text-[#B7BBB3]">
              {serviceLinks.map(([label, category]) => (
                <li key={label}>
                  <Link
                    className="hover:text-[#E9A17E]"
                    to={`/services?category=${encodeURIComponent(category)}`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-extrabold">Need assistance?</h3>
            <p className="mt-5 text-sm leading-6 text-[#B7BBB3]">
              Have a question about a booking or need help using HomeAI?
              Visit our support section.
            </p>
            <Link to="/help-support" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C66A3D] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#AD5732]">
              Contact Support <FaArrowRight />
            </Link>
            <div className="mt-5 space-y-3 text-xs text-[#AEB2AA]">
              <p className="flex items-center gap-2"><FaEnvelope /> Support through Help & Support</p>
              <p className="flex items-center gap-2"><FaMapMarkerAlt /> Home services, made smarter</p>
            </div>
          </div>
        </div>


        {/* Global Appearance Toggle */}
<div className="flex justify-center border-t border-white/10 py-6">
  <AppearanceToggle />
</div>

        <div className="flex flex-col gap-4 pt-7 text-xs text-[#969B92] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} HomeAI. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="/help-support" className="hover:text-white">Help & Support</Link>
            <Link to="/settings" className="hover:text-white">Settings</Link>
            <Link to="/login" className="hover:text-white">Account</Link>
          </div>
          <p>Designed for better living.</p>
        </div>
      </div>
    </footer>
  );
}
