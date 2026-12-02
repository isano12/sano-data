
"use strict";

/* =================================
   DOCUSAFE PROFESSIONAL 2.0
   Main Application
================================= */

const DocuSafe = {

  customers: [],
  currentUser: null,

  // APPLICATION INITIALIZATION
  init() {
    console.log("DocuSafe initialized.");

    this.loadCustomers();
    this.setupLoginForm();
    this.setupCustomerForm();
    this.setupSearch();
    this.setupNavigation();
    this.setupLogout();
    this.updateDashboard();
  },

  // SAFE ELEMENT SELECTOR
  el(id) {
    return document.getElementById(id);
  },

  // DISPLAY MESSAGES
  showMessage(message, type = "info") {
    const element = this.el("message");

    if (!element) {
      alert(message);
      return;
    }

    element.textContent = message;
    element.className = `message ${type}`;
  },

  // LOGIN FORM
  setupLoginForm() {
    const form = this.el("loginForm");

    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const email = this.el("email")?.value.trim();
      const password = this.el("password")?.value;

      if (!email || !password) {
        this.showMessage(
          "Please enter your email and password.",
          "error"
        );
        return;
      }

      this.showMessage(
        "Secure authentication will be enabled when Supabase is connected.",
        "info"
      );
    });
  },

  // LOGOUT
  setupLogout() {
    const button = this.el("logout");

    if (!button) return;

    button.addEventListener("click", () => {
      this.logout();
    });
  },

  logout() {
    this.currentUser = null;
    this.showSection("login");
  },

  // NAVIGATION
  setupNavigation() {
    document.querySelectorAll("[data-page]").forEach(button => {
      button.addEventListener("click", () => {
        this.showSection(button.dataset.page);
      });
    });
  },

  showSection(sectionId) {
    document.querySelectorAll("[data-section]").forEach(section => {
      section.hidden = section.dataset.section !== sectionId;
    });
  },

  // CUSTOMER STORAGE
  loadCustomers() {
    try {
      const saved = localStorage.getItem(
        "docusafe_demo_customers"
      );

      this.customers = saved ? JSON.parse(saved) : [];

      if (!Array.isArray(this.customers)) {
        this.customers = [];
      }
    } catch (error) {
      console.error("Customer loading failed:", error);
      this.customers = [];
    }
  },

  saveCustomers() {
    try {
      localStorage.setItem(
        "docusafe_demo_customers",
        JSON.stringify(this.customers)
      );

      this.updateDashboard();
      this.renderCustomers();

      return true;
    } catch (error) {
      console.error("Saving failed:", error);
      alert("Unable to save customer data.");
      return false;
    }
  },

  // CUSTOMER FORM
  setupCustomerForm() {
    const form = this.el("customerForm");

    if (!form) return;

    form.addEventListener("submit", event => {
      event.preventDefault();

      const name = this.el("customerName")?.value.trim();
      const phone = this.el("customerPhone")?.value.trim();
      const service = this.el("customerService")?.value.trim();

      if (!name || !service) {
        alert("Name and service are required.");
        return;
      }

      const customer = {
        id: crypto.randomUUID(),
        name,
        phone,
        service,
        status: "Pending",
        createdAt: new Date().toISOString()
      };

      this.customers.unshift(customer);

      if (this.saveCustomers()) {
        form.reset();
        alert("Customer added successfully.");
      }
    });
  },

  // SEARCH CUSTOMERS
  setupSearch() {
    const search = this.el("customerSearch");

    if (!search) return;

    search.addEventListener("input", () => {
      this.renderCustomers(search.value);
    });
  },

  // DISPLAY CUSTOMERS
  renderCustomers(query = "") {
    const container = this.el("customerList");

    if (!container) return;

    const term = query.toLowerCase();

    const filtered = this.customers.filter(customer => {
      return [
        customer.name,
        customer.phone,
        customer.service
      ].join(" ").toLowerCase().includes(term);
    });

    container.replaceChildren();

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No customers found.";
      container.appendChild(empty);
      return;
    }

    filtered.forEach(customer => {
      const item = document.createElement("article");
      const name = document.createElement("strong");
      const details = document.createElement("p");
      const status = document.createElement("span");

      name.textContent = customer.name;
      details.textContent =
        `${customer.phone || "No phone"} · ${customer.service}`;

      status.textContent = customer.status;

      item.append(name, details, status);
      container.appendChild(item);
    });
  },

  // DASHBOARD STATISTICS
  updateDashboard() {
    const total = this.customers.length;

    const pending = this.customers.filter(
      c => c.status !== "Completed"
    ).length;

    const completed = this.customers.filter(
      c => c.status === "Completed"
    ).length;

    this.setText("totalCustomers", total);
    this.setText("pendingCustomers", pending);
    this.setText("completedCustomers", completed);

    this.renderCustomers();
  },

  setText(id, value) {
    const element = this.el(id);

    if (element) {
      element.textContent = value;
    }
  }

};

// START APPLICATION
document.addEventListener("DOMContentLoaded", () => {
  DocuSafe.init();
});
