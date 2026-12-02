
"use strict";

/* =================================
   DOCUSAFE PROFESSIONAL 2.1
   Supabase Authentication
================================= */

// SUPABASE CONFIGURATION
const SUPABASE_URL =
  "https://vrzokbxujxloyrycjvyh.supabase.co";

// Replace this with your Supabase PUBLISHABLE key
const SUPABASE_PUBLISHABLE_KEY =
  "PASTE_YOUR_PUBLISHABLE_KEY_HERE";

// Initialize Supabase
const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const DocuSafe = {

  // INITIALIZE APPLICATION
  init() {
    console.log("DocuSafe application started.");

    this.setupLogin();
    this.setupLogout();
    this.checkSession();
    this.watchAuthentication();
  },

  // GET HTML ELEMENT
  el(id) {
    return document.getElementById(id);
  },

  // SHOW LOGIN MESSAGE
  showMessage(message, type = "info") {
    const element = this.el("message");

    if (!element) return;

    element.textContent = message;
    element.className = "message " + type;
  },

  // SHOW DASHBOARD
  showDashboard(user) {
    this.el("loginSection").classList.add("hidden");
    this.el("dashboardSection").classList.remove("hidden");

    this.el("adminEmail").textContent = user.email || "";
  },

  // SHOW LOGIN PAGE
  showLogin() {
    this.el("dashboardSection").classList.add("hidden");
    this.el("loginSection").classList.remove("hidden");

    const email = this.el("email");
    const password = this.el("password");

    if (password) password.value = "";
    if (email) email.value = "";
  },

  // LOGIN
  setupLogin() {
    const form = this.el("loginForm");

    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = this.el("email").value.trim();
      const password = this.el("password").value;
      const button = this.el("loginButton");

      if (!email || !password) {
        this.showMessage(
          "Please enter your email and password.",
          "error"
        );
        return;
      }

      button.disabled = true;
      button.textContent = "Signing in...";

      try {
        const { data, error } =
          await db.auth.signInWithPassword({
            email: email,
            password: password
          });

        if (error) throw error;

        this.showDashboard(data.user);

      } catch (error) {
        console.error("Login failed:", error);

        this.showMessage(
          "Login failed. Please check your email and password.",
          "error"
        );

      } finally {
        button.disabled = false;
        button.textContent = "Sign in to DocuSafe";
      }
    });
  },

  // LOGOUT
  setupLogout() {
    const button = this.el("logoutButton");

    if (!button) return;

    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "Signing out...";

      try {
        const { error } = await db.auth.signOut();

        if (error) throw error;

        this.showLogin();

      } catch (error) {
        console.error("Logout failed:", error);
        alert("Unable to sign out. Please try again.");

      } finally {
        button.disabled = false;
        button.textContent = "Sign out";
      }
    });
  },

  // CHECK EXISTING SESSION
  async checkSession() {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      if (data.session) {
        this.showDashboard(data.session.user);
      }

    } catch (error) {
      console.error("Session check failed:", error);
    }
  },

  // WATCH LOGIN AND LOGOUT EVENTS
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

// START APPLICATION
document.addEventListener("DOMContentLoaded", () => {

  if (!window.supabase) {
    alert("Supabase library could not load. Check your internet connection.");
    return;
  }

  if (
    SUPABASE_PUBLISHABLE_KEY ===
    "PASTE_YOUR_PUBLISHABLE_KEY_HERE"
  ) {
    alert("Please add your Supabase Publishable key in app.js.");
    return;
  }

  DocuSafe.init();

});
