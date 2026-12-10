// Muallif: Akramova Sevinch att
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// 1) SHU YERGA o'zingizning Firebase configingizni qo'ying
const firebaseConfig = {
  apiKey: "AIzaSyCYaB_PypFU4Y8MYQgKKXZjjHYchqVF2pw",
  authDomain: "myhost-uz.firebaseapp.com",
  projectId: "myhost-uz",
  storageBucket: "myhost-uz.firebasestorage.app",
  messagingSenderId: "831954267396",
  appId: "1:831954267396:web:6edcc2145f129b87153451"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const feedbackCol = collection(db, "feedback");

// Menyu tugmasi
const menuToggle = document.getElementById("menuToggle");
const nav = document.getElementById("nav");
if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => nav.classList.toggle("open"));
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => nav.classList.remove("open"))
  );
}

// Forma
const form = document.getElementById("feedbackForm");
const nameInput = document.getElementById("userName");
const messageInput = document.getElementById("userMessage");
const sendButton = document.getElementById("sendButton");
const statusEl = document.getElementById("formStatus");
const listEl = document.getElementById("feedbackList");

if (form && nameInput && messageInput && sendButton && statusEl) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const message = messageInput.value.trim();
    if (!name || !message) return;

    sendButton.disabled = true;
    statusEl.textContent = "Yuborilmoqda...";

    try {
      await addDoc(feedbackCol, {
        name: name.slice(0, 100),
        message: message.slice(0, 2000),
        authorCredit: "Akramova Sevinch att",
        createdAt: serverTimestamp()
      });
      form.reset();
      statusEl.textContent = "Rahmat! Fikringiz saqlandi ✅";
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Xatolik yuz berdi. Keyinroq urinib ko'ring.";
    } finally {
      sendButton.disabled = false;
    }
  });
}

// Fikrlar ro'yxati (real vaqtda yangilanadi)
if (listEl) {
  const q = query(feedbackCol, orderBy("createdAt", "desc"), limit(100));

  onSnapshot(
    q,
    (snapshot) => {
      listEl.innerHTML = "";

      if (snapshot.empty) {
        const p = document.createElement("p");
        p.className = "loading";
        p.textContent = "Hozircha fikrlar yo'q. Birinchi bo'ling!";
        listEl.appendChild(p);
        return;
      }

      snapshot.forEach((doc) => {
        const data = doc.data();

        const item = document.createElement("div");
        item.className = "feedback-item";
        item.style.cssText =
          "padding:12px 14px;margin:10px 0;border-radius:12px;background:rgba(255,255,255,0.06);";

        const nameEl = document.createElement("strong");
        nameEl.textContent = data.name || "Noma'lum";

        const msgEl = document.createElement("p");
        msgEl.style.margin = "6px 0 0";
        msgEl.textContent = data.message || "";

        item.appendChild(nameEl);
        item.appendChild(msgEl);

        if (data.createdAt && data.createdAt.toDate) {
          const dateEl = document.createElement("small");
          dateEl.style.opacity = "0.6";
          dateEl.style.display = "block";
          dateEl.style.marginTop = "6px";
          dateEl.textContent = data.createdAt.toDate().toLocaleString("uz-UZ");
          item.appendChild(dateEl);
        }

        listEl.appendChild(item);
      });
    },
    (err) => {
      console.error(err);
      listEl.innerHTML = "";
      const p = document.createElement("p");
      p.className = "loading";
      p.textContent = "Fikrlarni yuklab bo'lmadi.";
      listEl.appendChild(p);
    }
  );
}
