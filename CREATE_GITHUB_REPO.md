# Repository Creation Standard Operating Procedure (SOP)

**Objective**: To standardize the creation of professional-grade GitHub repositories for AURA .AI & MindEase projects.

---

## 1. Governance & Naming
*   **Scope**: All repositories under `saahilzameer` or organization.
*   **Naming Convention**: `Product-Name` or `Product-Component`.
    *   ✅ `MindEase-Core`
    *   ✅ `MindEase-VectorService`
    *   ❌ `mindease_test`
    *   ❌ `app_v2`

## 2. Initialization Checklist

When acting as repository administrator, ensure the following settings are applied immediately:

- [x] **Visibility**: Set to **Public** for Open Source components, **Private** for Proprietary/Stealth features.
- [x] **README.md**: Initialize with the standard Project Overview template.
- [x] **.gitignore**: Select the robust `Node` + `Python` combo template (Use the project's standard `.gitignore`).
- [x] **License**: default to **MIT License** to encourage open-source contribution.
- [x] **Security**: Enable "Dependabot alerts" and "Secret scanning".

## 3. Initial Push Workflow

```bash
# 1. Initialize local folder as git repo
git init

# 2. Add remote origin (Use correct URL)
git remote add origin https://github.com/saahilzameer/MindEase-AI.git

# 3. Pull / Main sync
git pull origin main --allow-unrelated-histories

# 4. Stage and Limit
git add .
git commit -m "chore: initial project scaffold and configuration"

# 5. Push to Main
git push -u origin main
```

## 4. Post-Creation Configuration

1.  **Branch Protection Rules** (Settings -> Branches):
    *   Apply to `main`.
    *   [x] Require pull request reviews before merging.
    *   [x] Require status checks to pass before merging.
2.  **Repo Metadata**:
    *   **Description**: "AI-Powered Wellness Platform with Vector Memory & Agentic UI."
    *   **Topics**: `ai`, `mental-health`, `react`, `vector-db`, `chromadb`, `gemini-api`.
    *   **Website**: Link to the production or preview URL.
3.  **Issues**:
    *   Enable **Discussions** if community engagement is expected.

---

*This document ensures all AURA .AI repositories maintain a "Fortune 500" standard of quality and professionalism from Day 1.*
