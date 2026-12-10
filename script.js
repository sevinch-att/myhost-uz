
// MyHost.uz — asosiy JavaScript

const API_URL = "/.netlify/functions/api";

// Mobil menyu
const menuToggle = document.getElementById("menuToggle");
const nav = document.getElementById("nav");

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    nav.classList.toggle("open");
  });

  nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
    });
  });
}

// Xabarlarni xavfsiz ko'rsatish
function createFeedbackElement(item) {
  const card = document.createElement("article");
  card.className = "feedback-item";

  const name = document.createElement("strong");
  name.textContent = item.user_name;

  const message = document.createElement("p");
  message.textContent = item.message;

  const date = document.createElement("time");

  if (item.created_at) {
    const parsedDate = new Date(item.created_at);
    date.textContent = Number.isNaN(parsedDate.getTime())
      ? ""
      : parsedDate.toLocaleString("uz-UZ");
  }

  card.append(name, message, date);
  return card;
}

// Saqlangan fikrlarni yuklash
async function loadFeedback() {
  const list = document.getElementById("feedbackList");
  if (!list) return;

  list.textContent = "Fikrlar yuklanmoqda...";

  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("Fikrlarni yuklab bo'lmadi");

    const result = await response.json();

    list.replaceChildren();

    if (!result.success || !Array.isArray(result.feedback)) {
      throw new Error("Server javobi noto'g'ri");
    }

    if (result.feedback.length === 0) {
      const empty = document.createElement("p");
      empty.className = "no-feedback";
      empty.textContent = "Hozircha fikrlar yo'q. Birinchi bo'lib fikr yozing!";
      list.appendChild(empty);
      return;
    }

    result.feedback.forEach(item => {
      list.appendChild(createFeedbackElement(item));
    });

  } catch (error) {
    list.textContent = "Fikrlarni yuklashda xatolik. Keyinroq urinib ko'ring.";
    console.error(error);
  }
}

// Yangi fikr yuborish
const feedbackForm = document.getElementById("feedbackForm");

if (feedbackForm) {
  feedbackForm.addEventListener("submit", async event => {
    event.preventDefault();

    const nameInput = document.getElementById("userName");
    const messageInput = document.getElementById("userMessage");
    const sendButton = document.getElementById("sendButton");
    const status = document.getElementById("formStatus");

    const user_name = nameInput.value.trim();
    const message = messageInput.value.trim();

    if (!user_name || !message) {
      status.textContent = "Iltimos, barcha maydonlarni to'ldiring.";
      return;
    }

    sendButton.disabled = true;
    sendButton.textContent = "Yuborilmoqda...";
    status.textContent = "";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ user_name, message })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Xabar yuborilmadi");
      }

      status.textContent = "Fikringiz muvaffaqiyatli saqlandi! 💗";
      feedbackForm.reset();

      await loadFeedback();

    } catch (error) {
      status.textContent = error.message || "Xatolik yuz berdi.";
      console.error(error);
    } finally {
      sendButton.disabled = false;
      sendButton.textContent = "Taklifni yuborish →";
    }
  });
}

// Sahifa ochilganda fikrlarni ko'rsatish
loadFeedback();

