# 📊 Prometheus PromQL Queries Reference

This reference documents the PromQL (Prometheus Query Language) queries designed for the custom metrics instrumented in this application. 

By default, the OpenTelemetry-to-Prometheus exporter maps metrics by:
1. Converting dots (`.`) to underscores (`_`).
2. Suffixing standard counters with `_total`.
3. Converting attributes/labels to Prometheus tag-value pairs.

Below is the structured list of all expected PromQL queries organized by domain.

---

## 🧭 1. Navigation & Page Views Metrics

These queries monitor user routing, navigation frequency, and page-specific traffic density.

### Total Page Views across the App
* **Description:** The cumulative count of all page transitions / views.
* **Query:**
  ```promql
  sum({__name__="neev-web-frontend_enterprise_navigation_page_views_total"})
  ```

### Active Page Traffic Density (Views per Minute)
* **Description:** Monitors traffic frequency for each route, allowing you to identify active pages in real-time.
* **Query:**
  ```promql
  sum by (page) (rate({__name__="neev-web-frontend_enterprise_navigation_page_views_total"}[5m])) * 60
  ```

### Specific Page Views (e.g. Register Page Views)
* **Description:** Extracts the exact count or rate of page views for the `register` page from the generic page views metric.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_navigation_page_views_total", page="register"}[5m]))
  ```

### Top 5 Most Visited Pages (Past 1 Hour)
* **Description:** Ranks the most active application pages in the last hour.
* **Query:**
  ```promql
  topk(5, sum by (page) (increase({__name__="neev-web-frontend_enterprise_navigation_page_views_total"}[1h])))
  ```

### Direct vs. Relative Transition Shares
* **Description:** Traces where users navigate from to reach a given page.
* **Query:**
  ```promql
  sum by (page, navigation_from) (rate({__name__="neev-web-frontend_enterprise_navigation_page_views_total"}[5m]))
  ```

---

## 🔐 2. Authentication & Signup Funnel Metrics

These queries trace the health of user registration, signup conversions, and email verification.

### Registration Success Rate (%)
* **Description:** Percentage of initiated registration attempts that succeed.
* **Query:**
  ```promql
  (sum(rate({__name__="neev-web-frontend_enterprise_auth_register_success_total"}[5m])) / sum(rate({__name__="neev-web-frontend_enterprise_auth_register_attempts_total"}[5m]))) * 100
  ```

### Registration Failure Rate (%)
* **Description:** Percentage of registration attempts that fail due to validation errors, network issues, or duplicate credentials.
* **Query:**
  ```promql
  (sum(rate({__name__="neev-web-frontend_enterprise_auth_register_failure_total"}[5m])) / sum(rate({__name__="neev-web-frontend_enterprise_auth_register_attempts_total"}[5m]))) * 100
  ```

### Registration Failures Breakdown by Reason
* **Description:** Groups registration failures to identify common issues (e.g., password criteria, existing email).
* **Query:**
  ```promql
  sum by (reason) (rate({__name__="neev-web-frontend_enterprise_auth_register_failure_total"}[5m]))
  ```

### Email Verification Page Visits (Funnel Conversion)
* **Description:** Tracks visits to the verification landing page to measure register-to-verify dropout rates.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_auth_verify_email_visits_total"}[5m]))
  ```

### Register Page Visits
* **Description:** Tracks visits to the registration page.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_auth_register_visits_total"}[5m]))
  ```

### Login Page Visits
* **Description:** Tracks visits to the login page.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_auth_login_visits_total"}[5m]))
  ```

### Forgot Password Page Visits
* **Description:** Tracks visits to the forgot password request page.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_auth_forgot_password_visits_total"}[5m]))
  ```

---

## 👤 3. Profile & Settings Metrics

These queries measure profile interaction rates, update success, fallback execution, and high-consequence security events.

### General Profile Save Attempt Rate
* **Description:** Frequency at which users update their personal details.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_profile_save_general_attempts_total"}[5m]))
  ```

### Client-Side Database Fallback Rate
* **Description:** Measures instances where API saves failed, and the application transparently fell back to local browser state. High values indicate API degradation.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_profile_save_general_fallback_total"}[5m]))
  ```

### Password Change Success Rate (%)
* **Description:** Monitors successful versus failed password rotations.
* **Query:**
  ```promql
  (sum(rate({__name__="neev-web-frontend_enterprise_profile_change_password_success_total"}[5m])) / sum(rate({__name__="neev-web-frontend_enterprise_profile_change_password_attempts_total"}[5m]))) * 100
  ```

### Password Change Failures by Reason
* **Description:** Lists failed password attempts grouped by error reason (e.g., wrong current password, new matching old).
* **Query:**
  ```promql
  sum by (reason) (rate({__name__="neev-web-frontend_enterprise_profile_change_password_failure_total"}[5m]))
  ```

### Account Deletion Rate
* **Description:** Tracks total user accounts marked for deletion. Critical churn indicator.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_profile_delete_account_initiated_total"}[5m]))
  ```

---

## 📈 4. Dashboard & Analytics Operational Metrics

These queries measure engagement on dashboards, reports generation, and data exports.

### Dashboard Visits Frequency
* **Description:** Tracks how often users check their operational main dashboard.
* **Query:**
  ```promql
  sum(rate({__name__="neev-web-frontend_enterprise_dashboard_visits_total"}[5m]))
  ```

---

## ⚡ 5. Standard OpenTelemetry Auto-Instrumentation Metrics

Standard HTTP auto-instrumentation (via Fetch/XHR interceptors) provides automatic metrics concerning web request times and response codes.

### API Request Success Rate
* **Description:** The share of AJAX requests returning 2xx success codes.
* **Query:**
  ```promql
  sum(rate(http_client_duration_count{status_code=~"2.."}[5m])) / sum(rate(http_client_duration_count[5m])) * 100
  ```

### API HTTP 5xx Error Spike Rate
* **Description:** Monitors severe backend error spikes affecting the user interface.
* **Query:**
  ```promql
  sum(rate(http_client_duration_count{status_code=~"5.."}[5m]))
  ```

### Average Outgoing API Latency (ms)
* **Description:** Measures performance of AJAX/HTTP request dependency times.
* **Query:**
  ```promql
  sum(rate(http_client_duration_sum[5m])) / sum(rate(http_client_duration_count[5m]))
  ```
