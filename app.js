
"use strict";
/* =========================================
"use strict";

/* =====================================
   DOCUSAFE - DOCUMENT ARCHIVE
   Supabase Authentication + File Storage
===================================== */

const SUPABASE_URL =
  "https://vrzokbxujxloyrycjvyh.supabase.co";

// SIGAZA PUBLISHABLE KEY YAWE YA MBERE KURI UYU MURONGO
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XIY0vc-HpaHhjUnM4zSRGA_Z_skq1Eq";

const BUCKET = "docusafe-documents";

if (!window.supabase) {
  throw new Error("Supabase library failed to load.");
}

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const DocuSafe = {
  documents: [],

  el(id) {
    return document.getElementById(id);
  },

  message(id, text, type = "info") {
    const element = this.el(id);
    if (!element) return;
    element.textContent = text;
    element.style.color =
      type === "error" ? "#b42318" :
      type === "success" ? "#16803c" : "#64748b";
  },

  init() {
    this.setupLogin();
    this.setupLogout();
    this.setupNavigation();
    this.setupDocumentForm();
    this.setupSearch();
    this.checkSession();

    db.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        setTimeout(() => this.openDashboard(session.user), 0);
      }
      if (event === "SIGNED_OUT") {
        this.showLogin();
      }
    });
  },

  showLogin() {
    this.el("loginSection")?.classList.remove("hidden");
    this.el("dashboardSection")?.classList.add("hidden");
    if (this.el("password")) this.el("password").value = "";
  },

  async openDashboard(user) {
    this.el("loginSection")?.classList.add("hidden");
    this.el("dashboardSection")?.classList.remove("hidden");

    if (this.el("adminEmail")) {
      this.el("adminEmail").textContent = user.email || "";
    }

    this.showDocumentsSection();
    await this.loadDocuments();
  },

  async checkSession() {
    const { data, error } = await db.auth.getSession();

    if (error) {
      this.showLogin();
      return;
    }

    if (data.session) {
      await this.openDashboard(data.session.user);
    } else {
      this.showLogin();
    }
  },

  setupLogin() {
    const form = this.el("loginForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = this.el("email").value.trim();
      const password = this.el("password").value;
      const button = this.el("loginButton");

      button.disabled = true;
      button.textContent = "Signing in...";

      this.message("message", "Connecting securely...");

      try {
        const { data, error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        await this.openDashboard(data.user);
        this.message("message", "Welcome to DocuSafe!", "success");
      } catch (error) {
        this.message("message", "Login error: " + error.message, "error");
      } finally {
        button.disabled = false;
        button.textContent = "Administrator Login";
      }
    });
  },

  setupLogout() {
    this.el("logoutButton")?.addEventListener("click", async () => {
      const { error } = await db.auth.signOut();
      if (error) {
        alert("Logout error: " + error.message);
      } else {
        this.showLogin();
      }
    });
  },

  setupNavigation() {
    this.el("openDocumentForm")?.addEventListener("click", () => {
      this.el("documentFormSection")?.classList.remove("hidden");
      this.el("documentForm")?.scrollIntoView({ behavior: "smooth" });
    });

    this.el("closeDocumentForm")?.addEventListener("click", () => {
      this.el("documentFormSection")?.classList.add("hidden");
    });

    this.el("refreshDocumentsButton")?.addEventListener("click", () => {
      this.loadDocuments();
    });
  },

  showDocumentsSection() {
    this.el("documentFormSection")?.classList.add("hidden");
  },

  setupDocumentForm() {
    const form = this.el("documentForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const button = this.el("saveDocumentButton");
      const file = this.el("documentFile")?.files?.[0];

      if (!file) {
        this.message("documentMessage", "Please choose a document.", "error");
        return;
      }

      if (file.size > 50 * 1024 * 1024) {
        this.message("documentMessage", "File is larger than 50 MB.", "error");
        return;
      }

      button.disabled = true;
      button.textContent = "Saving document...";

      let uploadedPath = null;

      try {
        const { data: authData, error: authError } =
          await db.auth.getUser();

        if (authError || !authData.user) {
          throw new Error("Please sign in again.");
        }

        const user = authData.user;
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${user.id}/${Date.now()}_${safeName}`;

        const { error: uploadError } = await db.storage
          .from(BUCKET)
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false
          });

        if (uploadError) throw uploadError;
        uploadedPath = path;

        const record = {
          customer_name: this.el("customerName").value.trim(),
          customer_phone: this.el("customerPhone").value.trim() || null,
          category: this.el("documentCategory").value,
          document_title: this.el("documentTitle").value.trim(),
          work_date: this.el("workDate").value,
          work_description: this.el("workDescription").value.trim(),
          file_name: file.name,
          storage_path: path
        };

        const { error: saveError } = await db
          .from("documents")
          .insert(record);

        if (saveError) throw saveError;

        form.reset();
        this.el("documentFormSection")?.classList.add("hidden");
        this.message("documentMessage", "Document saved successfully!", "success");

        await this.loadDocuments();
      } catch (error) {
        console.error("DOCUSAFE SAVE ERROR:", error);

        // Remove uploaded file if saving its database record failed.
        if (uploadedPath) {
          await db.storage.from(BUCKET).remove([uploadedPath]);
        }

        this.message(
          "documentMessage",
          "Could not save document: " + error.message,
          "error"
        );
      } finally {
        button.disabled = false;
        button.textContent = "Save Document";
      }
    });
  },

  setupSearch() {
    this.el("documentSearchInput")?.addEventListener("input", () => {
      this.renderDocuments();
    });

    this.el("categoryFilter")?.addEventListener("change", () => {
      this.renderDocuments();
    });
  },

  async loadDocuments() {
    this.message("documentLoadingMessage", "Loading documents...");

    try {
      const { data, error } = await db
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      this.documents = data || [];
      this.updateStats();
      this.renderDocuments();

      this.message(
        "documentLoadingMessage",
        this.documents.length ? "" : "No documents saved yet."
      );
    } catch (error) {
      console.error("DOCUSAFE LOAD ERROR:", error);
      this.message(
        "documentLoadingMessage",
        "Could not load documents: " + error.message,
        "error"
      );
    }
  },

  updateStats() {
    const today = new Date().toLocaleDateString();

    const savedToday = this.documents.filter((doc) => {
      if (!doc.created_at) return false;
      return new Date(doc.created_at).toLocaleDateString() === today;
    }).length;

    if (this.el("totalDocuments")) {
      this.el("totalDocuments").textContent = this.documents.length;
    }
    if (this.el("todayDocuments")) {
      this.el("todayDocuments").textContent = savedToday;
    }
  },

  renderDocuments() {
    const list = this.el("documentList");
    if (!list) return;

    list.replaceChildren();

    const search = (this.el("documentSearchInput")?.value || "")
      .toLowerCase().trim();

    const category = this.el("categoryFilter")?.value || "";

    const filtered = this.documents.filter((doc) => {
      const searchable = [
        doc.customer_name,
        doc.customer_phone,
        doc.category,
        doc.document_title,
        doc.work_description,
        doc.file_name,
        doc.work_date
      ].join(" ").toLowerCase();

      return searchable.includes(search) &&
        (!category || doc.category === category);
    });

    this.el("documentEmptyMessage")?.classList.toggle(
      "hidden",
      filtered.length > 0
    );

    filtered.forEach((doc) => {
      const row = document.createElement("div");
      row.className = "document-row";

      const title = document.createElement("strong");
      title.textContent = doc.document_title || doc.file_name || "Document";

      const details = document.createElement("p");
      details.className = "muted";
      details.textContent =
        `Customer: ${doc.customer_name || "Not recorded"} | ` +
        `Category: ${doc.category || "Other"} | ` +
        `Work date: ${doc.work_date || "Not recorded"}`;

      const description = document.createElement("p");
      description.textContent = doc.work_description || "";

      const saved = document.createElement("small");
      saved.className = "muted";
      saved.textContent = doc.created_at
        ? "Saved: " + new Date(doc.created_at).toLocaleString()
        : "";

      const openButton = document.createElement("button");
      openButton.type = "button";
      openButton.className = "secondary";
      openButton.textContent = "Open / Download";
      openButton.addEventListener("click", () => this.openDocument(doc));

      row.append(title, details, description, saved, openButton);
      list.appendChild(row);
    });
  },

  async openDocument(doc) {
    if (!doc.storage_path) {
      alert("This record has no stored file path.");
      return;
    }

    try {
      const { data, error } = await db.storage
        .from(BUCKET)
        .createSignedUrl(doc.storage_path, 60);

      if (error) throw error;

      window.open(data.signedUrl, "_blank", "noopener");
    } catch (error) {
      alert("Could not open document: " + error.message);
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  if (
    !SUPABASE_PUBLISHABLE_KEY ||
    SUPABASE_PUBLISHABLE_KEY === "SHYIRAMO_PUBLISHABLE_KEY_YAWE"
  ) {
    alert("Add your Supabase Publishable key in app.js.");
    return;
  }

  DocuSafe.init();
});

   DOCUSAFE PROFESSIONAL 2.2
   Supabase Authentication & Error Detection
========================================= */

// SUPABASE CONFIGURATION
const SUPABASE_URL =
  "https://vrzokbxujxloyrycjvyh.supabase.co";

// Replace with your actual Supabase Publishable key
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_XIY0vc-HpaHhjUnM4zSRGA_Z_skq1Eq";
// Initialize Supabase
if (!window.supabase) {
  throw new Error("Supabase library failed to load.");
}

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);


// =========================================
// DOCUSAFE APPLICATION
// =========================================

const DocuSafe = {

  // INITIALIZE
  init() {
    console.log("DocuSafe 2.2 initialized.");

    this.setupLogin();
    this.setupLogout();
    this.checkSession();
    this.watchAuthentication();
  },


  // GET HTML ELEMENT
  el(id) {
    return document.getElementById(id);
  },


  // DISPLAY MESSAGE
  showMessage(message, type = "info") {
    const element = this.el("message");

    if (!element) {
      console.log(message);
      return;
    }

    element.textContent = message;
    element.className = "message " + type;
  },


  // SHOW DASHBOARD
  showDashboard(user) {
    const login = this.el("loginSection");
    const dashboard = this.el("dashboardSection");
    const adminEmail = this.el("adminEmail");

    if (login) {
      login.classList.add("hidden");
    }

    if (dashboard) {
      dashboard.classList.remove("hidden");
    }

    if (adminEmail) {
      adminEmail.textContent = user.email || "";
    }

    console.log("Admin signed in successfully.");
  },


  // SHOW LOGIN
  showLogin() {
    const login = this.el("loginSection");
    const dashboard = this.el("dashboardSection");

    if (dashboard) {
      dashboard.classList.add("hidden");
    }

    if (login) {
      login.classList.remove("hidden");
    }

    const password = this.el("password");

    if (password) {
      password.value = "";
    }
  },


  // =========================================
  // LOGIN
  // =========================================

  setupLogin() {
    const form = this.el("loginForm");

    if (!form) {
      console.error("Login form was not found.");
      return;
    }

    form.addEventListener("submit", async (event) => {

      event.preventDefault();

      const email = this.el("email")?.value.trim();
      const password = this.el("password")?.value;
      const button = this.el("loginButton");

      if (!email || !password) {
        this.showMessage(
          "Please enter your email and password.",
          "error"
        );
        return;
      }

      if (button) {
        button.disabled = true;
        button.textContent = "Signing in...";
      }

      this.showMessage("Connecting securely...", "info");

      try {

        const { data, error } =
          await db.auth.signInWithPassword({
            email: email,
            password: password
          });

        if (error) {
          throw error;
        }

        if (!data.user) {
          throw new Error("No authenticated user was returned.");
        }

        this.showMessage(
          "Welcome to DocuSafe!",
          "success"
        );

        this.showDashboard(data.user);

      } catch (error) {

        console.error("DOCUSAFE LOGIN ERROR:", error);

        this.showMessage(
          "Login error: " + error.message,
          "error"
        );

      } finally {

        if (button) {
          button.disabled = false;
          button.textContent = "Sign in to DocuSafe";
        }

      }

    });
  },


  // =========================================
  // LOGOUT
  // =========================================

  setupLogout() {

    const button = this.el("logoutButton");

    if (!button) return;

    button.addEventListener("click", async () => {

      button.disabled = true;
      button.textContent = "Signing out...";

      try {

        const { error } = await db.auth.signOut();

        if (error) {
          throw error;
        }

        this.showLogin();

      } catch (error) {

        console.error("DOCUSAFE LOGOUT ERROR:", error);

        alert("Logout error: " + error.message);

      } finally {

        button.disabled = false;
        button.textContent = "Sign out";

      }

    });

  },


  // =========================================
  // CHECK EXISTING SESSION
  // =========================================

  async checkSession() {

    try {

      const { data, error } =
        await db.auth.getSession();

      if (error) {
        throw error;
      }

      if (data.session) {
        this.showDashboard(data.session.user);
      } else {
        this.showLogin();
      }

    } catch (error) {

      console.error("SESSION ERROR:", error);

      this.showLogin();

    }

  },


  // =========================================
  // AUTHENTICATION EVENTS
  // =========================================

  watchAuthentication() {

    db.auth.onAuthStateChange((event, session) => {

      if (event === "SIGNED_IN" && session) {
        this.showDashboard(session.user);
      }

      if (event === "SIGNED_OUT") {
        this.showLogin();
      }

    });

  }

};


// =========================================
// START APPLICATION
// =========================================

document.addEventListener("DOMContentLoaded", () => {

  if (
    !SUPABASE_PUBLISHABLE_KEY ||
    SUPABASE_PUBLISHABLE_KEY ===
    "PASTE_YOUR_PUBLISHABLE_KEY_HERE"
  ) {

    alert(
      "DocuSafe setup required: Add your Supabase Publishable key in app.js."
    );

    return;
  }

  DocuSafe.init();

});
