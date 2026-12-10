// Muallif: Akramova Sevinch att
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, writeBatch, query, orderBy, limit,
  onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCYaB_PypFU4Y8MYQgKKXZjjHYchqVF2pw",
  authDomain: "myhost-uz.firebaseapp.com",
  projectId: "myhost-uz",
  storageBucket: "myhost-uz.firebasestorage.app",
  messagingSenderId: "831954267396",
  appId: "1:831954267396:web:6edcc2145f129b87153451"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const projectsCol = collection(db, "projects");

const $ = (id) => document.getElementById(id);
const MAX_BYTES = 900000;
const PAGE = 12;
const COOLDOWN = 30000;

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function timeAgo(date) {
  const s = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (s < 45) return "hozirgina";
  const m = Math.floor(s / 60);
  if (m < 60) return `${Math.max(m, 1)} daqiqa oldin`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} soat oldin`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} kun oldin`;
  return date.toLocaleDateString("uz-UZ");
}

function colorFor(text) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h},70%,45%), hsl(${(h + 50) % 360},70%,40%))`;
}

function viewUrl(id) {
  return new URL("view.html?id=" + id, location.href).href;
}

// ---------- Forma ----------
const form = $("projectForm");
const titleIn = $("pTitle");
const authorIn = $("pAuthor");
const fileIn = $("pFile");
const codeIn = $("pCode");
const sendBtn = $("pSend");
const statusEl = $("pStatus");
const resultBox = $("pResult");

if (authorIn) {
  authorIn.value = store.get("mh_name", "");
  authorIn.addEventListener("input", () => store.set("mh_name", authorIn.value));
}

if (fileIn && codeIn && statusEl && titleIn) {
  fileIn.addEventListener("change", () => {
    const file = fileIn.files[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      statusEl.textContent = "Fayl katta (900 KB dan oshmasin).";
      fileIn.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      codeIn.value = String(reader.result || "");
      if (!titleIn.value.trim()) titleIn.value = file.name.replace(/\.(html?|HTML?)$/, "");
      statusEl.textContent = "Fayl o'qildi ✅ Endi «Joylash» ni bosing.";
    };
    reader.onerror = () => { statusEl.textContent = "Faylni o'qib bo'lmadi."; };
    reader.readAsText(file);
  });
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))
  ]);
}

if (form && titleIn && authorIn && codeIn && sendBtn && statusEl && resultBox) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    resultBox.hidden = true;

    const title = titleIn.value.trim();
    const author = authorIn.value.trim();
    const html = codeIn.value;

    if (!title || !author) return;
    if (!html.trim() || !html.includes("<")) {
      statusEl.textContent = "HTML fayl tanlang yoki kodni qo'ying.";
      return;
    }
    if (new Blob([html]).size > MAX_BYTES) {
      statusEl.textContent = "Kod juda katta (900 KB dan oshmasin).";
      return;
    }
    const wait = COOLDOWN - (Date.now() - store.get("mh_last_project", 0));
    if (wait > 0) {
      statusEl.textContent = `Iltimos, ${Math.ceil(wait / 1000)} soniyadan keyin yana joylang ⏳`;
      return;
    }

    sendBtn.disabled = true;
    sendBtn.textContent = "Joylanmoqda...";
    statusEl.textContent = "";

    try {
      const metaRef = doc(projectsCol);
      const fileRef = doc(db, "projectFiles", metaRef.id);
      const batch = writeBatch(db);
      batch.set(metaRef, {
        title: title.slice(0, 80),
        author: author.slice(0, 100),
        authorCredit: "Akramova Sevinch att",
        createdAt: serverTimestamp()
      });
      batch.set(fileRef, { html });
      await withTimeout(batch.commit(), 20000);

      store.set("mh_last_project", Date.now());
      const url = viewUrl(metaRef.id);
      if ($("pLink")) {
        $("pLink").href = url;
        $("pLink").textContent = url;
      }
      resultBox.hidden = false;
      statusEl.textContent = "Loyihangiz joylandi 🎉";
      form.reset();
      authorIn.value = store.get("mh_name", "");
    } catch (err) {
      console.error(err);
      statusEl.textContent = err.message === "timeout"
        ? "Internet sekin. Kodingiz joyida turibdi, yana urinib ko'ring."
        : "Joylab bo'lmadi. Kodingiz joyida turibdi, yana urinib ko'ring.";
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Joylash →";
    }
  });
}

if ($("pCopy") && $("pLink")) {
  $("pCopy").addEventListener("click", async () => {
    const url = $("pLink").href;
    try {
      await navigator.clipboard.writeText(url);
      $("pCopy").textContent = "Nusxalandi ✅";
    } catch {
      $("pCopy").textContent = "Havolani qo'lda nusxalang";
    }
    setTimeout(() => { $("pCopy").textContent = "Nusxalash"; }, 2500);
  });
}

// ---------- Ommaviy loyihalar ----------
const grid = $("projectGrid");
const moreBtn = $("pMore");
let limitN = PAGE;
let unsub = null;

function render(docs) {
  if (!grid) return;
  grid.textContent = "";
  if (!docs.length) {
    grid.appendChild(el("p", "loading", "Hozircha loyihalar yo'q. Birinchi bo'ling! ✨"));
    return;
  }
  docs.forEach((d) => {
    const data = d.data({ serverTimestamps: "estimate" });
    const title = data.title || "Nomsiz loyiha";

    const card = el("article", "project-card");
    const cover = el("div", "project-cover", title.trim().charAt(0).toUpperCase() || "?");
    cover.style.background = colorFor(title);

    const body = el("div", "project-body");
    body.appendChild(el("h3", "", title));
    const meta = (data.author || "Noma'lum") +
      (data.createdAt && data.createdAt.toDate ? " • " + timeAgo(data.createdAt.toDate()) : "");
    body.appendChild(el("p", "project-meta", meta));

    const actions = el("div", "project-actions");
    const open = el("a", "primary-btn small", "Ochish ↗");
    open.href = viewUrl(d.id);
    open.target = "_blank";
    open.rel = "noopener";

    const copy = el("button", "ghost-btn small", "Havola");
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(viewUrl(d.id)); copy.textContent = "Nusxalandi ✅"; }
      catch { copy.textContent = "Xato"; }
      setTimeout(() => { copy.textContent = "Havola"; }, 2000);
    });

    actions.append(open, copy);
    body.appendChild(actions);
    card.append(cover, body);
    grid.appendChild(card);
  });
}

function subscribe() {
  if (!grid) return;
  if (unsub) unsub();
  const q = query(projectsCol, orderBy("createdAt", "desc"), limit(limitN));
  unsub = onSnapshot(
    q,
    (snap) => {
      render(snap.docs);
      if (moreBtn) moreBtn.hidden = snap.size < limitN;
    },
    (err) => {
      console.error(err);
      grid.textContent = "";
      grid.appendChild(el("p", "loading", "Loyihalarni yuklab bo'lmadi. Sahifani yangilang."));
    }
  );
}

if (moreBtn) {
  moreBtn.addEventListener("click", () => { limitN += PAGE; subscribe(); });
}
subscribe();
