// CampusFind - Firebase Authentication, Firestore CRUD and client-side filters.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const $ = id => document.getElementById(id);
let auth, db, currentUser = null, unsubscribeItems = null, allItems = [], currentFilter = "all", messageTimer;
const configured = Boolean(firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_"));
const categories = ["Documents", "Electronics", "Accessories", "Books & Notes", "Clothing", "Keys & Cards", "Other"];
function showMessage(text, type = "ok") { const box = $("message"); box.textContent = text; box.className = `message ${type}`; clearTimeout(messageTimer); messageTimer = setTimeout(() => box.classList.add("hidden"), 4500); }
const errorText = err => ({"auth/email-already-in-use":"This email already has an account. Please sign in.","auth/invalid-email":"Please enter a valid email address.","auth/weak-password":"Password must be at least 6 characters.","auth/invalid-credential":"Incorrect email or password.","auth/operation-not-allowed":"Enable Email/Password sign-in in Firebase Console.","auth/unauthorized-domain":"Add this domain in Firebase Authentication > Settings > Authorized domains.","permission-denied":"Firestore blocked this action. Check your Security Rules.","failed-precondition":"Firestore needs configuration. Check the Firebase Console."}[err.code] || err.message || "Something went wrong.");
if (configured) { const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app); } else $("configWarning").classList.remove("hidden");

$("btnSignUp").onclick = async () => { if (!configured) return showMessage("Add your Firebase configuration first.", "err"); try { await createUserWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); showMessage("Account created successfully. Welcome to CampusFind!"); } catch (e) { showMessage(errorText(e), "err"); } };
$("btnSignIn").onclick = async () => { if (!configured) return showMessage("Add your Firebase configuration first.", "err"); try { await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); } catch (e) { showMessage(errorText(e), "err"); } };
$("btnSignOut").onclick = () => signOut(auth).catch(e => showMessage(errorText(e), "err"));
if (configured) onAuthStateChanged(auth, user => {
  currentUser = user;
  if (user) { $("authBadge").textContent = user.email; $("authSection").classList.add("hidden"); $("appSection").classList.remove("hidden"); $("btnSignOut").classList.remove("hidden"); listenToItems(); }
  else { $("authBadge").textContent = "Not signed in"; $("authSection").classList.remove("hidden"); $("appSection").classList.add("hidden"); $("btnSignOut").classList.add("hidden"); if (unsubscribeItems) unsubscribeItems(); unsubscribeItems = null; allItems = []; $("itemList").innerHTML = ""; }
});

$("btnPost").onclick = async () => {
  if (!currentUser) return showMessage("Please sign in first.", "err");
  const data = { type: $("itemType").value, category: $("itemCategory").value, title: $("itemTitle").value.trim(), description: $("itemDesc").value.trim(), location: $("itemLocation").value.trim(), itemDate: $("itemDate").value, contact: $("itemContact").value.trim() };
  if (!data.title || !data.location || !data.itemDate || !data.contact) return showMessage("Please complete all fields marked with *.", "err");
  if (!categories.includes(data.category)) return showMessage("Please choose a valid category.", "err");
  const button = $("btnPost"); button.disabled = true; button.textContent = "Publishing...";
  try { await addDoc(collection(db, "items"), { ...data, status: "open", ownerUid: currentUser.uid, ownerName: currentUser.displayName || currentUser.email.split("@")[0], createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    ["itemTitle", "itemDesc", "itemLocation", "itemDate", "itemContact"].forEach(id => $(id).value = ""); $("itemType").value = "lost"; $("itemCategory").value = "Documents"; showMessage("Your post has been published!");
  } catch (e) { showMessage(errorText(e), "err"); } finally { button.disabled = false; button.textContent = "＋ Publish post"; }
};
function listenToItems() { if (unsubscribeItems) unsubscribeItems(); unsubscribeItems = onSnapshot(collection(db, "items"), snap => { allItems = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderItems(); }, e => showMessage(errorText(e), "err")); }
function safeDate(value) { if (!value) return "Date not provided"; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
function make(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
function updateStats() { $("totalCount").textContent = allItems.length; $("lostCount").textContent = allItems.filter(i => i.type === "lost").length; $("foundCount").textContent = allItems.filter(i => i.type === "found").length; $("resolvedCount").textContent = allItems.filter(i => i.status === "resolved").length; }
function renderItems() {
  updateStats(); const list = $("itemList"); list.replaceChildren();
  const term = $("searchInput").value.trim().toLowerCase(); const status = $("statusFilter").value; const mineOnly = $("myPostsFilter").value === "mine";
  let items = [...allItems].sort((a,b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  items = items.filter(item => (currentFilter === "all" || item.type === currentFilter) && (status === "all" || item.status === status) && (!$("hideResolved").checked || item.status !== "resolved") && (!mineOnly || item.ownerUid === currentUser.uid) && (!term || [item.title,item.description,item.location,item.category].some(v => String(v || "").toLowerCase().includes(term))));
  $("countLabel").textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
  if (!items.length) { const empty = make("div", "empty"); empty.append(make("div", "empty-icon", "⌕"), make("h3", "", "No matching posts"), make("p", "muted", "Try changing your search or filters.")); list.append(empty); return; }
  items.forEach(item => {
    const mine = item.ownerUid === currentUser.uid; const card = make("article", `item ${item.type}${item.status === "resolved" ? " resolved" : ""}`);
    const head = make("div", "item-head"); head.append(make("div", "avatar", item.type === "lost" ? "⌕" : "🎁")); const main = make("div", "item-main"); main.append(make("h3", "", item.title)); const chips = make("div", "chips"); chips.append(make("span", `tag ${item.type}`, item.type.toUpperCase()), make("span", "tag category", item.category || "Other")); if (item.status === "resolved") chips.append(make("span", "tag resolved", "RESOLVED")); else chips.append(make("span", "tag open", "OPEN")); main.append(chips); head.append(main); card.append(head);
    card.append(make("p", "desc", item.description || "No description provided.")); const info = make("div", "info"); info.append(make("span", "", `⌖ ${item.location}`), make("span", "", `▦ ${safeDate(item.itemDate)}`), make("span", "", `☎ ${item.contact}`)); card.append(info);
    const meta = make("div", "meta", `Posted by ${item.ownerName || "Student"}${mine ? " · You" : ""} · ${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : "Just now"}`); card.append(meta);
    if (mine) { const actions = make("div", "actions"); const action = (label, cls, fn) => { const b = make("button", `mini ${cls}`, label); b.type = "button"; b.onclick = fn; actions.append(b); }; action(item.status === "resolved" ? "↩ Reopen" : "✓ Mark resolved", "ok", () => setStatus(item.id, item.status === "resolved" ? "open" : "resolved")); action("✎ Edit", "", () => openEdit(item)); action("Delete", "danger", () => removeItem(item.id)); card.append(actions); }
    list.append(card);
  });
}
async function setStatus(id, status) { try { await updateDoc(doc(db, "items", id), { status, updatedAt: serverTimestamp() }); showMessage(status === "resolved" ? "Post marked as resolved." : "Post reopened."); } catch(e) { showMessage(errorText(e), "err"); } }
function openEdit(item) { $("editId").value = item.id; $("editType").value = item.type; $("editCategory").value = item.category || "Other"; $("editTitleInput").value = item.title || ""; $("editDesc").value = item.description || ""; $("editLocation").value = item.location || ""; $("editDate").value = item.itemDate || ""; $("editContact").value = item.contact || ""; $("editModal").classList.remove("hidden"); $("editTitleInput").focus(); }
function closeEdit() { $("editModal").classList.add("hidden"); }
$("closeEdit").onclick = closeEdit; $("cancelEdit").onclick = closeEdit; $("editModal").addEventListener("click", e => { if (e.target === $("editModal")) closeEdit(); });
$("saveEdit").onclick = async () => { const id = $("editId").value; const data = { type: $("editType").value, category: $("editCategory").value, title: $("editTitleInput").value.trim(), description: $("editDesc").value.trim(), location: $("editLocation").value.trim(), itemDate: $("editDate").value, contact: $("editContact").value.trim(), updatedAt: serverTimestamp() }; if (!data.title || !data.location || !data.itemDate || !data.contact) return showMessage("Please complete all required fields.", "err"); try { await updateDoc(doc(db, "items", id), data); closeEdit(); showMessage("Your post has been updated."); } catch(e) { showMessage(errorText(e), "err"); } };
async function removeItem(id) { if (!confirm("Delete this post permanently? This cannot be undone.")) return; try { await deleteDoc(doc(db, "items", id)); showMessage("Post deleted."); } catch(e) { showMessage(errorText(e), "err"); } }
document.querySelectorAll(".filter").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".filter").forEach(b => b.classList.remove("active")); btn.classList.add("active"); currentFilter = btn.dataset.filter; renderItems(); }));
["hideResolved", "searchInput", "statusFilter", "myPostsFilter"].forEach(id => $(id).addEventListener(id === "searchInput" ? "input" : "change", renderItems));
