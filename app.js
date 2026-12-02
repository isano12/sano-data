
"use strict";
/* =========================================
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
