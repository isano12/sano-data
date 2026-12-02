
"use strict";

/* =================================
   DOCUSAFE 2.1
   Supabase Authentication
================================= */

// SUPABASE CONFIGURATION
const SUPABASE_URL = "https://vrzokbxujxloyrycjvyh.supabase.co";

// Shyiramo Publishable key yawe aha
const SUPABASE_PUBLISHABLE_KEY = "PASTE_YOUR_PUBLISHABLE_KEY_HERE";

// Create Supabase connection
const db = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const DocuSafe = {

  init() {
    console.log("DocuSafe connected.");

    this.setupLogin();
    this.checkSession();
  },

  el(id) {
    return document.getElementById(id);
  },

  showMessage(message, type = "info") {
    const element = this.el("message");

    if (!element) return;

    element.textContent = message;
    element.className = "message " + type;
  },

  async setupLogin() {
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
            email,
            password
          });

        if (error) throw error;

        this.showMessage(
          "Login successful! Welcome to DocuSafe.",
          "success"
        );

        console.log("Authenticated user:", data.user.email);

      } catch (error) {
        console.error("Login error:", error);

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

  async checkSession() {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      if (data.session) {
        this.showMessage(
          "You are already signed in.",
          "success"
        );
      }

    } catch (error) {
      console.error("Session check failed:", error);
    }
  }

};

document.addEventListener("DOMContentLoaded", () => {
  DocuSafe.init();
});
