
"use strict";

/* =========================================
   DOCUSAFE - DOCUMENT ARCHIVE
   Supabase Authentication + File Storage
========================================= */

const SUPABASE_URL = "https://vrzokbxujxloyrycjvyh.supabase.co";

// Shyiramo Publishable key yawe nyayo hano.
const SUPABASE_PUBLISHABLE_KEY = "SHYIRAMO_PUBLISHABLE_KEY_YAWE";

const BUCKET = "docusafe-documents";

if (!window.supabase) {
  throw new Error("Supabase library failed to load. Check index.html.");
}

if (
  !SUPABASE_PUBLISHABLE_KEY ||
  SUPABASE_PUBLISHABLE_KEY === "SHYIRAMO_PUBLISHABLE_KEY_YAWE"
) {
  throw new Error("Shyiramo Supabase Publishable key muri app.js.");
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
  },

  async openDashboard(user) {
    this.el("loginSection")?.classList.add("hidden");
    this.el("dashboardSection")?.classList.remove("hidden");

    if (this.el("adminEmail")) {
      this.el("adminEmail").textContent = user.email || "";
    }

    await this.loadDocuments();
  },

  async checkSession() {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      if (data.session) {
        await this.openDashboard(data.session.user);
      } else {
        this.showLogin();
      }
    } catch (error) {
      console.error("SESSION ERROR:", error);
      this.showLogin();
      this.message("message", error.message, "error");
    }
  },

  setupLogin() {
    const form = this.el("loginForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = this.el("email")?.value.trim();
      const password = this.el("password")?.value;
      const button = this.el("loginButton");

      if (!email || !password) {
        this.message("message", "Injiza email na password.", "error");
        return;
      }

      if (button) {
        button.disabled = true;
        button.textContent = "Signing in...";
      }

      this.message("message", "Connecting...");

      try {
        const { data, error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        await this.openDashboard(data.user);
        this.message("message", "Winjiye muri DocuSafe neza.", "success");
      } catch (error) {
        console.error("LOGIN ERROR:", error);
        this.message("message", "Login error: " + error.message, "error");
      } finally {
        if (button) {
          button.disabled = false;
          button.textContent = "Administrator Login";
        }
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

  setupDocumentForm() {
    const form = this.el("documentForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const button = this.el("saveDocumentButton");
      const file = this.el("documentFile")?.files?.[0];

      if (!file) {
        this.message("documentMessage", "Hitamo file ushaka kubika.", "error");
        return;
      }

      if (file.size > 50 * 1024 * 1024) {
        this.message("documentMessage", "File irenze 50 MB.", "error");
        return;
      }

      if (button) {
        button.disabled = true;
        button.textContent = "Saving document...";
      }

      let uploadedPath = null;

      try {
        const { data: authData, error: authError } =
          await db.auth.getUser();

        if (authError || !authData.user) {
          throw new Error("Ongera winjire muri DocuSafe.");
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
          customer_name: this.el("customerName")?.value.trim(),
          customer_phone: this.el("customerPhone")?.value.trim() || null,
          category: this.el("documentCategory")?.value,
          document_title: this.el("documentTitle")?.value.trim(),
          work_date: this.el("workDate")?.value || null,
          work_description: this.el("workDescription")?.value.trim(),
          file_name: file.name,
          storage_path: path
        };

        const { error: saveError } = await db
          .from("documents")
          .insert(record);

        if (saveError) throw saveError;

        form.reset();
        this.el("documentFormSection")?.classList.add("hidden");

        this.message(
          "documentMessage",
          "Document yabitswe neza!",
          "success"
        );

        await this.loadDocuments();
      } catch (error) {
        console.error("DOCUSAFE SAVE ERROR:", error);

        if (uploadedPath) {
          await db.storage.from(BUCKET).remove([uploadedPath]);
        }

        this.message(
          "documentMessage",
          "Kubika byanze: " + error.message,
          "error"
        );
      } finally {
        if (button) {
          button.disabled = false;
          button.textContent = "Save Document";
        }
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
        this.documents.length ? "" : "Nta nyandiko zirabikwa."
      );
    } catch (error) {
      console.error("DOCUSAFE LOAD ERROR:", error);

      this.message(
        "documentLoadingMessage",
        "Gufungura inyandiko byanze: " + error.message,
        "error"
      );
    }
  },

  updateStats() {
    const today = new Date().toLocaleDateString();

    const savedToday = this.documents.filter((doc) => {
      return doc.created_at &&
        new Date(doc.created_at).toLocaleDateString() === today;
    }).length;

    const categories = new Set(
      this.documents.map((doc) => doc.category).filter(Boolean)
    );

    if (this.el("totalDocuments")) {
      this.el("totalDocuments").textContent = this.documents.length;
    }

    if (this.el("todayDocuments")) {
      this.el("todayDocuments").textContent = savedToday;
    }

    if (this.el("totalCategories")) {
      this.el("totalCategories").textContent = categories.size;
    }
  },

  renderDocuments() {
    const list = this.el("documentList");
    if (!list) return;

    list.replaceChildren();

    const search = (
      this.el("documentSearchInput")?.value || ""
    ).toLowerCase().trim();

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
      title.textContent =
        doc.document_title || doc.file_name || "Document";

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

      openButton.addEventListener("click", async () => {
        if (!doc.storage_path) {
          alert("File location ntibonetse.");
          return;
        }

        openButton.disabled = true;
        openButton.textContent = "Opening...";

        try {
          const { data, error } = await db.storage
            .from(BUCKET)
            .createSignedUrl(doc.storage_path, 60);

          if (error) throw error;

          window.open(data.signedUrl, "_blank", "noopener,noreferrer");
        } catch (error) {
          console.error("FILE OPEN ERROR:", error);
          alert("Gufungura file byanze: " + error.message);
        } finally {
          openButton.disabled = false;
          openButton.textContent = "Open / Download";
        }
      });

      row.append(
        title,
        details,
        description,
        saved,
        openButton
      );

      list.appendChild(row);
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  try {
    DocuSafe.init();
  } catch (error) {
    console.error("DOCUSAFE START ERROR:", error);
    alert("DocuSafe error: " + error.message);
  }
});
