
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaCheckCircle,
  FaSearch,
  FaShieldAlt,
  FaTools,
  FaRobot,
} from "react-icons/fa";
import api from "../../services/api";

export default function Hero() {
  const [search, setSearch] = useState("");
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState("");

  const navigate = useNavigate();
  const imageInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const documentInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      recognitionRef.current?.stop();
    };
  }, [previewUrl]);

  function handleSearch(event) {
    event.preventDefault();
    const query = search.trim();
    if (query) navigate(`/services?search=${encodeURIComponent(query)}`);
    else navigate("/services");
  }

  function handleFileSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    const isDocument =
      file.type === "application/pdf" ||
      file.type === "text/plain" ||
      /\.(pdf|txt)$/i.test(file.name);

    if (!isImage && !isDocument) {
      alert("Please select JPG, PNG, WEBP, PDF, or TXT.");
      event.target.value = "";
      return;
    }

    const maxSize = isImage ? 5 * 1024 * 1024 : 10 * 1024 * 1024;

    if (file.size > maxSize) {
      alert(isImage ? "Image must be under 5 MB." : "Document must be under 10 MB.");
      event.target.value = "";
      return;
    }

    setAnalysis("");
    setSelectedFile(file);

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setPreviewUrl(
      isImage ? URL.createObjectURL(file) : ""
    );
  }

  function removeFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setSelectedFile(null);

    if (imageInputRef.current) imageInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (documentInputRef.current) documentInputRef.current.value = "";
  }

  async function analyzeSelectedFile() {
    if (!selectedFile || loading) return;

    const formData = new FormData();
    const isImage = selectedFile.type.startsWith("image/");

    formData.append(isImage ? "image" : "document", selectedFile);

    setLoading(true);
    setAnalysis("");

    try {
      const endpoint = isImage
        ? "/ai/analyze-image"
        : "/ai/analyze-document";

      const response = await api.post(endpoint, formData);

      setAnalysis(response.data.reply || "No analysis was returned.");
    } catch (error) {
      console.error("HomeAI file analysis error:", error);
      setAnalysis(
        error.response?.data?.detail ||
          "Analysis could not be completed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function startVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported. Please use Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = "hi-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearch((previous) => `${previous} ${transcript}`.trim());
    };

    recognition.onerror = (event) => {
      console.error("Voice input error:", event.error);
    };

    recognition.start();
    setPlusMenuOpen(false);
  }

  return (
    <section className="relative overflow-hidden bg-[#191C1A] text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full bg-[#C66A3D]/15 blur-[110px]" />
        <div className="absolute -bottom-48 left-1/4 h-[420px] w-[420px] rounded-full bg-[#879681]/10 blur-[100px]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.18)_1px,transparent_1px)] [background-size:48px_48px]" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:py-28">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#C66A3D]/40 bg-[#C66A3D]/10 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-[#E9A17E]">
            <span className="h-2 w-2 rounded-full bg-[#D88A62]" />
            Smarter living starts here
          </div>

          <h1 className="max-w-3xl text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Better care
            <br />
            for your home.
            <span className="mt-2 block text-[#D58A65]">
              Made smarter.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-[#C6C9C3] sm:text-lg">
            From everyday repairs to complete home maintenance,
            discover the right service and connect with professionals
            through one simple platform.
          </p>

          {/* Homepage Search + Attachments */}
          <form
            onSubmit={handleSearch}
            className="mt-9 flex max-w-2xl flex-col gap-2 rounded-2xl bg-[#F7F4EE] p-2 shadow-2xl transition-colors dark:bg-slate-800 sm:flex-row"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3 px-2 sm:px-3">
              <FaSearch className="shrink-0 text-[#9A755F]" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search services or describe a problem..."
                className="w-full min-w-0 bg-transparent py-3 text-sm text-[#252825] outline-none placeholder:text-[#898B84] dark:text-white dark:placeholder:text-slate-400 sm:text-base"
              />

              {/* Plus Menu */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setPlusMenuOpen((prev) => !prev)}
                  aria-label="Open upload options"
                  aria-expanded={plusMenuOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EBD8CB] text-2xl font-semibold text-[#A65332] hover:bg-[#DFC5B4] dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                >
                  {plusMenuOpen ? "×" : "+"}
                </button>

                {plusMenuOpen && (
                  <div className="absolute bottom-14 right-0 z-50 w-56 rounded-2xl border border-[#E8E2D8] bg-white p-2 text-[#292D29] shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setPlusMenuOpen(false);
                        imageInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-[#F7F4EE] dark:hover:bg-slate-600"
                    >
                      🖼️ Upload Image
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPlusMenuOpen(false);
                        cameraInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-[#F7F4EE]"
                    >
                      📷 Take Photo
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPlusMenuOpen(false);
                        documentInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-[#F7F4EE]"
                    >
                      📄 Upload PDF / TXT
                    </button>

                    <button
                      type="button"
                      onClick={startVoiceInput}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-[#F7F4EE]"
                    >
                      🎙️ Voice Input
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="flex items-center justify-center gap-3 rounded-xl bg-[#C66A3D] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#AD5732]"
            >
              Explore Services <FaArrowRight />
            </button>
          </form>

          {/* Hidden file inputs */}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            className="hidden"
          />

          <input
            ref={documentInputRef}
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Selected File Preview */}
          {selectedFile && (
            <div className="mt-4 max-w-2xl rounded-2xl border border-white/15 bg-white/10 p-4">
              <div className="flex items-center gap-3">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Selected problem"
                    className="h-16 w-16 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/10 text-3xl">
                    📄
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {selectedFile.name}
                  </p>
                  <p className="mt-1 text-xs text-[#C6C9C3]">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove selected file"
                  className="rounded-lg px-3 py-2 text-xl hover:bg-white/10"
                >
                  ×
                </button>
              </div>

              <button
                type="button"
                onClick={analyzeSelectedFile}
                disabled={loading}
                className="mt-3 w-full rounded-xl bg-[#C66A3D] px-4 py-3 text-sm font-bold text-white hover:bg-[#AD5732] disabled:opacity-50"
              >
                {loading ? "Analyzing..." : "✨ Analyze with HomeAI"}
              </button>
            </div>
          )}

          {/* Analysis Result */}
          {analysis && (
            <div className="mt-4 max-w-2xl rounded-2xl border border-[#D58A65]/30 bg-[#292E29] p-5">
              <div className="mb-2 flex items-center gap-2 font-bold text-[#E9A17E]">
                <FaRobot /> HomeAI Analysis
              </div>
              <p className="whitespace-pre-wrap text-sm leading-7 text-[#E5E5DF]">
                {analysis}
              </p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2 text-sm text-[#D0D1CB]">
            <span className="mr-1 text-[#A7AAA2]">Popular:</span>
            {["Electrician", "Plumber", "AC Repair", "Cleaning"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => navigate(`/services?search=${encodeURIComponent(item)}`)}
                className="rounded-full border border-white/15 px-3 py-1.5 transition hover:border-[#D58A65] hover:text-[#E9A17E]"
              >
                {item}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open-homeai-assistant"))}
            className="mt-6 inline-flex items-center gap-3 rounded-xl border border-[#C66A3D]/50 bg-[#C66A3D]/10 px-5 py-4 text-sm font-semibold text-[#E9A17E] transition hover:bg-[#C66A3D]/20"
          >
            <FaRobot /> Ask HomeAI Assistant <FaArrowRight />
          </button>

          <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm text-[#C6C9C3]">
            <span className="flex items-center gap-2">
              <FaCheckCircle className="text-[#A5B49C]" />
              Easy online booking
            </span>
            <span className="flex items-center gap-2">
              <FaCheckCircle className="text-[#A5B49C]" />
              Smart provider matching
            </span>
          </div>
        </div>

        {/* Right Side Hero Card */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-[#C66A3D]/10 blur-2xl" />

          <div className="relative rounded-[2rem] border border-white/10 bg-white/[.07] p-4 shadow-2xl backdrop-blur-xl">
            <div className="rounded-[1.5rem] bg-[#F7F4EE] p-6 text-[#252825] transition-colors dark:border dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.16em] text-[#8C8E86]">
                    Welcome to HomeAI
                  </p>
                  <h2 className="mt-2 text-2xl font-black">
                    Home, handled.
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBD8CB] text-xl text-[#A65332]">
                  <FaTools />
                </div>
              </div>

              <div className="mt-7 space-y-3">
                <div className="flex items-center gap-4 rounded-2xl border border-[#E7E2D9] dark:bg-slate-700 dark:border-slate-600 p-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3E5DB] text-lg text-[#B65F39]">
                    <FaShieldAlt />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold">Trusted service experience</p>
                    <p className="mt-1 text-xs text-[#85877F]">
                      Book and manage your home services
                    </p>
                  </div>
                  <FaCheckCircle className="text-[#879681]" />
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-[#E7E2D9] dark:bg-slate-700 dark:border-slate-600 p-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E5E9E1] text-lg text-[#687B64]">
                    <FaRobot />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold">AI-powered assistance</p>
                    <p className="mt-1 text-xs text-[#85877F]">
                      Get help choosing the right service
                    </p>
                  </div>
                  <FaArrowRight className="text-[#A65332]" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/services")}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#252825] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#3A403A] dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                Discover Home Services <FaArrowRight />
              </button>
            </div>
          </div>

          <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-white/10 bg-[#292E29] px-5 py-4 shadow-xl sm:block">
            <p className="text-xs text-[#B9BDB5]">One platform</p>
            <p className="mt-1 font-bold text-white">
              For your entire home.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
