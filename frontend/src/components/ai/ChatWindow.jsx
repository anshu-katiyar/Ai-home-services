
import { useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { submitAIFeedback } from "../../services/aiFeedbackService";
import {
  createConversation,
  getConversations,
  getConversation,
  saveConversationMessage,
  deleteConversation,
} from "../../services/aiConversationService";

const suggestions = [
  "Customer care number do",
  "Find a Service",
  "Book a Service",
  "Check Service Price",
  "My Booking",
  "Register a Complaint",
];

export default function ChatWindow({ onClose }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Namaste! 👋 Main HomeAI Assistant hoon. Aapko ghar ki kis service mein help chahiye?",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
const [currentConversationId, setCurrentConversationId] = useState(null);
const [historyOpen, setHistoryOpen] = useState(false);

const [historySearch, setHistorySearch] = useState("");
const [messageFeedback, setMessageFeedback] = useState({});
const [historyLoading, setHistoryLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
const cameraInputRef = useRef(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const documentInputRef = useRef(null);


async function loadConversationList() {
  const token = localStorage.getItem("token");

  if (!token) return;

  setHistoryLoading(true);

  try {
    const response = await getConversations();
    setConversations(response.data || []);
  } catch (error) {
    console.error("Chat history loading failed:", error);
  } finally {
    setHistoryLoading(false);
  }
}

useEffect(() => {
  loadConversationList();
}, []);


async function openConversation(conversationId) {
  try {
    setHistoryLoading(true);

    const response = await getConversation(conversationId);
    const conversation = response.data;

    setCurrentConversationId(conversation.id);

    setMessages(
      conversation.messages.map((message) => ({
        role: message.role,
        text: message.content,
      }))
    );

    setHistoryOpen(false);
  } catch (error) {
    console.error("Unable to open conversation:", error);
    alert("Chat open nahi ho payi. Please try again.");
  } finally {
    setHistoryLoading(false);
  }
}


async function handleDeleteConversation(conversationId) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this conversation?"
  );

  if (!confirmed) return;

  try {
    await deleteConversation(conversationId);

    setConversations((previous) =>
      previous.filter((item) => item.id !== conversationId)
    );

    if (currentConversationId === conversationId) {
      startNewChat();
    }
  } catch (error) {
    console.error("Conversation deletion failed:", error);
    alert("Chat delete nahi ho payi. Please try again.");
  }
}


function startNewChat() {
  setCurrentConversationId(null);
  setMessages([
    {
      role: "assistant",
      text: "Namaste! 👋 Main HomeAI Assistant hoon. Aapko ghar ki kis service mein help chahiye?",
    },
  ]);
  setInput("");
  setSelectedImage(null);
  setHistoryOpen(false);
}



  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);


async function ensureConversation(title) {
  const token = localStorage.getItem("token");

  // Guest users can still use AI without saving history
  if (!token) return null;

  if (currentConversationId) {
    return currentConversationId;
  }

  try {
    const response = await createConversation(
      title.slice(0, 60) || "New Chat"
    );

    const conversationId = response.data.id;

    setCurrentConversationId(conversationId);
    await loadConversationList();

    return conversationId;
  } catch (error) {
    console.error("Conversation creation failed:", error);
    return null;
  }
}


async function saveMessageSafely(conversationId, role, content) {
  if (!conversationId) return;

  try {
    await saveConversationMessage(conversationId, role, content);
  } catch (error) {
    console.error("Message history save failed:", error);
  }
}



  
async function sendMessage(text = input) {
  const message = text.trim();

  if (!message || loading) return;

  setInput("");
  setLoading(true);

  const userMessage = {
    role: "user",
    text: message,
  };

  setMessages((previous) => [...previous, userMessage]);

  try {
    // Create conversation if this is the first message
    const conversationId = await ensureConversation(message);

// Save user message
await saveMessageSafely(conversationId, "user", message);

    // Get AI response
// Get previous conversation messages
const history = messages
  .filter((item) => {
    return (
      (item.role === "user" || item.role === "assistant") &&
      !item.text.startsWith("Namaste! 👋 Main HomeAI Assistant hoon.")
    );
  })
  .slice(-10)
  .map((item) => ({
    role: item.role,
    content: item.text,
  }));

// Send current message with conversation history
const response = await api.post("/ai/chat", {
  message,
  history,
});
    const assistantReply = response.data.reply;

    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        text: assistantReply,
      },
    ]);

    // Save AI response
    if (conversationId) {
      await saveMessageSafely(conversationId, "assistant", assistantReply);
    }

    await loadConversationList();

  } catch (error) {
    console.error("HomeAI assistant error:", error);

    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        text:
          error.response?.data?.detail ||
          "Sorry, abhi AI se connect nahi ho pa raha hai. Please dobara try karein.",
      },
    ]);
  } finally {
    setLoading(false);
    inputRef.current?.focus();
  }
}


  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }


async function regenerateResponse(messageIndex) {
  if (loading) return;

  const previousUserMessage = messages
    .slice(0, messageIndex)
    .reverse()
    .find((message) => message.role === "user");

  if (!previousUserMessage) return;

  setMessages((previous) => previous.slice(0, messageIndex));
  await sendMessage(previousUserMessage.text);
}




const filteredConversations = conversations.filter((conversation) => {
  const query = historySearch.trim().toLowerCase();

  if (!query) return true;

  const title = (conversation.title || "").toLowerCase();

  const messageText = (conversation.messages || [])
    .map((message) => message.content || "")
    .join(" ")
    .toLowerCase();

  return title.includes(query) || messageText.includes(query);
});

function formatConversationDate(dateValue) {
  if (!dateValue) return "Recently";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Recently";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}


async function handleAIFeedback(messageIndex, message, rating) {
  if (!localStorage.getItem("token")) {
    alert("Please login to submit feedback.");
    return;
  }

  try {
    await submitAIFeedback({
      conversation_id: currentConversationId,
      message,
      rating,
    });

    setMessageFeedback((previous) => ({
      ...previous,
      [messageIndex]: rating,
    }));
  } catch (error) {
    console.error("AI feedback submission failed:", error);
    alert(
      error.response?.data?.detail ||
      "Feedback submit nahi ho paya. Please try again."
    );
  }
}




  // Voice input
  function startVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported. Please use Chrome.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = "hi-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((previous) => `${previous} ${transcript}`.trim());
    };

    recognition.onerror = (event) => {
      console.error("Voice recognition error:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    try {
      recognition.start();
    } catch (error) {
      console.error("Unable to start voice input:", error);
      setIsListening(false);
    }
  }

  // Select image
  
function handleImageSelect(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
    "text/plain",
  ];

  const extensionAllowed = /\.(pdf|txt)$/i.test(file.name);

  if (!allowedTypes.includes(file.type) && !extensionAllowed) {
    alert("Please select JPG, PNG, WEBP, PDF, or TXT.");
    event.target.value = "";
    return;
  }

  const isImage = file.type.startsWith("image/");
  const maxSize = isImage ? 5 * 1024 * 1024 : 10 * 1024 * 1024;

  if (file.size > maxSize) {
    alert(isImage ? "Image size must not exceed 5 MB." : "Document size must not exceed 10 MB.");
    event.target.value = "";
    return;
  }

  setSelectedImage(file);
}


  // Upload image and analyze with Gemini
 

async function analyzeImage() {
  if (!selectedImage || loading) return;

  const file = selectedImage;
  const isImage = file.type.startsWith("image/");
  const formData = new FormData();

  formData.append(isImage ? "image" : "document", file);

  const userText = `📎 Uploaded: ${file.name}`;

  setMessages((previous) => [
    ...previous,
    { role: "user", text: userText },
  ]);

  setLoading(true);

  try {
    const conversationId = await ensureConversation(
      `Analysis: ${file.name}`
    );

    await saveMessageSafely(
      conversationId,
      "user",
      userText
    );

    const endpoint = isImage
      ? "/ai/analyze-image"
      : "/ai/analyze-document";

    const response = await api.post(endpoint, formData);

    const assistantReply = response.data.reply;

    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        text: assistantReply,
      },
    ]);

    await saveMessageSafely(
      conversationId,
      "assistant",
      assistantReply
    );

    setSelectedImage(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (documentInputRef.current) {
      documentInputRef.current.value = "";
    }

    await loadConversationList();

  } catch (error) {
    console.error("HomeAI file analysis error:", error);

    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        text:
          error.response?.data?.detail ||
          "File analysis failed. Please try again.",
      },
    ]);
  } finally {
    setLoading(false);
  }
}


  return (
    <section
      role="dialog"
      aria-label="HomeAI Assistant"
      className="fixed bottom-24 right-4 z-50 flex h-[min(650px,calc(100dvh-130px))] w-[min(400px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:right-6"
    >
      
{/* Header */}
<div className="flex items-center justify-between gap-2 bg-[#C66A3D] px-3 py-3 text-white">
  <div className="flex min-w-0 items-center gap-2">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-2xl">
      ✦
    </div>

    <div className="min-w-0">
      <h2 className="truncate text-sm font-bold">HomeAI Assistant</h2>
      <p className="text-xs text-orange-100">AI-powered home service help</p>
    </div>
  </div>

  <div className="flex shrink-0 items-center gap-1">
    <button
      type="button"
      onClick={() => setHistoryOpen((prev) => !prev)}
      className="rounded-lg px-2 py-2 text-xs font-semibold hover:bg-white/20"
      title="Chat History"
    >
      ☰ History
    </button>

    <button
      type="button"
      onClick={startNewChat}
      className="rounded-lg bg-white/20 px-2 py-2 text-xs font-semibold hover:bg-white/30"
      title="Start New Chat"
    >
      + New
    </button>

    <button
      type="button"
      onClick={onClose}
      aria-label="Close chat"
      className="rounded-lg px-2 py-1 text-2xl hover:bg-white/20"
    >
      ×
    </button>
  </div>
</div>




{/* Chat History Panel */}
{historyOpen && (
  <div className="max-h-80 overflow-y-auto border-b border-[#E8E2D8] bg-[#FFFEFC] p-4">

    <div className="mb-4 flex items-center justify-between">
      <div>
        <h3 className="font-bold text-[#292724]">
          Your Conversations
        </h3>
        <p className="text-xs text-gray-500">
          Recent chats · Newest first
        </p>
      </div>

      <button
        type="button"
        onClick={loadConversationList}
        disabled={historyLoading}
        className="rounded-lg px-3 py-2 text-xs font-semibold text-[#C66A3D] hover:bg-orange-50"
      >
        ↻ Refresh
      </button>
    </div>

    {/* Search */}
    <input
      type="search"
      value={historySearch}
      onChange={(event) => setHistorySearch(event.target.value)}
      placeholder="Search chats or messages..."
      className="mb-3 w-full rounded-xl border border-[#E8E2D8] bg-white px-4 py-3 text-sm outline-none focus:border-[#C66A3D] focus:ring-2 focus:ring-orange-100"
    />

    {historyLoading ? (
      <p className="py-5 text-center text-sm text-gray-500">
        Loading conversations...
      </p>
    ) : filteredConversations.length === 0 ? (
      <div className="py-6 text-center">
        <p className="text-2xl">💬</p>
        <p className="mt-2 text-sm font-semibold text-gray-700">
          {historySearch
            ? "No matching conversations"
            : "No previous conversations"}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          {historySearch
            ? "Try another keyword."
            : "Your chats will appear here."}
        </p>
      </div>
    ) : (
      <div className="space-y-2">
        {filteredConversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`flex items-center gap-2 rounded-xl border p-2 transition ${
              currentConversationId === conversation.id
                ? "border-orange-300 bg-orange-50"
                : "border-[#E8E2D8] bg-white hover:bg-[#F7F4EE]"
            }`}
          >
            <button
              type="button"
              onClick={() => openConversation(conversation.id)}
              className="min-w-0 flex-1 p-2 text-left"
            >
              <p className="truncate text-sm font-semibold text-gray-800">
                💬 {conversation.title}
              </p>

              <p className="mt-1 text-[11px] text-gray-500">
                Updated: {formatConversationDate(conversation.updated_at)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleDeleteConversation(conversation.id)}
              title="Delete conversation"
              aria-label={`Delete ${conversation.title}`}
              className="shrink-0 rounded-lg px-3 py-2 text-red-500 hover:bg-red-50"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
)}



      {/* Messages */}
      <div
        className="flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4"
        aria-live="polite"
      >
        <div className="rounded-xl border border-orange-100 bg-orange-50 p-3 text-xs text-gray-600">
          I can help you find suitable home services. You can also upload a
          photo of your home problem for AI analysis.
        </div>

        {messages.map((message, index) => (
          <div
            key={`${index}-${message.role}`}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                message.role === "user"
                  ? "rounded-br-sm bg-[#C66A3D] text-white"
                  : "rounded-bl-sm border border-gray-200 bg-white text-gray-800 shadow-sm"
              }`}
            >
              {message.text}



{message.role === "assistant" && (
  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-200 pt-2">

    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(message.text);
      }}
      className="text-xs text-gray-500 hover:text-[#C66A3D]"
    >
      📋 Copy
    </button>

    <button
      type="button"
      disabled={loading}
      onClick={() => regenerateResponse(index)}
      className="text-xs text-gray-500 hover:text-[#C66A3D] disabled:opacity-50"
    >
      ↻ Regenerate
    </button>

    <button
      type="button"
      disabled={!!messageFeedback[index]}
      onClick={() => handleAIFeedback(index, message.text, "positive")}
      className={`text-xs ${
        messageFeedback[index] === "positive"
          ? "font-bold text-green-600"
          : "text-gray-500 hover:text-green-600"
      }`}
    >
      👍 Helpful
    </button>

    <button
      type="button"
      disabled={!!messageFeedback[index]}
      onClick={() => handleAIFeedback(index, message.text, "negative")}
      className={`text-xs ${
        messageFeedback[index] === "negative"
          ? "font-bold text-red-600"
          : "text-gray-500 hover:text-red-600"
      }`}
    >
      👎 Not Helpful
    </button>

  </div>
)}

            </div>
          </div>
        ))}

        {messages.length === 1 && (
          <div>
            <p className="mb-2 text-xs font-semibold text-gray-500">
              TRY ASKING
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(suggestion)}
                  className="rounded-full border border-orange-200 bg-white px-3 py-2 text-left text-xs text-orange-700 hover:bg-orange-50 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Customer Support */}
        <div className="rounded-xl border border-orange-200 bg-white p-3">
          <p className="font-semibold text-gray-800">Need help?</p>
          <p className="mt-1 text-sm text-gray-600">
            HomeAI Customer Support
          </p>

          <a
            href="tel:8318120145"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#C66A3D] px-4 py-3 font-semibold text-white hover:bg-[#AD5732]"
          >
            📞 Call 8318120145
          </a>
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <p className="mb-3 font-semibold text-gray-800">
            How can we help you?
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => sendMessage("Help me find the right home service")}
              className="rounded-lg border border-orange-200 px-3 py-3 text-sm text-gray-700 hover:bg-orange-50 disabled:opacity-50"
            >
              🛠️ Find a Service
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => sendMessage("I want to book a home service")}
              className="rounded-lg border border-orange-200 px-3 py-3 text-sm text-gray-700 hover:bg-orange-50 disabled:opacity-50"
            >
              📅 Book a Service
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => sendMessage("Tell me the price of a home service")}
              className="rounded-lg border border-orange-200 px-3 py-3 text-sm text-gray-700 hover:bg-orange-50 disabled:opacity-50"
            >
              💰 Check Price
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => sendMessage("Help me check my booking status")}
              className="rounded-lg border border-orange-200 px-3 py-3 text-sm text-gray-700 hover:bg-orange-50 disabled:opacity-50"
            >
              📋 My Booking
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => sendMessage("I want to register a complaint")}
              className="col-span-2 rounded-lg border border-orange-200 px-3 py-3 text-sm text-gray-700 hover:bg-orange-50 disabled:opacity-50"
            >
              📝 Register a Complaint
            </button>
          </div>
        </div>

        {loading && (
          <div className="flex justify-start">
            <div
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500"
              role="status"
            >
              HomeAI is analyzing...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Selected Image Preview */}
      
{selectedImage && (
  <div className="border-t border-gray-200 bg-[#F7F4EE] p-3">
    <div className="flex items-center gap-3">
      {selectedImage.type.startsWith("image/") ? (
        <img
          src={URL.createObjectURL(selectedImage)}
          alt="Selected home problem"
          className="h-16 w-16 rounded-xl border border-gray-200 object-cover"
        />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-3xl">
          📄
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-gray-800">
          {selectedImage.name}
        </p>
        <p className="text-xs text-gray-500">
          {(selectedImage.size / 1024 / 1024).toFixed(2)} MB
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setSelectedImage(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }}
        aria-label="Remove selected file"
        className="rounded-lg px-3 py-2 text-lg text-gray-500 hover:bg-gray-200"
      >
        ×
      </button>
    </div>

    <button
      type="button"
      onClick={analyzeImage}
      disabled={loading}
      className="mt-3 w-full rounded-xl bg-[#C66A3D] px-4 py-3 text-sm font-bold text-white hover:bg-[#AD5732] disabled:opacity-50"
    >
      {loading ? "Analyzing..." : "✨ Analyze with HomeAI"}
    </button>
  </div>
)}


      {/* Input */}
      
{/* Input Area */}
<form
  onSubmit={handleSubmit}
  className="relative flex items-center gap-2 border-t border-gray-200 bg-white p-3"
>
  {/* Existing Gallery Image Input */}
  <input
    ref={fileInputRef}
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleImageSelect}
    className="hidden"
    aria-label="Upload home problem image"
  />


<input
  type="file"
  accept=".pdf,.txt,application/pdf,text/plain"
  onChange={handleImageSelect}
  className="hidden"
  ref={documentInputRef}
/>


  {/* Camera Input */}
  <input
    ref={cameraInputRef}
    type="file"
    accept="image/*"
    capture="environment"
    onChange={handleImageSelect}
    className="hidden"
    aria-label="Take a photo"
  />

  {/* Plus Menu */}
  <div className="relative shrink-0">
    <button
      type="button"
      onClick={() => setPlusMenuOpen((prev) => !prev)}
      disabled={loading}
      aria-label="Open attachments menu"
      aria-expanded={plusMenuOpen}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3E5DB] text-2xl font-semibold text-[#A65332] transition hover:bg-[#EBD8CB] disabled:opacity-50"
    >
      {plusMenuOpen ? "×" : "+"}
    </button>

    {plusMenuOpen && (
      <div className="absolute bottom-14 left-0 z-[70] w-56 overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white p-2 shadow-2xl">

        {/* Upload Image */}
        <button
          type="button"
          onClick={() => {
            setPlusMenuOpen(false);
            fileInputRef.current?.click();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-gray-700 hover:bg-[#F7F4EE]"
        >
          <span className="text-xl">🖼️</span>
          <span>Upload Image</span>
        </button>

        {/* Take Photo */}
        <button
          type="button"
          onClick={() => {
            setPlusMenuOpen(false);
            cameraInputRef.current?.click();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-gray-700 hover:bg-[#F7F4EE]"
        >
          <span className="text-xl">📷</span>
          <span>Take Photo</span>
        </button>

        {/* Upload File */}
<button
  type="button"
  onClick={() => {
    setPlusMenuOpen(false);
    documentInputRef.current?.click();
  }}
  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-gray-700 hover:bg-[#F7F4EE]"
>
  <span className="text-xl">📄</span>
  <span>Upload PDF / TXT</span>
</button>

        {/* Voice Input */}
        <button
          type="button"
          onClick={() => {
            setPlusMenuOpen(false);
            startVoiceInput();
          }}
          disabled={loading}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-gray-700 hover:bg-[#F7F4EE] disabled:opacity-50"
        >
          <span className="text-xl">🎙️</span>
          <span>Voice Input</span>
        </button>
      </div>
    )}
  </div>

  {/* Message Input */}
  <input
    ref={inputRef}
    type="text"
    value={input}
    onChange={(event) => setInput(event.target.value)}
    placeholder={isListening ? "Listening..." : "Ask HomeAI anything..."}
    maxLength={2000}
    disabled={loading}
    aria-label="Message HomeAI"
    className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-gray-100"
  />

  {/* Send */}
  <button
    type="submit"
    disabled={loading || !input.trim()}
    aria-label="Send message"
    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C66A3D] text-xl text-white transition hover:bg-[#AD5732] disabled:cursor-not-allowed disabled:opacity-50"
  >
    ➤
  </button>
</form>

    </section>
  );
}
